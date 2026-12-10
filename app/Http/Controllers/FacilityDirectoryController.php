<?php

namespace App\Http\Controllers;

use App\Enums\FacilityCondition;
use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Admin\Concerns\AppliesMasterDataFilters;
use App\Models\Building;
use App\Models\Facility;
use App\Models\Report;
use App\Models\Room;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class FacilityDirectoryController extends Controller
{
    use AppliesMasterDataFilters;

    /**
     * @var list<string>
     */
    private const ACTIVE_STATUSES = [
        ReportStatus::Menunggu->value,
        ReportStatus::Ditugaskan->value,
        ReportStatus::DalamPerbaikan->value,
        ReportStatus::Tertunda->value,
        ReportStatus::MenungguKonfirmasi->value,
    ];

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Facility::class);

        $search = $this->normalizeSearchQuery($request);

        $rawBuildingId = $request->input('building_id');
        $buildingId = is_numeric($rawBuildingId) && (int) $rawBuildingId > 0
            ? (int) $rawBuildingId
            : null;

        $rawCondition = $request->string('condition')->toString();
        $conditionEnum = FacilityCondition::tryFrom($rawCondition);
        $condition = $conditionEnum !== null ? $conditionEnum->value : 'all';

        $query = Facility::query()
            ->where('is_active', true)
            ->with([
                'room:id,building_id,name,floor,is_active',
                'room.building:id,code,name,is_active',
                'defaultCategory:id,name,icon,is_active',
            ])
            ->withCount([
                'reports as active_reports_count' => fn (Builder $reportQuery): Builder => $reportQuery
                    ->whereIn('status', self::ACTIVE_STATUSES),
            ]);

        if ($search !== '') {
            $like = $this->escapeLikePattern($search);
            $query->where(function (Builder $builder) use ($like): void {
                $builder
                    ->where('asset_code', 'like', $like)
                    ->orWhere('name', 'like', $like)
                    ->orWhere('notes', 'like', $like)
                    ->orWhereHas('room', function (Builder $roomQuery) use ($like): void {
                        $roomQuery
                            ->where('name', 'like', $like)
                            ->orWhere('floor', 'like', $like)
                            ->orWhereHas('building', function (Builder $buildingQuery) use ($like): void {
                                $buildingQuery
                                    ->where('code', 'like', $like)
                                    ->orWhere('name', 'like', $like);
                            });
                    })
                    ->orWhereHas('defaultCategory', function (Builder $categoryQuery) use ($like): void {
                        $categoryQuery->where('name', 'like', $like);
                    });
            });
        }

        if ($buildingId !== null) {
            $query->whereHas('room', function (Builder $roomQuery) use ($buildingId): void {
                $roomQuery->where('building_id', $buildingId);
            });
        }

        if ($conditionEnum !== null) {
            $query->where('condition_status', $conditionEnum->value);
        }

        $facilities = $query
            ->orderBy(
                Building::query()
                    ->select('buildings.code')
                    ->join('rooms', 'rooms.building_id', '=', 'buildings.id')
                    ->whereColumn('rooms.id', 'facilities.room_id')
                    ->limit(1)
            )
            ->orderBy(
                Room::query()
                    ->select('rooms.floor')
                    ->whereColumn('rooms.id', 'facilities.room_id')
                    ->limit(1)
            )
            ->orderBy(
                Room::query()
                    ->select('rooms.name')
                    ->whereColumn('rooms.id', 'facilities.room_id')
                    ->limit(1)
            )
            ->orderBy('facilities.name')
            ->get()
            ->map(fn (Facility $facility): array => $this->formatFacility($facility))
            ->values();

        $buildings = Building::query()
            ->where('is_active', true)
            ->orderBy('code')
            ->orderBy('name')
            ->get(['id', 'code', 'name', 'floors_count', 'is_active'])
            ->map(fn (Building $building): array => [
                'id' => $building->id,
                'code' => $building->code,
                'name' => $building->name,
                'floors_count' => $building->floors_count,
                'is_active' => $building->is_active,
            ])
            ->values();

        $activeBaseQuery = Facility::query()->where('is_active', true);

        return Inertia::render('facilities/index', [
            'facilities' => $facilities,
            'buildings' => $buildings,
            'filters' => [
                'q' => $search,
                'building_id' => $buildingId !== null ? (string) $buildingId : '',
                'condition' => $condition,
            ],
            'summary' => [
                'total_active' => (clone $activeBaseQuery)->count(),
                'filtered' => $facilities->count(),
                'normal' => (clone $activeBaseQuery)->where('condition_status', FacilityCondition::Normal->value)->count(),
                'rusak' => (clone $activeBaseQuery)->where('condition_status', FacilityCondition::Rusak->value)->count(),
                'dalam_perbaikan' => (clone $activeBaseQuery)->where('condition_status', FacilityCondition::DalamPerbaikan->value)->count(),
            ],
        ]);
    }

    public function show(Request $request, Facility $facility): Response
    {
        Gate::authorize('view', $facility);

        $user = $request->user();
        abort_unless($user instanceof User, 403);

        if (! $facility->is_active && ! $user->hasRole(UserRole::Admin)) {
            abort(404);
        }

        $facility->load([
            'room:id,building_id,name,floor,is_active',
            'room.building:id,code,name,is_active',
            'defaultCategory:id,name,icon,is_active',
        ]);

        $activeReportsCollection = $facility->reports()
            ->whereIn('status', self::ACTIVE_STATUSES)
            ->with([
                'damageCategory:id,name,icon',
                'reporter:id,name',
                'assignedTechnician:id,name,specialty',
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        $facility->setAttribute('active_reports_count', $activeReportsCollection->count());

        $tz = (string) config('app.timezone', 'Asia/Jakarta');

        $activeReports = $activeReportsCollection
            ->map(fn (Report $report): array => $this->formatActiveReport($report, $user, $tz))
            ->values();

        return Inertia::render('facilities/show', [
            'facility' => $this->formatFacility($facility),
            'activeReports' => $activeReports,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatFacility(Facility $facility): array
    {
        $room = $facility->room;
        $building = $room?->building;
        $category = $facility->defaultCategory;
        $condition = $facility->condition_status ?? FacilityCondition::Normal;

        return [
            'id' => $facility->id,
            'asset_code' => $facility->asset_code,
            'name' => $facility->name,
            'room_id' => $facility->room_id,
            'room_name' => $room !== null ? $room->name : '-',
            'room_floor' => $room !== null ? $room->floor : '-',
            'building_id' => $building?->id,
            'building_code' => $building !== null ? $building->code : '-',
            'building_name' => $building !== null ? $building->name : '-',
            'default_category_id' => $facility->default_category_id,
            'default_category_name' => $category?->name,
            'default_category_icon' => $category?->icon,
            'qr_token' => $facility->qr_token,
            'qr_url' => url("/qr/{$facility->qr_token}"),
            'condition_status' => $condition->value,
            'condition_label' => $condition->label(),
            'notes' => $facility->notes,
            'is_active' => $facility->is_active,
            'active_reports_count' => (int) ($facility->getAttribute('active_reports_count') ?? 0),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatActiveReport(Report $report, User $user, string $tz): array
    {
        $status = $report->status ?? ReportStatus::Menunggu;
        $priority = $report->priority;
        $showReporterName = $user->hasRole(UserRole::Admin) || $report->reporter_id === $user->id;
        $reporterName = $showReporterName
            ? ($report->reporter->name ?? 'Pelapor Terdaftar')
            : 'Pelapor Terdaftar';

        return [
            'id' => $report->id,
            'code' => $report->code,
            'category_name' => $report->damageCategory?->name,
            'category_icon' => $report->damageCategory?->icon,
            'location_detail' => $report->location_detail,
            'priority' => $priority->value,
            'priority_label' => $priority->label(),
            'status' => $status->value,
            'status_label' => $status->label(),
            'description' => $report->description,
            'reporter_name' => $reporterName,
            'assigned_technician_name' => $report->assignedTechnician?->name,
            'assigned_technician_specialty' => $report->assignedTechnician?->specialty?->label(),
            'sla_due_at' => $report->sla_due_at?->toIso8601String(),
            'sla_due_label' => $this->formatTranslatedDate($report->sla_due_at, $tz),
            'is_overdue' => $report->isOverdue(),
            'created_at' => $report->created_at?->toIso8601String(),
            'created_at_human' => $this->formatHumanDiff($report->created_at, $tz),
            'can_open_report' => $user->can('view', $report),
        ];
    }

    private function formatHumanDiff(?CarbonInterface $date, string $tz): ?string
    {
        if ($date === null) {
            return null;
        }

        return $date->copy()->timezone($tz)->locale('id')->diffForHumans();
    }

    private function formatTranslatedDate(?CarbonInterface $date, string $tz): ?string
    {
        if ($date === null) {
            return null;
        }

        return $date->copy()->timezone($tz)->locale('id')->translatedFormat('d M Y, H:i');
    }
}
