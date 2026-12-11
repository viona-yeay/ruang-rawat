<?php

namespace App\Http\Controllers;

use App\Enums\ReportLogAction;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Enums\TechnicianSpecialty;
use App\Enums\UserRole;
use App\Models\Facility;
use App\Models\Report;
use App\Models\ReportLog;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    private const STATUS_COLORS = [
        ReportStatus::Menunggu->value => '#ea580c',
        ReportStatus::Ditugaskan->value => '#2563eb',
        ReportStatus::DalamPerbaikan->value => '#d97706',
        ReportStatus::Tertunda->value => '#9333ea',
        ReportStatus::MenungguKonfirmasi->value => '#0284c7',
        ReportStatus::Selesai->value => '#17878f',
        ReportStatus::Ditolak->value => '#dc2626',
        ReportStatus::Dibatalkan->value => '#64748b',
    ];

    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        return match ($user->role) {
            UserRole::Admin => Inertia::render('dashboard/admin', $this->buildAdminProps()),
            UserRole::Teknisi => Inertia::render('dashboard/teknisi', $this->buildTeknisiProps($user)),
            default => Inertia::render('dashboard/pelapor', $this->buildPelaporProps($user)),
        };
    }

    /**
     * @return array<string, mixed>
     */
    private function buildPelaporProps(User $user): array
    {
        $ownQuery = Report::query()->where('reporter_id', $user->id);

        $inProgressStatuses = [
            ReportStatus::Ditugaskan,
            ReportStatus::DalamPerbaikan,
            ReportStatus::Tertunda,
            ReportStatus::MenungguKonfirmasi,
        ];

        $total = (clone $ownQuery)->count();
        $menunggu = (clone $ownQuery)->where('status', ReportStatus::Menunggu)->count();
        $diproses = (clone $ownQuery)->whereIn('status', $inProgressStatuses)->count();
        $selesai = (clone $ownQuery)->where('status', ReportStatus::Selesai)->count();

        $recentReportModels = (clone $ownQuery)
            ->with(['facility.room.building', 'damageCategory', 'assignedTechnician', 'reporter'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get();

        $activeStatuses = [
            ReportStatus::Menunggu,
            ReportStatus::Ditugaskan,
            ReportStatus::DalamPerbaikan,
            ReportStatus::Tertunda,
            ReportStatus::MenungguKonfirmasi,
        ];

        $spotlightModel = (clone $ownQuery)
            ->with(['facility.room.building', 'damageCategory', 'assignedTechnician', 'reporter'])
            ->whereIn('status', $activeStatuses)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->first() ?? $recentReportModels->first();

        $watchedReportModels = Report::query()
            ->with(['facility.room.building', 'damageCategory', 'assignedTechnician', 'reporter'])
            ->whereHas('watchers', fn ($query) => $query->where('user_id', $user->id))
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->limit(4)
            ->get();

        $popularFacilities = Facility::query()
            ->with(['room.building'])
            ->activeHierarchy()
            ->withCount('reports')
            ->orderByDesc('reports_count')
            ->orderBy('id')
            ->limit(4)
            ->get()
            ->map(function (Facility $facility): array {
                $buildingName = $facility->room?->building?->name;
                $roomName = $facility->room?->name;
                $location = implode(' · ', array_filter([$buildingName, $roomName]));

                return [
                    'id' => $facility->id,
                    'asset_code' => $facility->asset_code,
                    'name' => $facility->name,
                    'location' => $location !== '' ? $location : 'Area Kampus',
                    'condition_status' => $facility->condition_status->label(),
                    'reports_count' => (int) ($facility->getAttribute('reports_count') ?? 0),
                ];
            })
            ->values()
            ->all();

        $unratedCompletedQuery = (clone $ownQuery)
            ->where('status', ReportStatus::Selesai)
            ->whereNull('rating');

        $unratedCount = (clone $unratedCompletedQuery)->count();
        $firstUnratedId = (clone $unratedCompletedQuery)
            ->orderByDesc('resolved_at')
            ->orderByDesc('id')
            ->value('id');

        $statusCounts = (clone $ownQuery)
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $breakdown = $this->buildStatusBreakdown($statusCounts, $total);

        return [
            'stats' => [
                'total' => $total,
                'menunggu' => $menunggu,
                'diproses' => $diproses,
                'selesai' => $selesai,
            ],
            'recentReports' => $recentReportModels
                ->map(fn (Report $report): array => $this->formatReportSummary($report, false, true))
                ->values()
                ->all(),
            'spotlightReport' => $spotlightModel instanceof Report
                ? $this->formatReportSummary($spotlightModel, false, true)
                : null,
            'watchedReports' => $watchedReportModels
                ->map(fn (Report $report): array => $this->formatReportSummary($report, true, true))
                ->values()
                ->all(),
            'popularFacilities' => $popularFacilities,
            'statusSummary' => [
                'unratedCount' => $unratedCount,
                'firstUnratedReportId' => is_numeric($firstUnratedId) ? (int) $firstUnratedId : null,
                'breakdown' => $breakdown,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function buildAdminProps(): array
    {
        $now = now();

        $activeStatuses = [
            ReportStatus::Menunggu,
            ReportStatus::Ditugaskan,
            ReportStatus::DalamPerbaikan,
            ReportStatus::Tertunda,
            ReportStatus::MenungguKonfirmasi,
        ];

        $inProcessStatuses = [
            ReportStatus::Ditugaskan,
            ReportStatus::DalamPerbaikan,
            ReportStatus::Tertunda,
        ];

        $waitingActionStatuses = [
            ReportStatus::Menunggu,
            ReportStatus::MenungguKonfirmasi,
        ];

        $total = Report::query()->count();
        $diproses = Report::query()->whereIn('status', $inProcessStatuses)->count();
        $menungguTindakan = Report::query()->whereIn('status', $waitingActionStatuses)->count();

        $kritisSla = Report::query()
            ->whereIn('status', $activeStatuses)
            ->where(function ($query) use ($now): void {
                $query->where('priority', ReportPriority::Tinggi)
                    ->orWhere('sla_due_at', '<', $now)
                    ->orWhereNotNull('invalid_flagged_at');
            })
            ->count();

        $recentReportModels = Report::query()
            ->with(['facility.room.building', 'damageCategory', 'assignedTechnician', 'reporter'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(6)
            ->get();

        $urgentModel = Report::query()
            ->with(['facility.room.building', 'damageCategory', 'assignedTechnician', 'reporter'])
            ->whereIn('status', $activeStatuses)
            ->orderByRaw('CASE WHEN invalid_flagged_at IS NOT NULL THEN 0 ELSE 1 END')
            ->orderByRaw('CASE WHEN sla_due_at < ? THEN 0 ELSE 1 END', [$now])
            ->orderByRaw(
                'CASE priority WHEN ? THEN 0 WHEN ? THEN 1 ELSE 2 END',
                [
                    ReportPriority::Tinggi->value,
                    ReportPriority::Sedang->value,
                ],
            )
            ->orderBy('sla_due_at')
            ->first();

        $effectiveQuery = Report::query()
            ->whereNotIn('status', [ReportStatus::Ditolak, ReportStatus::Dibatalkan]);
        $effectiveTotal = (clone $effectiveQuery)->count();
        $completedCount = (clone $effectiveQuery)->where('status', ReportStatus::Selesai)->count();
        $completionRate = $effectiveTotal > 0 ? (int) round(($completedCount / $effectiveTotal) * 100) : 0;

        $slaViolatedCount = (clone $effectiveQuery)
            ->where(function ($query) use ($now): void {
                $query->where(function ($activeQuery) use ($now): void {
                    $activeQuery->where('status', '!=', ReportStatus::Selesai)
                        ->where('sla_due_at', '<', $now);
                })->orWhere(function ($completedQuery): void {
                    $completedQuery->where('status', ReportStatus::Selesai)
                        ->whereNotNull('submitted_at')
                        ->whereColumn('submitted_at', '>', 'sla_due_at');
                });
            })
            ->count();

        $slaComplianceRate = $effectiveTotal > 0
            ? (int) round((($effectiveTotal - $slaViolatedCount) / $effectiveTotal) * 100)
            : 100;

        $pendingConfirmationCount = Report::query()
            ->where('status', ReportStatus::MenungguKonfirmasi)
            ->count();

        $invalidFlagCount = Report::query()
            ->whereIn('status', $activeStatuses)
            ->whereNotNull('invalid_flagged_at')
            ->count();

        $startOfDay = $now->copy()->startOfDay();
        $endOfDay = $now->copy()->endOfDay();

        $todayIncomingCount = Report::query()
            ->whereBetween('created_at', [$startOfDay, $endOfDay])
            ->count();

        $todayCompletedCount = Report::query()
            ->where('status', ReportStatus::Selesai)
            ->whereBetween('resolved_at', [$startOfDay, $endOfDay])
            ->count();

        $technicianModels = User::query()
            ->where('role', UserRole::Teknisi)
            ->where('is_active', true)
            ->withCount([
                'assignedReports as active_tasks_count' => fn ($query) => $query->whereIn(
                    'status',
                    [
                        ReportStatus::Ditugaskan,
                        ReportStatus::DalamPerbaikan,
                        ReportStatus::Tertunda,
                        ReportStatus::MenungguKonfirmasi,
                    ],
                ),
            ])
            ->orderByDesc('active_tasks_count')
            ->orderBy('name')
            ->get();

        $activeTasksTotal = $technicianModels->sum(
            fn (User $tech): int => (int) ($tech->getAttribute('active_tasks_count') ?? 0),
        );

        $technicians = $technicianModels
            ->map(function (User $tech): array {
                $activeCount = (int) ($tech->getAttribute('active_tasks_count') ?? 0);
                [$loadStatus, $loadLabel] = match (true) {
                    $activeCount === 0 => ['tersedia', 'Tersedia'],
                    $activeCount < 4 => ['aktif', "Aktif · {$activeCount} tugas"],
                    default => ['penuh', "Penuh · {$activeCount} tugas"],
                };

                return [
                    'id' => $tech->id,
                    'name' => $tech->name,
                    'specialty' => $tech->specialty?->value,
                    'specialty_label' => $tech->specialty?->label() ?? 'Umum',
                    'avatar_url' => $tech->avatarUrl(),
                    'active_tasks_count' => $activeCount,
                    'load_status' => $loadStatus,
                    'load_label' => $loadLabel,
                ];
            })
            ->values()
            ->all();

        $groupDefinitions = [
            'elektronik_listrik' => [
                'label' => 'Elektronik & Listrik',
                'specialties' => [
                    TechnicianSpecialty::ElektronikVending->value,
                    TechnicianSpecialty::Listrik->value,
                ],
            ],
            'ac_air_gedung' => [
                'label' => 'AC, Air & Gedung',
                'specialties' => [
                    TechnicianSpecialty::PendinginAc->value,
                    TechnicianSpecialty::SanitasiAir->value,
                    TechnicianSpecialty::FurniturBangunan->value,
                ],
            ],
            'jaringan_umum' => [
                'label' => 'Jaringan & Umum',
                'specialties' => [
                    TechnicianSpecialty::JaringanWifi->value,
                    TechnicianSpecialty::Umum->value,
                ],
            ],
        ];

        $groups = [];
        foreach ($groupDefinitions as $key => $group) {
            $count = $technicianModels->filter(
                fn (User $tech): bool => in_array(
                    ($tech->specialty ?? TechnicianSpecialty::Umum)->value,
                    $group['specialties'],
                    true,
                ),
            )->count();

            $groups[] = [
                'key' => $key,
                'label' => $group['label'],
                'count' => $count,
            ];
        }

        $statusCounts = Report::query()
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $statusBreakdown = $this->buildStatusBreakdown($statusCounts, $total);

        $windowReports = Report::query()
            ->select(['id', 'priority', 'status', 'created_at', 'resolved_at'])
            ->where(function ($query) use ($now): void {
                $query->where('created_at', '>=', $now->copy()->subMonths(6)->startOfMonth())
                    ->orWhere('resolved_at', '>=', $now->copy()->subMonths(6)->startOfMonth());
            })
            ->get();

        return [
            'stats' => [
                'total' => $total,
                'diproses' => $diproses,
                'menunggu_tindakan' => $menungguTindakan,
                'kritis_sla' => $kritisSla,
            ],
            'recentReports' => $recentReportModels
                ->map(fn (Report $report): array => $this->formatReportSummary($report))
                ->values()
                ->all(),
            'urgentReport' => $urgentModel instanceof Report
                ? $this->formatReportSummary($urgentModel)
                : null,
            'completionRate' => $completionRate,
            'slaComplianceRate' => $slaComplianceRate,
            'pendingConfirmationCount' => $pendingConfirmationCount,
            'invalidFlagCount' => $invalidFlagCount,
            'todayIncomingCount' => $todayIncomingCount,
            'todayCompletedCount' => $todayCompletedCount,
            'technicianCapacity' => [
                'activeTasks' => (int) $activeTasksTotal,
                'maxSlots' => $technicianModels->count() * 4,
                'technicians' => $technicians,
                'groups' => $groups,
            ],
            'statusBreakdown' => $statusBreakdown,
            'trendSeries' => [
                'day' => $this->buildDailyTrend($windowReports, $now),
                'week' => $this->buildWeeklyTrend($windowReports, $now),
                'month' => $this->buildMonthlyTrend($windowReports, $now),
            ],
            'flowSeries' => $this->buildFlowSeries($windowReports, $now),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function buildTeknisiProps(User $user): array
    {
        $now = now();
        $assignedBase = Report::query()->where('assigned_technician_id', $user->id);

        $activeStatuses = [
            ReportStatus::Ditugaskan,
            ReportStatus::DalamPerbaikan,
            ReportStatus::Tertunda,
            ReportStatus::MenungguKonfirmasi,
        ];

        $aktif = (clone $assignedBase)->whereIn('status', $activeStatuses)->count();
        $perluDimulai = (clone $assignedBase)->where('status', ReportStatus::Ditugaskan)->count();
        $tertunda = (clone $assignedBase)->where('status', ReportStatus::Tertunda)->count();
        $selesaiBulanIni = (clone $assignedBase)
            ->where('status', ReportStatus::Selesai)
            ->whereBetween('resolved_at', [$now->copy()->startOfMonth(), $now->copy()->endOfMonth()])
            ->count();

        $assignedTaskModels = (clone $assignedBase)
            ->with([
                'facility.room.building',
                'damageCategory',
                'assignedTechnician',
                'reporter',
                'logs' => fn ($logQuery) => $logQuery
                    ->where('action', ReportLogAction::RevisionRequested->value)
                    ->orderByDesc('created_at')
                    ->orderByDesc('id'),
            ])
            ->whereIn('status', $activeStatuses)
            ->orderByRaw(
                'CASE priority WHEN ? THEN 0 WHEN ? THEN 1 ELSE 2 END',
                [
                    ReportPriority::Tinggi->value,
                    ReportPriority::Sedang->value,
                ],
            )
            ->orderBy('sla_due_at')
            ->get();

        $assignedTasks = $assignedTaskModels
            ->map(fn (Report $report): array => $this->formatReportSummary($report))
            ->values()
            ->all();

        $urgentModel = $assignedTaskModels
            ->first(fn (Report $report): bool => $report->status !== ReportStatus::MenungguKonfirmasi)
            ?? $assignedTaskModels->first();

        $submittedAll = (clone $assignedBase)
            ->whereIn('status', [ReportStatus::MenungguKonfirmasi, ReportStatus::Selesai])
            ->get(['id', 'status', 'submitted_at', 'sla_due_at', 'rating']);

        $withSla = $submittedAll->filter(
            fn (Report $report): bool => $report->submitted_at !== null && $report->sla_due_at !== null,
        );
        $onTimeCount = $withSla->filter(
            fn (Report $report): bool => $report->submitted_at !== null
                && $report->sla_due_at !== null
                && $report->submitted_at->lessThanOrEqualTo($report->sla_due_at),
        )->count();

        $onTimeRate = $withSla->isNotEmpty()
            ? (int) round(($onTimeCount / $withSla->count()) * 100)
            : 100;
        $waitingConfirmationCount = $submittedAll
            ->where('status', ReportStatus::MenungguKonfirmasi)
            ->count();

        $ratedItems = $submittedAll->filter(fn (Report $report): bool => $report->rating !== null);
        $ratedCount = $ratedItems->count();
        $averageRating = $ratedCount > 0
            ? round((float) $ratedItems->avg('rating'), 1)
            : null;

        $allAssignedWithCategory = (clone $assignedBase)
            ->with('damageCategory:id,name')
            ->get(['id', 'damage_category_id']);

        $totalForCategories = $allAssignedWithCategory->count();
        $categoryBreakdown = $allAssignedWithCategory
            ->groupBy(fn (Report $report): string => $report->damageCategory->name ?? 'Lainnya')
            ->map(function (Collection $items, string $name) use ($totalForCategories): array {
                $count = $items->count();

                return [
                    'name' => $name,
                    'count' => $count,
                    'percentage' => $totalForCategories > 0 ? (int) round(($count / $totalForCategories) * 100) : 0,
                ];
            })
            ->sortByDesc('count')
            ->values()
            ->all();

        $todayLogs = ReportLog::query()
            ->with(['report.facility'])
            ->where('actor_id', $user->id)
            ->whereBetween('created_at', [$now->copy()->startOfDay(), $now->copy()->endOfDay()])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->map(function (ReportLog $log): array {
                return [
                    'id' => $log->id,
                    'report_code' => $log->report->code ?? '-',
                    'facility_name' => $log->report->facility->name ?? 'Fasilitas Kampus',
                    'action_label' => $log->to_status?->label() ?? $log->action->label(),
                    'note' => $log->note,
                    'time_label' => $log->created_at
                        ->timezone((string) config('app.timezone', 'Asia/Jakarta'))
                        ->format('H:i'),
                ];
            })
            ->values()
            ->all();

        $tz = (string) config('app.timezone', 'Asia/Jakarta');

        $recentRatings = (clone $assignedBase)
            ->with('facility:id,name')
            ->whereNotNull('rating')
            ->orderByDesc('rated_at')
            ->orderByDesc('id')
            ->limit(3)
            ->get()
            ->map(function (Report $report) use ($tz): array {
                return [
                    'id' => $report->id,
                    'code' => $report->code,
                    'facility_name' => $report->facility->name ?? 'Fasilitas Kampus',
                    'rating' => (int) ($report->rating ?? 0),
                    'rating_comment' => $report->rating_comment,
                    'rated_at_human' => $this->formatHumanDiff($report->rated_at, $tz),
                ];
            })
            ->values()
            ->all();

        return [
            'stats' => [
                'aktif' => $aktif,
                'perlu_dimulai' => $perluDimulai,
                'tertunda' => $tertunda,
                'selesai_bulan_ini' => $selesaiBulanIni,
            ],
            'assignedTasks' => $assignedTasks,
            'urgentTask' => $urgentModel instanceof Report
                ? $this->formatReportSummary($urgentModel)
                : null,
            'slaPerformance' => [
                'on_time_rate' => $onTimeRate,
                'on_time_count' => $onTimeCount,
                'waiting_confirmation_count' => $waitingConfirmationCount,
                'average_rating' => $averageRating,
                'rated_count' => $ratedCount,
            ],
            'categoryBreakdown' => $categoryBreakdown,
            'todayLogs' => $todayLogs,
            'recentRatings' => $recentRatings,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatReportSummary(Report $report, bool $maskReporter = false, bool $forPelapor = false): array
    {
        $tz = (string) config('app.timezone', 'Asia/Jakarta');
        $status = $report->status ?? ReportStatus::Menunggu;
        $priority = $report->priority;
        $latestRevisionNote = null;

        if (! $forPelapor && $report->relationLoaded('logs') && $status === ReportStatus::DalamPerbaikan && $report->submitted_at === null) {
            /** @var ReportLog|null $revisionLog */
            $revisionLog = $report->logs->first();
            $latestRevisionNote = $revisionLog instanceof ReportLog ? $revisionLog->note : null;
        }

        return [
            'id' => $report->id,
            'code' => $report->code,
            'facility_id' => $report->facility_id,
            'facility_name' => $report->facility->name ?? 'Fasilitas Kampus',
            'facility_asset_code' => $report->facility->asset_code ?? '-',
            'building_name' => $report->facility?->room?->building?->name,
            'room_name' => $report->facility?->room?->name,
            'category_name' => $report->damageCategory?->name,
            'location_detail' => $report->location_detail,
            'priority' => $priority->value,
            'priority_label' => $priority->label(),
            'status' => $status->value,
            'status_label' => $status->label(),
            'description' => $report->description,
            'reporter_name' => $maskReporter ? 'Pelapor Terdaftar' : $report->reporter?->name,
            'assigned_technician_id' => $report->assigned_technician_id,
            'assigned_technician_name' => $report->assignedTechnician?->name,
            'assigned_technician_specialty' => $report->assignedTechnician?->specialty?->label(),
            'sla_due_at' => $report->sla_due_at?->toIso8601String(),
            'sla_due_label' => $this->formatTranslatedDate($report->sla_due_at, $tz),
            'is_overdue' => $report->isOverdue(),
            'is_invalid_flagged' => $forPelapor ? false : $report->invalid_flagged_at !== null,
            'invalid_flag_note' => $forPelapor ? null : $report->invalid_flag_note,
            'latest_revision_note' => $latestRevisionNote,
            'rating' => $report->rating,
            'rating_comment' => $report->rating_comment,
            'created_at' => $report->created_at?->toIso8601String(),
            'created_at_human' => $this->formatHumanDiff($report->created_at, $tz),
            'updated_at_human' => $this->formatHumanDiff($report->updated_at, $tz),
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

    /**
     * @param  Collection<string, int|string>  $statusCounts
     * @return list<array<string, mixed>>
     */
    private function buildStatusBreakdown(Collection $statusCounts, int $total): array
    {
        $items = [];

        foreach (ReportStatus::cases() as $status) {
            $count = (int) ($statusCounts->get($status->value) ?? 0);

            if ($count === 0 && $total > 0) {
                continue;
            }

            $items[] = [
                'status' => $status->value,
                'label' => $status->label(),
                'count' => $count,
                'percentage' => $total > 0 ? (int) round(($count / $total) * 100) : 0,
                'color' => self::STATUS_COLORS[$status->value],
            ];
        }

        return $items;
    }

    /**
     * @param  Collection<int, Report>  $reports
     * @return list<array<string, mixed>>
     */
    private function buildDailyTrend(Collection $reports, CarbonInterface $now): array
    {
        $points = [];

        for ($i = 6; $i >= 0; $i--) {
            $day = $now->copy()->subDays($i);
            $dayKey = $day->format('Y-m-d');
            $dayReports = $reports->filter(
                fn (Report $report): bool => $report->created_at?->format('Y-m-d') === $dayKey,
            );

            $points[] = [
                'label' => $day->locale('id')->translatedFormat('d M'),
                'total' => $dayReports->count(),
                'dominant_priority' => $this->dominantPriority($dayReports),
            ];
        }

        return $points;
    }

    /**
     * @param  Collection<int, Report>  $reports
     * @return list<array<string, mixed>>
     */
    private function buildWeeklyTrend(Collection $reports, CarbonInterface $now): array
    {
        $points = [];

        for ($i = 5; $i >= 0; $i--) {
            $start = $now->copy()->subWeeks($i)->startOfWeek();
            $end = $now->copy()->subWeeks($i)->endOfWeek();

            $weekReports = $reports->filter(
                fn (Report $report): bool => $report->created_at !== null
                    && $report->created_at->between($start, $end),
            );

            $points[] = [
                'label' => 'M'.$start->format('W'),
                'total' => $weekReports->count(),
                'dominant_priority' => $this->dominantPriority($weekReports),
            ];
        }

        return $points;
    }

    /**
     * @param  Collection<int, Report>  $reports
     * @return list<array<string, mixed>>
     */
    private function buildMonthlyTrend(Collection $reports, CarbonInterface $now): array
    {
        $points = [];

        for ($i = 5; $i >= 0; $i--) {
            $month = $now->copy()->subMonths($i);
            $monthKey = $month->format('Y-m');

            $monthReports = $reports->filter(
                fn (Report $report): bool => $report->created_at?->format('Y-m') === $monthKey,
            );

            $points[] = [
                'label' => $month->locale('id')->translatedFormat('M'),
                'total' => $monthReports->count(),
                'dominant_priority' => $this->dominantPriority($monthReports),
            ];
        }

        return $points;
    }

    /**
     * @param  Collection<int, Report>  $reports
     * @return list<array<string, mixed>>
     */
    private function buildFlowSeries(Collection $reports, CarbonInterface $now): array
    {
        $points = [];

        for ($i = 4; $i >= 0; $i--) {
            $day = $now->copy()->subDays($i);
            $dayKey = $day->format('Y-m-d');

            $incoming = $reports->filter(
                fn (Report $report): bool => $report->created_at?->format('Y-m-d') === $dayKey,
            )->count();

            $completed = $reports->filter(
                fn (Report $report): bool => $report->status === ReportStatus::Selesai
                    && $report->resolved_at?->format('Y-m-d') === $dayKey,
            )->count();

            $points[] = [
                'label' => $day->locale('id')->translatedFormat('d M'),
                'incoming' => $incoming,
                'completed' => $completed,
            ];
        }

        return $points;
    }

    /**
     * @param  Collection<int, Report>  $reports
     */
    private function dominantPriority(Collection $reports): string
    {
        if ($reports->contains(fn (Report $report): bool => $report->priority === ReportPriority::Tinggi)) {
            return ReportPriority::Tinggi->value;
        }

        if ($reports->contains(fn (Report $report): bool => $report->priority === ReportPriority::Sedang)) {
            return ReportPriority::Sedang->value;
        }

        return ReportPriority::Rendah->value;
    }
}
