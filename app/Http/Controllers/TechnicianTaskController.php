<?php

namespace App\Http\Controllers;

use App\Enums\ReportLogAction;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Admin\Concerns\AppliesMasterDataFilters;
use App\Models\Report;
use App\Models\ReportLog;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TechnicianTaskController extends Controller
{
    use AppliesMasterDataFilters;

    /**
     * @var list<string>
     */
    private const QUEUE_STATUSES = [
        ReportStatus::Ditugaskan->value,
        ReportStatus::DalamPerbaikan->value,
        ReportStatus::Tertunda->value,
        ReportStatus::MenungguKonfirmasi->value,
    ];

    /**
     * @var list<string>
     */
    private const HISTORY_STATUSES = [
        ReportStatus::MenungguKonfirmasi->value,
        ReportStatus::Selesai->value,
    ];

    public function tasks(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User && $user->isActive() && $user->hasRole(UserRole::Teknisi), 403);

        $tz = (string) config('app.timezone', 'Asia/Jakarta');
        $search = trim($request->string('q')->toString());
        $rawStatus = $request->string('status')->toString();
        $statusEnum = in_array($rawStatus, self::QUEUE_STATUSES, true)
            ? ReportStatus::from($rawStatus)
            : null;
        $priorityEnum = ReportPriority::tryFrom($request->string('priority')->toString());

        $baseQuery = Report::query()
            ->where('assigned_technician_id', $user->id)
            ->whereIn('status', self::QUEUE_STATUSES);

        $summary = [
            'total_active' => (clone $baseQuery)->count(),
            'assigned' => (clone $baseQuery)->where('status', ReportStatus::Ditugaskan->value)->count(),
            'in_progress' => (clone $baseQuery)->where('status', ReportStatus::DalamPerbaikan->value)->count(),
            'paused' => (clone $baseQuery)->where('status', ReportStatus::Tertunda->value)->count(),
            'pending_confirmation' => (clone $baseQuery)->where('status', ReportStatus::MenungguKonfirmasi->value)->count(),
            'overdue' => (clone $baseQuery)
                ->whereNotNull('sla_due_at')
                ->where('sla_due_at', '<', now())
                ->count(),
        ];

        $query = Report::query()
            ->where('assigned_technician_id', $user->id)
            ->whereIn('status', self::QUEUE_STATUSES)
            ->with([
                'facility:id,room_id,asset_code,name',
                'facility.room:id,building_id,name,floor',
                'facility.room.building:id,code,name',
                'damageCategory:id,name,icon',
                'logs' => fn ($logQuery) => $logQuery
                    ->where('action', ReportLogAction::RevisionRequested->value)
                    ->orderByDesc('created_at')
                    ->orderByDesc('id'),
            ])
            ->withCount(['photos']);

        if ($search !== '') {
            $this->applyTaskSearchFilter($query, $search);
        }

        if ($statusEnum !== null) {
            $query->where('status', $statusEnum->value);
        }

        if ($priorityEnum !== null) {
            $query->where('priority', $priorityEnum->value);
        }

        $tasks = $query
            ->orderByRaw("CASE WHEN status = 'menunggu_konfirmasi' THEN 1 ELSE 0 END ASC")
            ->orderByRaw("CASE priority WHEN 'tinggi' THEN 1 WHEN 'sedang' THEN 2 ELSE 3 END ASC")
            ->orderByRaw('CASE WHEN sla_due_at IS NULL THEN 1 ELSE 0 END ASC')
            ->orderBy('sla_due_at')
            ->orderBy('created_at')
            ->paginate(12)
            ->withQueryString()
            ->through(function (Report $report) use ($tz): array {
                $status = $report->status ?? ReportStatus::Ditugaskan;
                $priority = $report->priority;
                $facility = $report->facility;
                $room = $facility?->room;
                $building = $room?->building;

                /** @var ReportLog|null $latestRevision */
                $latestRevision = $report->logs->first();
                $revisionNote = $status === ReportStatus::DalamPerbaikan
                    && $latestRevision instanceof ReportLog
                    && ($report->submitted_at === null)
                    ? $latestRevision->note
                    : null;

                return [
                    'id' => $report->id,
                    'code' => $report->code,
                    'facility_id' => $report->facility_id,
                    'facility_name' => $facility->name ?? 'Fasilitas Kampus',
                    'facility_asset_code' => $facility->asset_code ?? '-',
                    'building_code' => $building?->code,
                    'building_name' => $building?->name,
                    'room_name' => $room?->name,
                    'room_floor' => $room?->floor,
                    'category_name' => $report->damageCategory?->name,
                    'category_icon' => $report->damageCategory?->icon,
                    'location_detail' => $report->location_detail,
                    'priority' => $priority->value,
                    'priority_label' => $priority->label(),
                    'status' => $status->value,
                    'status_label' => $status->label(),
                    'description' => $report->description,
                    'sla_due_at' => $report->sla_due_at?->toIso8601String(),
                    'sla_due_label' => $this->formatTranslatedDate($report->sla_due_at, $tz),
                    'sla_remaining_human' => $this->formatHumanDiff($report->sla_due_at, $tz),
                    'is_overdue' => $report->isOverdue(),
                    'is_invalid_flagged' => $report->invalid_flagged_at !== null,
                    'invalid_flag_note' => $report->invalid_flag_note,
                    'latest_revision_note' => $revisionNote,
                    'photos_count' => (int) ($report->getAttribute('photos_count') ?? 0),
                    'assigned_at_label' => $this->formatTranslatedDate($report->assigned_at, $tz),
                    'started_at_label' => $this->formatTranslatedDate($report->started_at, $tz),
                    'can_quick_start' => $status === ReportStatus::Ditugaskan,
                ];
            });

        return Inertia::render('technician/tasks', [
            'tasks' => $tasks,
            'summary' => $summary,
            'filters' => [
                'q' => $search,
                'status' => $statusEnum !== null ? $statusEnum->value : 'all',
                'priority' => $priorityEnum !== null ? $priorityEnum->value : 'all',
            ],
            'statusOptions' => [
                ['value' => ReportStatus::Ditugaskan->value, 'label' => ReportStatus::Ditugaskan->label()],
                ['value' => ReportStatus::DalamPerbaikan->value, 'label' => ReportStatus::DalamPerbaikan->label()],
                ['value' => ReportStatus::Tertunda->value, 'label' => ReportStatus::Tertunda->label()],
                ['value' => ReportStatus::MenungguKonfirmasi->value, 'label' => ReportStatus::MenungguKonfirmasi->label()],
            ],
            'priorityOptions' => array_map(
                static fn (ReportPriority $priority): array => [
                    'value' => $priority->value,
                    'label' => $priority->label(),
                ],
                ReportPriority::cases(),
            ),
        ]);
    }

    public function history(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User && $user->isActive() && $user->hasRole(UserRole::Teknisi), 403);

        $tz = (string) config('app.timezone', 'Asia/Jakarta');
        $search = trim($request->string('q')->toString());
        $rawStatus = $request->string('status')->toString();
        $statusEnum = in_array($rawStatus, self::HISTORY_STATUSES, true)
            ? ReportStatus::from($rawStatus)
            : null;

        $baseQuery = Report::query()
            ->where('assigned_technician_id', $user->id)
            ->whereIn('status', self::HISTORY_STATUSES);

        $submittedAll = (clone $baseQuery)
            ->get(['status', 'submitted_at', 'sla_due_at', 'rating']);

        $completedCount = $submittedAll->where('status', ReportStatus::Selesai)->count();
        $pendingConfirmationCount = $submittedAll->where('status', ReportStatus::MenungguKonfirmasi)->count();
        $withSla = $submittedAll->filter(
            static fn (Report $r): bool => $r->submitted_at !== null && $r->sla_due_at !== null,
        );
        $onTimeCount = $withSla->filter(
            static fn (Report $r): bool => $r->submitted_at !== null && $r->sla_due_at !== null && $r->submitted_at->lte($r->sla_due_at),
        )->count();
        $slaCompliance = $withSla->isNotEmpty()
            ? (int) round(($onTimeCount / $withSla->count()) * 100)
            : 100;
        $ratedItems = $submittedAll->filter(static fn (Report $r): bool => $r->rating !== null);
        $averageRating = $ratedItems->isNotEmpty()
            ? round((float) $ratedItems->avg('rating'), 1)
            : null;

        $query = Report::query()
            ->where('assigned_technician_id', $user->id)
            ->whereIn('status', self::HISTORY_STATUSES)
            ->with([
                'facility:id,room_id,asset_code,name',
                'facility.room:id,building_id,name,floor',
                'facility.room.building:id,code,name',
                'damageCategory:id,name,icon',
            ])
            ->withCount(['photos']);

        if ($search !== '') {
            $this->applyTaskSearchFilter($query, $search);
        }

        if ($statusEnum !== null) {
            $query->where('status', $statusEnum->value);
        }

        $items = $query
            ->orderByRaw('COALESCE(resolved_at, submitted_at, updated_at) DESC')
            ->orderByDesc('id')
            ->paginate(12)
            ->withQueryString()
            ->through(function (Report $report) use ($tz): array {
                $status = $report->status ?? ReportStatus::Selesai;
                $priority = $report->priority;
                $facility = $report->facility;
                $room = $facility?->room;
                $building = $room?->building;
                $isSlaMet = $report->submitted_at !== null
                    && $report->sla_due_at !== null
                    && $report->submitted_at->lte($report->sla_due_at);

                return [
                    'id' => $report->id,
                    'code' => $report->code,
                    'facility_id' => $report->facility_id,
                    'facility_name' => $facility->name ?? 'Fasilitas Kampus',
                    'facility_asset_code' => $facility->asset_code ?? '-',
                    'building_code' => $building?->code,
                    'building_name' => $building?->name,
                    'room_name' => $room?->name,
                    'room_floor' => $room?->floor,
                    'category_name' => $report->damageCategory?->name,
                    'location_detail' => $report->location_detail,
                    'priority' => $priority->value,
                    'priority_label' => $priority->label(),
                    'status' => $status->value,
                    'status_label' => $status->label(),
                    'resolution_note' => $report->resolution_note,
                    'submitted_at_label' => $this->formatTranslatedDate($report->submitted_at, $tz),
                    'resolved_at_label' => $this->formatTranslatedDate($report->resolved_at, $tz),
                    'sla_due_label' => $this->formatTranslatedDate($report->sla_due_at, $tz),
                    'is_sla_met' => $isSlaMet,
                    'rating' => $report->rating,
                    'rating_comment' => $report->rating_comment,
                    'rated_at_label' => $this->formatTranslatedDate($report->rated_at, $tz),
                    'photos_count' => (int) ($report->getAttribute('photos_count') ?? 0),
                ];
            });

        return Inertia::render('technician/history', [
            'history' => $items,
            'summary' => [
                'completed_total' => $completedCount,
                'pending_confirmation' => $pendingConfirmationCount,
                'on_time_sla_count' => $onTimeCount,
                'sla_compliance_rate' => $slaCompliance,
                'average_rating' => $averageRating,
                'rated_count' => $ratedItems->count(),
            ],
            'filters' => [
                'q' => $search,
                'status' => $statusEnum !== null ? $statusEnum->value : 'all',
            ],
            'statusOptions' => [
                ['value' => ReportStatus::Selesai->value, 'label' => ReportStatus::Selesai->label()],
                ['value' => ReportStatus::MenungguKonfirmasi->value, 'label' => ReportStatus::MenungguKonfirmasi->label()],
            ],
        ]);
    }

    /**
     * @param  Builder<Report>  $query
     */
    private function applyTaskSearchFilter(Builder $query, string $search): void
    {
        $like = $this->escapeLikePattern($search);

        $query->where(function (Builder $builder) use ($like): void {
            $builder
                ->where('code', 'like', $like)
                ->orWhere('location_detail', 'like', $like)
                ->orWhere('description', 'like', $like)
                ->orWhereHas('facility', function (Builder $facilityQuery) use ($like): void {
                    $facilityQuery
                        ->where('asset_code', 'like', $like)
                        ->orWhere('name', 'like', $like)
                        ->orWhereHas('room', function (Builder $roomQuery) use ($like): void {
                            $roomQuery
                                ->where('name', 'like', $like)
                                ->orWhere('floor', 'like', $like)
                                ->orWhereHas('building', function (Builder $buildingQuery) use ($like): void {
                                    $buildingQuery
                                        ->where('code', 'like', $like)
                                        ->orWhere('name', 'like', $like);
                                });
                        });
                })
                ->orWhereHas('damageCategory', function (Builder $categoryQuery) use ($like): void {
                    $categoryQuery->where('name', 'like', $like);
                });
        });
    }

    private function formatTranslatedDate(?CarbonInterface $date, string $tz): ?string
    {
        if ($date === null) {
            return null;
        }

        return $date->copy()->timezone($tz)->locale('id')->translatedFormat('d M Y, H:i');
    }

    private function formatHumanDiff(?CarbonInterface $date, string $tz): ?string
    {
        if ($date === null) {
            return null;
        }

        return $date->copy()->timezone($tz)->locale('id')->diffForHumans();
    }
}
