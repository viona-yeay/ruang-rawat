<?php

namespace App\Http\Controllers;

use App\Enums\FacilityCondition;
use App\Enums\PhotoType;
use App\Enums\ReportLogAction;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Http\Requests\Reports\StoreReportRequest;
use App\Models\Building;
use App\Models\DamageCategory;
use App\Models\Facility;
use App\Models\Report;
use App\Models\ReportLog;
use App\Models\ReportPhoto;
use App\Models\Room;
use App\Models\User;
use App\Services\FacilityConditionService;
use App\Services\ReportCodeGenerator;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Throwable;

class ReportController extends Controller
{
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

    public function create(Request $request): Response
    {
        Gate::authorize('create', Report::class);

        $user = $request->user();
        abort_unless($user instanceof User, 403);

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

        $rooms = Room::query()
            ->where('is_active', true)
            ->whereHas('building', fn (Builder $query): Builder => $query->where('is_active', true))
            ->orderBy('building_id')
            ->orderBy('floor')
            ->orderBy('name')
            ->get(['id', 'building_id', 'name', 'floor', 'is_active'])
            ->map(fn (Room $room): array => [
                'id' => $room->id,
                'building_id' => $room->building_id,
                'name' => $room->name,
                'floor' => $room->floor,
                'is_active' => $room->is_active,
            ])
            ->values();

        $facilities = Facility::query()
            ->where('is_active', true)
            ->whereHas('room', fn (Builder $roomQuery): Builder => $roomQuery
                ->where('is_active', true)
                ->whereHas('building', fn (Builder $buildingQuery): Builder => $buildingQuery->where('is_active', true)))
            ->with([
                'room:id,building_id,name,floor',
                'room.building:id,code,name',
                'defaultCategory:id,name,icon,is_active',
            ])
            ->orderBy('name')
            ->orderBy('asset_code')
            ->get()
            ->map(function (Facility $facility): array {
                $room = $facility->room;
                $building = $room?->building;
                $defaultCategory = $facility->defaultCategory;
                $activeDefaultCategory = $defaultCategory !== null && $defaultCategory->is_active
                    ? $defaultCategory
                    : null;
                $condition = $facility->condition_status ?? FacilityCondition::Normal;
                $roomName = $room !== null ? $room->name : '-';
                $roomFloor = $room !== null ? $room->floor : '-';

                return [
                    'id' => $facility->id,
                    'asset_code' => $facility->asset_code,
                    'name' => $facility->name,
                    'room_id' => $facility->room_id,
                    'building_id' => $building?->id,
                    'building_code' => $building !== null ? $building->code : '-',
                    'building_name' => $building !== null ? $building->name : '-',
                    'room_name' => $roomName,
                    'room_floor' => $roomFloor,
                    'location_label' => "{$roomName} · {$roomFloor}",
                    'default_category_id' => $activeDefaultCategory?->id,
                    'default_category_name' => $activeDefaultCategory?->name,
                    'condition_status' => $condition->value,
                    'condition_label' => $condition->label(),
                ];
            })
            ->values();

        $categories = DamageCategory::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'icon', 'is_active'])
            ->map(fn (DamageCategory $category): array => [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
                'icon' => $category->icon,
                'is_active' => $category->is_active,
            ])
            ->values();

        $rawFacilityId = $request->input('facility');
        $preselectedFacility = is_numeric($rawFacilityId) && (int) $rawFacilityId > 0
            ? Facility::query()
                ->whereKey((int) $rawFacilityId)
                ->where('is_active', true)
                ->whereHas('room', fn (Builder $roomQuery): Builder => $roomQuery
                    ->where('is_active', true)
                    ->whereHas('building', fn (Builder $buildingQuery): Builder => $buildingQuery->where('is_active', true)))
                ->first()
            : null;

        $activeDuplicates = $preselectedFacility instanceof Facility
            ? $this->getSafeActiveDuplicates($preselectedFacility, $user)
            : [];

        $priorities = array_map(
            fn (ReportPriority $priority): array => [
                'value' => $priority->value,
                'label' => $priority->label(),
                'sla_hours' => $priority->slaHours(),
            ],
            ReportPriority::cases(),
        );

        return Inertia::render('reports/create', [
            'buildings' => $buildings,
            'rooms' => $rooms,
            'facilities' => $facilities,
            'categories' => $categories,
            'priorities' => $priorities,
            'preselectedFacilityId' => $preselectedFacility?->id,
            'activeDuplicates' => $activeDuplicates,
        ]);
    }

    public function activeDuplicates(Request $request, Facility $facility): JsonResponse
    {
        Gate::authorize('view', $facility);

        $user = $request->user();
        abort_unless($user instanceof User, 403);

        if (! $facility->is_active) {
            abort(404);
        }

        return response()->json([
            'duplicates' => $this->getSafeActiveDuplicates($facility, $user),
        ]);
    }

    public function store(
        StoreReportRequest $request,
        ReportCodeGenerator $codeGenerator,
        FacilityConditionService $conditionService,
    ): RedirectResponse {
        Gate::authorize('create', Report::class);

        $user = $request->user();
        abort_unless($user instanceof User, 403);

        /** @var array<string, mixed> $validated */
        $validated = $request->validated();

        $facility = Facility::query()
            ->whereKey((int) $validated['facility_id'])
            ->where('is_active', true)
            ->firstOrFail();

        $priority = ReportPriority::from((string) $validated['priority']);

        $rawPhotos = $request->file('photos', []);

        /** @var list<UploadedFile> $uploadedPhotos */
        $uploadedPhotos = is_array($rawPhotos) ? array_values($rawPhotos) : [];

        /** @var list<string> $storedPaths */
        $storedPaths = [];

        try {
            /** @var Report $report */
            $report = DB::transaction(function () use (
                $validated,
                $user,
                $facility,
                $priority,
                $uploadedPhotos,
                $codeGenerator,
                $conditionService,
                &$storedPaths,
            ): Report {
                $now = now('Asia/Jakarta');

                $report = Report::create([
                    'code' => $codeGenerator->generate($now),
                    'reporter_id' => $user->id,
                    'facility_id' => $facility->id,
                    'damage_category_id' => (int) $validated['damage_category_id'],
                    'location_detail' => (string) $validated['location_detail'],
                    'priority' => $priority,
                    'status' => ReportStatus::Menunggu,
                    'description' => (string) $validated['description'],
                    'sla_due_at' => $now->copy()->addHours($priority->slaHours()),
                ]);

                foreach ($uploadedPhotos as $photo) {
                    $path = $photo->store("reports/{$report->id}/before", 'public');

                    if (! is_string($path) || $path === '') {
                        throw new RuntimeException('Gagal menyimpan foto lampiran.');
                    }

                    $storedPaths[] = $path;

                    ReportPhoto::create([
                        'report_id' => $report->id,
                        'uploaded_by' => $user->id,
                        'type' => PhotoType::Before,
                        'path' => $path,
                        'original_name' => $photo->getClientOriginalName(),
                    ]);
                }

                ReportLog::create([
                    'report_id' => $report->id,
                    'actor_id' => $user->id,
                    'action' => ReportLogAction::Created,
                    'from_status' => null,
                    'to_status' => ReportStatus::Menunggu,
                    'note' => 'Laporan kerusakan dibuat.',
                    'metadata' => [
                        'priority' => $priority->value,
                        'photos_count' => count($storedPaths),
                    ],
                ]);

                $conditionService->sync($facility);

                return $report;
            });
        } catch (Throwable $exception) {
            if ($storedPaths !== []) {
                Storage::disk('public')->delete($storedPaths);
            }

            throw $exception;
        }

        return redirect()
            ->route('reports.show', $report)
            ->with('success', "Laporan {$report->code} berhasil dikirim.");
    }

    /**
     * Build zero-PII active duplicate report summaries for a facility.
     *
     * @return array<int, array<string, mixed>>
     */
    private function getSafeActiveDuplicates(Facility $facility, User $user): array
    {
        $tz = (string) config('app.timezone', 'Asia/Jakarta');

        $reports = $facility->reports()
            ->select([
                'id',
                'code',
                'reporter_id',
                'facility_id',
                'damage_category_id',
                'assigned_technician_id',
                'location_detail',
                'priority',
                'status',
                'description',
                'created_at',
            ])
            ->whereIn('status', self::ACTIVE_STATUSES)
            ->with([
                'damageCategory:id,name',
                'assignedTechnician:id,name',
            ])
            ->withExists([
                'watchers as is_watching' => fn (Builder $query): Builder => $query->where('user_id', $user->id),
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        return $reports
            ->map(function (Report $report) use ($user, $tz): array {
                $status = $report->status ?? ReportStatus::Menunggu;
                $priority = $report->priority;

                return [
                    'id' => $report->id,
                    'code' => $report->code,
                    'status' => $status->value,
                    'status_label' => $status->label(),
                    'priority' => $priority->value,
                    'priority_label' => $priority->label(),
                    'category_name' => $report->damageCategory?->name,
                    'location_detail' => $report->location_detail,
                    'description_excerpt' => Str::limit($report->description, 160),
                    'created_at_human' => $this->formatHumanDiff($report->created_at, $tz),
                    'assigned_technician_name' => $report->assignedTechnician?->name,
                    'is_watching' => (bool) $report->getAttribute('is_watching'),
                    'is_owner' => $report->reporter_id === $user->id,
                ];
            })
            ->values()
            ->all();
    }

    private function formatHumanDiff(?CarbonInterface $date, string $tz): ?string
    {
        if ($date === null) {
            return null;
        }

        return $date->copy()->timezone($tz)->locale('id')->diffForHumans();
    }
}
