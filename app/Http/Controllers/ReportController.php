<?php

namespace App\Http\Controllers;

use App\Enums\FacilityCondition;
use App\Enums\PhotoType;
use App\Enums\ReportLogAction;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Admin\Concerns\AppliesMasterDataFilters;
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
use App\Services\ReportTransitionService;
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
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Throwable;

class ReportController extends Controller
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

    public function index(Request $request): Response|RedirectResponse
    {
        Gate::authorize('viewAny', Report::class);

        $user = $request->user();
        abort_unless($user instanceof User && $user->isActive(), 403);

        if ($user->hasRole(UserRole::Teknisi)) {
            return redirect()->route('technician.tasks');
        }

        if ($user->hasRole(UserRole::Admin)) {
            return $this->renderAdminIndex($request, $user);
        }

        return $this->renderPelaporIndex($request, $user);
    }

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
            ->activeHierarchy()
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
                ->activeHierarchy()
                ->whereKey((int) $rawFacilityId)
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

        $facility->loadMissing([
            'room:id,building_id,is_active',
            'room.building:id,is_active',
        ]);

        if (! $facility->isHierarchyActive()) {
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
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        Gate::authorize('create', Report::class);

        $user = $request->user();
        abort_unless($user instanceof User, 403);

        /** @var array<string, mixed> $validated */
        $validated = $request->validated();

        $facility = Facility::query()
            ->activeHierarchy()
            ->whereKey((int) $validated['facility_id'])
            ->first();

        if (! $facility instanceof Facility) {
            throw ValidationException::withMessages([
                'facility_id' => 'Fasilitas atau lokasi gedung/ruangannya sedang nonaktif.',
            ]);
        }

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
                        'original_name' => Str::limit($photo->getClientOriginalName(), 255, ''),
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

        $transitionService->notifyReportCreated($report, $user);

        return redirect()
            ->route('reports.show', $report)
            ->with('success', "Laporan {$report->code} berhasil dikirim.");
    }

    public function show(Request $request, Report $report): Response
    {
        Gate::authorize('view', $report);

        $user = $request->user();
        abort_unless($user instanceof User && $user->isActive(), 403);

        $tz = (string) config('app.timezone', 'Asia/Jakarta');

        $report->load([
            'facility:id,room_id,default_category_id,asset_code,name,condition_status,is_active',
            'facility.room:id,building_id,name,floor,is_active',
            'facility.room.building:id,code,name,is_active',
            'damageCategory:id,name,icon',
            'reporter:id,name,email,identity_number,phone,avatar_path',
            'assignedTechnician:id,name,specialty,avatar_path',
            'photos' => fn ($query) => $query->orderBy('created_at')->orderBy('id'),
            'photos.uploader:id,name,role',
            'logs' => fn ($query) => $query->orderBy('created_at')->orderBy('id'),
            'logs.actor:id,name,role',
            'watchers:id,report_id,user_id',
        ]);

        $isMaskedWatcher = $this->isMaskedWatcher($report, $user);

        $formattedPhotos = $report->photos
            ->map(function (ReportPhoto $photo) use ($report, $isMaskedWatcher, $tz): array {
                $isReporterUploader = $photo->uploaded_by === $report->reporter_id;
                $uploaderName = $isMaskedWatcher && $isReporterUploader
                    ? 'Pelapor Terdaftar'
                    : ($photo->uploader->name ?? 'Pengguna Terdaftar');

                return [
                    'id' => $photo->id,
                    'type' => $photo->type->value,
                    'type_label' => $photo->type === PhotoType::After
                        ? 'Foto Bukti Selesai'
                        : $photo->type->label(),
                    'url' => $photo->url(),
                    'original_name' => $photo->original_name,
                    'uploader_name' => $uploaderName,
                    'created_at' => $photo->created_at->toIso8601String(),
                    'created_at_label' => $this->formatTranslatedDate($photo->created_at, $tz),
                ];
            })
            ->values();

        $groupedPhotos = [
            'before' => $formattedPhotos->where('type', PhotoType::Before->value)->values()->all(),
            'inspection' => $formattedPhotos->where('type', PhotoType::Inspection->value)->values()->all(),
            'after' => $formattedPhotos->where('type', PhotoType::After->value)->values()->all(),
        ];

        $logs = $report->logs
            ->map(function (ReportLog $log) use ($report, $isMaskedWatcher, $tz): array {
                $isReporterActor = $log->actor_id !== null && $log->actor_id === $report->reporter_id;
                $actorName = $isMaskedWatcher && $isReporterActor
                    ? 'Pelapor Terdaftar'
                    : ($log->actor->name ?? 'Sistem RuangRawat');
                $actorRoleLabel = $isMaskedWatcher && $isReporterActor
                    ? 'Pelapor'
                    : ($log->actor?->role?->label() ?? 'Sistem');

                return [
                    'id' => $log->id,
                    'action' => $log->action->value,
                    'action_label' => $log->action->label(),
                    'from_status' => $log->from_status?->value,
                    'from_status_label' => $log->from_status?->label(),
                    'to_status' => $log->to_status?->value,
                    'to_status_label' => $log->to_status?->label(),
                    'actor_name' => $actorName,
                    'actor_role_label' => $actorRoleLabel,
                    'note' => $log->note,
                    'created_at' => $log->created_at->toIso8601String(),
                    'created_at_label' => $this->formatTranslatedDate($log->created_at, $tz),
                    'created_at_human' => $this->formatHumanDiff($log->created_at, $tz),
                ];
            })
            ->values()
            ->all();

        $status = $report->status ?? ReportStatus::Menunggu;
        $priority = $report->priority;
        $facility = $report->facility;
        $room = $facility?->room;
        $building = $room?->building;
        $facilityCondition = $facility->condition_status ?? FacilityCondition::Normal;
        $assignedTechnician = $report->assignedTechnician;
        $isFacilityActive = $facility !== null && $facility->isHierarchyActive();

        $isWatching = $report->watchers->contains('user_id', $user->id);
        $canCancel = $user->can('cancel', $report);
        $canWatch = $user->hasRole(UserRole::Pelapor)
            && $report->reporter_id !== $user->id
            && ! $isWatching
            && $status->isActive()
            && $isFacilityActive;
        $canUnwatch = $user->hasRole(UserRole::Pelapor) && $isWatching;

        $isAdmin = $user->hasRole(UserRole::Admin);
        $isAssignedTechnician = $user->hasRole(UserRole::Teknisi)
            && $report->assigned_technician_id === $user->id;

        /** @var ReportLog|null $latestRevisionLog */
        $latestRevisionLog = $report->logs
            ->where('action', ReportLogAction::RevisionRequested)
            ->sortByDesc('id')
            ->first();

        $latestRevisionNote = $status === ReportStatus::DalamPerbaikan
            && $report->submitted_at === null
            && $latestRevisionLog instanceof ReportLog
            ? $latestRevisionLog->note
            : null;

        $adminTriage = null;

        if ($isAdmin) {
            $activeTechnicianStatuses = [
                ReportStatus::Ditugaskan->value,
                ReportStatus::DalamPerbaikan->value,
                ReportStatus::Tertunda->value,
                ReportStatus::MenungguKonfirmasi->value,
            ];

            $triageTechnicians = User::query()
                ->where('role', UserRole::Teknisi->value)
                ->where('is_active', true)
                ->withCount([
                    'assignedReports as active_tasks_count' => fn (Builder $taskQuery): Builder => $taskQuery
                        ->whereIn('status', $activeTechnicianStatuses),
                ])
                ->orderBy('active_tasks_count')
                ->orderBy('name')
                ->get(['id', 'name', 'specialty'])
                ->map(fn (User $tech): array => [
                    'id' => $tech->id,
                    'name' => $tech->name,
                    'specialty_label' => $tech->specialty?->label() ?? 'Umum',
                    'active_tasks_count' => (int) ($tech->getAttribute('active_tasks_count') ?? 0),
                ])
                ->values()
                ->all();

            $adminTriage = [
                'technicians' => $triageTechnicians,
                'priorityOptions' => $this->priorityOptions(),
            ];
        }

        return Inertia::render('reports/show', [
            'report' => [
                'id' => $report->id,
                'code' => $report->code,
                'location_detail' => $report->location_detail,
                'priority' => $priority->value,
                'priority_label' => $priority->label(),
                'status' => $status->value,
                'status_label' => $status->label(),
                'is_terminal' => $status->isTerminal(),
                'description' => $report->description,
                'rejection_reason' => $report->rejection_reason,
                'resolution_note' => $report->resolution_note,
                'invalid_flagged_at' => $report->invalid_flagged_at?->toIso8601String(),
                'invalid_flagged_at_label' => $this->formatTranslatedDate($report->invalid_flagged_at, $tz),
                'invalid_flag_note' => $report->invalid_flag_note,
                'is_invalid_flagged' => $report->invalid_flagged_at !== null,
                'sla_due_at' => $report->sla_due_at?->toIso8601String(),
                'sla_due_label' => $this->formatTranslatedDate($report->sla_due_at, $tz),
                'is_overdue' => $report->isOverdue(),
                'assigned_at' => $report->assigned_at?->toIso8601String(),
                'assigned_at_label' => $this->formatTranslatedDate($report->assigned_at, $tz),
                'started_at_label' => $this->formatTranslatedDate($report->started_at, $tz),
                'submitted_at_label' => $this->formatTranslatedDate($report->submitted_at, $tz),
                'resolved_at_label' => $this->formatTranslatedDate($report->resolved_at, $tz),
                'rejected_at_label' => $this->formatTranslatedDate($report->rejected_at, $tz),
                'cancelled_at' => $report->cancelled_at?->toIso8601String(),
                'cancelled_at_label' => $this->formatTranslatedDate($report->cancelled_at, $tz),
                'rating' => $report->rating,
                'rating_comment' => $report->rating_comment,
                'rated_at_label' => $this->formatTranslatedDate($report->rated_at, $tz),
                'created_at' => $report->created_at?->toIso8601String(),
                'created_at_label' => $this->formatTranslatedDate($report->created_at, $tz),
                'created_at_human' => $this->formatHumanDiff($report->created_at, $tz),
                'updated_at_human' => $this->formatHumanDiff($report->updated_at, $tz),
                'watchers_count' => $report->watchers->count(),
                'facility' => [
                    'id' => $report->facility_id,
                    'asset_code' => $facility->asset_code ?? '-',
                    'name' => $facility->name ?? 'Fasilitas Kampus',
                    'condition_status' => $facilityCondition->value,
                    'condition_label' => $facilityCondition->label(),
                    'is_active' => $isFacilityActive,
                    'building_code' => $building->code ?? '-',
                    'building_name' => $building->name ?? '-',
                    'room_name' => $room->name ?? '-',
                    'room_floor' => $room->floor ?? '-',
                ],
                'category' => $report->damageCategory !== null ? [
                    'id' => $report->damageCategory->id,
                    'name' => $report->damageCategory->name,
                    'icon' => $report->damageCategory->icon,
                ] : null,
                'reporter' => $isMaskedWatcher ? [
                    'name' => 'Pelapor Terdaftar',
                    'email' => null,
                    'identity_number' => null,
                    'phone' => null,
                    'avatar_url' => null,
                    'is_masked' => true,
                ] : [
                    'name' => $report->reporter->name ?? 'Pelapor Terdaftar',
                    'email' => $report->reporter?->email,
                    'identity_number' => $report->reporter?->identity_number,
                    'phone' => $report->reporter?->phone,
                    'avatar_url' => $report->reporter?->avatarUrl(),
                    'is_masked' => false,
                ],
                'assigned_technician' => $assignedTechnician !== null ? [
                    'id' => $assignedTechnician->id,
                    'name' => $assignedTechnician->name,
                    'specialty' => $assignedTechnician->specialty?->value,
                    'specialty_label' => $assignedTechnician->specialty?->label() ?? 'Umum',
                    'avatar_url' => $assignedTechnician->avatarUrl(),
                ] : null,
            ],
            'photos' => $groupedPhotos,
            'logs' => $logs,
            'latestRevisionNote' => $latestRevisionNote,
            'adminTriage' => $adminTriage,
            'permissions' => [
                'canCancel' => $canCancel,
                'isWatching' => $isWatching,
                'canWatch' => $canWatch,
                'canUnwatch' => $canUnwatch,
                'isMaskedWatcher' => $isMaskedWatcher,
                'canAssign' => $isAdmin && $status === ReportStatus::Menunggu,
                'canReassign' => $isAdmin && in_array($status, [
                    ReportStatus::Ditugaskan,
                    ReportStatus::DalamPerbaikan,
                    ReportStatus::Tertunda,
                ], true),
                'canChangePriority' => $isAdmin && ! $status->isTerminal(),
                'canReject' => $isAdmin && in_array($status, [
                    ReportStatus::Menunggu,
                    ReportStatus::Ditugaskan,
                    ReportStatus::DalamPerbaikan,
                    ReportStatus::Tertunda,
                ], true),
                'canDismissInvalidFlag' => $isAdmin
                    && ! $status->isTerminal()
                    && $report->invalid_flagged_at !== null,
                'canConfirm' => $isAdmin && $status === ReportStatus::MenungguKonfirmasi,
                'canRequestRevision' => $isAdmin && $status === ReportStatus::MenungguKonfirmasi,
                'canStartWork' => $isAssignedTechnician && $status === ReportStatus::Ditugaskan,
                'canPauseWork' => $isAssignedTechnician && $status === ReportStatus::DalamPerbaikan,
                'canResumeWork' => $isAssignedTechnician && $status === ReportStatus::Tertunda,
                'canFlagInvalid' => $isAssignedTechnician && in_array($status, [
                    ReportStatus::Ditugaskan,
                    ReportStatus::DalamPerbaikan,
                    ReportStatus::Tertunda,
                ], true),
                'canSubmitCompletion' => $isAssignedTechnician && $status === ReportStatus::DalamPerbaikan,
            ],
        ]);
    }

    public function cancel(
        Request $request,
        Report $report,
        FacilityConditionService $conditionService,
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        $user = $request->user();

        if (! $user instanceof User || ! $user->isActive() || ! $user->hasRole(UserRole::Pelapor) || $report->reporter_id !== $user->id) {
            abort(403);
        }

        if ($report->status !== ReportStatus::Menunggu) {
            throw ValidationException::withMessages([
                'status' => 'Hanya laporan berstatus Menunggu yang dapat dibatalkan.',
            ]);
        }

        /** @var array{note?: string|null} $validated */
        $validated = $request->validate(
            [
                'note' => ['nullable', 'string', 'max:500'],
            ],
            [
                'note.string' => 'Alasan pembatalan harus berupa teks.',
                'note.max' => 'Alasan pembatalan maksimal 500 karakter.',
            ],
            [
                'note' => 'alasan pembatalan',
            ],
        );

        $rawNote = isset($validated['note']) ? trim($validated['note']) : '';
        $note = $rawNote !== '' ? $rawNote : null;

        /** @var Report $cancelledReport */
        $cancelledReport = DB::transaction(function () use ($report, $user, $note, $conditionService): Report {
            $lockedReport = Report::query()
                ->with('facility')
                ->whereKey($report->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedReport->status !== ReportStatus::Menunggu) {
                throw ValidationException::withMessages([
                    'status' => 'Hanya laporan berstatus Menunggu yang dapat dibatalkan.',
                ]);
            }

            $lockedReport->forceFill([
                'status' => ReportStatus::Dibatalkan,
                'cancelled_at' => now('Asia/Jakarta'),
            ])->save();

            ReportLog::create([
                'report_id' => $lockedReport->id,
                'actor_id' => $user->id,
                'action' => ReportLogAction::Cancelled,
                'from_status' => ReportStatus::Menunggu,
                'to_status' => ReportStatus::Dibatalkan,
                'note' => $note,
            ]);

            $facility = $lockedReport->facility;

            if ($facility !== null) {
                $conditionService->sync($facility);
            }

            return $lockedReport;
        });

        $transitionService->notifyReportCancelled($cancelledReport, $user);

        return redirect()
            ->route('reports.show', $report)
            ->with('success', "Laporan {$report->code} berhasil dibatalkan.");
    }

    private function renderPelaporIndex(Request $request, User $user): Response
    {
        $tz = (string) config('app.timezone', 'Asia/Jakarta');
        $tab = $request->string('tab')->toString() === 'watched' ? 'watched' : 'mine';
        $search = $this->resolveSearchTerm($request);
        $statusEnum = ReportStatus::tryFrom($request->string('status')->toString());
        $priorityEnum = ReportPriority::tryFrom($request->string('priority')->toString());

        $mineCount = Report::query()->where('reporter_id', $user->id)->count();
        $watchedCount = Report::query()
            ->whereHas('watchers', fn (Builder $query): Builder => $query->where('user_id', $user->id))
            ->count();

        $query = Report::query()
            ->with([
                'facility:id,room_id,asset_code,name',
                'facility.room:id,building_id,name,floor',
                'facility.room.building:id,code,name',
                'damageCategory:id,name,icon',
                'assignedTechnician:id,name,specialty',
                'reporter:id,name',
            ])
            ->withCount(['photos'])
            ->withExists([
                'watchers as is_watching' => fn (Builder $watchQuery): Builder => $watchQuery->where('user_id', $user->id),
            ]);

        if ($tab === 'watched') {
            $query->whereHas('watchers', fn (Builder $watchQuery): Builder => $watchQuery->where('user_id', $user->id));
        } else {
            $query->where('reporter_id', $user->id);
        }

        if ($search !== '') {
            $this->applyReportSearchFilter($query, $search, false);
        }

        if ($statusEnum !== null) {
            $query->where('status', $statusEnum->value);
        }

        if ($priorityEnum !== null) {
            $query->where('priority', $priorityEnum->value);
        }

        $reports = $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(12)
            ->withQueryString()
            ->through(fn (Report $report): array => $this->formatReportListItem($report, $user, $tz));

        return Inertia::render('reports/index', [
            'reports' => $reports,
            'tab' => $tab,
            'counts' => [
                'mine' => $mineCount,
                'watched' => $watchedCount,
            ],
            'filters' => [
                'tab' => $tab,
                'q' => $search,
                'status' => $statusEnum !== null ? $statusEnum->value : 'all',
                'priority' => $priorityEnum !== null ? $priorityEnum->value : 'all',
            ],
            'statusOptions' => $this->statusOptions(),
            'priorityOptions' => $this->priorityOptions(),
        ]);
    }

    private function renderAdminIndex(Request $request, User $user): Response
    {
        $tz = (string) config('app.timezone', 'Asia/Jakarta');
        $search = $this->resolveSearchTerm($request);
        $statusEnum = ReportStatus::tryFrom($request->string('status')->toString());
        $priorityEnum = ReportPriority::tryFrom($request->string('priority')->toString());

        $rawBuildingId = $request->input('building_id');
        $buildingId = is_numeric($rawBuildingId) && (int) $rawBuildingId > 0 ? (int) $rawBuildingId : null;

        $rawCategoryId = $request->input('category_id');
        $categoryId = is_numeric($rawCategoryId) && (int) $rawCategoryId > 0 ? (int) $rawCategoryId : null;

        $rawTechnicianId = $request->input('technician_id');
        $technicianId = is_numeric($rawTechnicianId) && (int) $rawTechnicianId > 0 ? (int) $rawTechnicianId : null;

        $overdueOnly = $request->boolean('overdue');
        $invalidFlaggedOnly = $request->boolean('invalid_flagged');

        $query = Report::query()
            ->with([
                'facility:id,room_id,asset_code,name',
                'facility.room:id,building_id,name,floor',
                'facility.room.building:id,code,name',
                'damageCategory:id,name,icon',
                'assignedTechnician:id,name,specialty',
                'reporter:id,name',
            ])
            ->withCount(['photos']);

        if ($search !== '') {
            $this->applyReportSearchFilter($query, $search, true);
        }

        if ($statusEnum !== null) {
            $query->where('status', $statusEnum->value);
        }

        if ($priorityEnum !== null) {
            $query->where('priority', $priorityEnum->value);
        }

        if ($buildingId !== null) {
            $query->whereHas('facility.room', function (Builder $roomQuery) use ($buildingId): void {
                $roomQuery->where('building_id', $buildingId);
            });
        }

        if ($categoryId !== null) {
            $query->where('damage_category_id', $categoryId);
        }

        if ($technicianId !== null) {
            $query->where('assigned_technician_id', $technicianId);
        }

        if ($overdueOnly) {
            $query->whereIn('status', self::ACTIVE_STATUSES)
                ->whereNotNull('sla_due_at')
                ->where('sla_due_at', '<', now());
        }

        if ($invalidFlaggedOnly) {
            $query->whereIn('status', self::ACTIVE_STATUSES)
                ->whereNotNull('invalid_flagged_at');
        }

        $reports = $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(12)
            ->withQueryString()
            ->through(fn (Report $report): array => $this->formatReportListItem($report, $user, $tz));

        $buildings = Building::query()
            ->orderByDesc('is_active')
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

        $categories = DamageCategory::query()
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->get(['id', 'name', 'icon', 'is_active'])
            ->map(fn (DamageCategory $category): array => [
                'id' => $category->id,
                'name' => $category->name,
                'icon' => $category->icon,
                'is_active' => $category->is_active,
            ])
            ->values();

        $activeTechnicianStatuses = [
            ReportStatus::Ditugaskan->value,
            ReportStatus::DalamPerbaikan->value,
            ReportStatus::Tertunda->value,
            ReportStatus::MenungguKonfirmasi->value,
        ];

        $technicians = User::query()
            ->where('role', UserRole::Teknisi->value)
            ->withCount([
                'assignedReports as active_tasks_count' => fn (Builder $taskQuery): Builder => $taskQuery
                    ->whereIn('status', $activeTechnicianStatuses),
            ])
            ->orderByDesc('is_active')
            ->orderBy('active_tasks_count')
            ->orderBy('name')
            ->get(['id', 'name', 'specialty', 'is_active'])
            ->map(fn (User $tech): array => [
                'id' => $tech->id,
                'name' => $tech->name,
                'specialty_label' => $tech->specialty?->label() ?? 'Umum',
                'is_active' => $tech->is_active,
                'active_tasks_count' => (int) ($tech->getAttribute('active_tasks_count') ?? 0),
            ])
            ->values();

        $selectedTechnician = null;

        if ($technicianId !== null) {
            $matchedTechnician = $technicians->firstWhere('id', $technicianId);

            if ($matchedTechnician !== null) {
                $selectedTechnician = $matchedTechnician;
            } else {
                $fallbackUser = User::query()
                    ->select(['id', 'name', 'specialty', 'is_active'])
                    ->withCount([
                        'assignedReports as active_tasks_count' => fn (Builder $taskQuery): Builder => $taskQuery
                            ->whereIn('status', $activeTechnicianStatuses),
                    ])
                    ->find($technicianId);

                if ($fallbackUser instanceof User) {
                    $selectedTechnician = [
                        'id' => $fallbackUser->id,
                        'name' => $fallbackUser->name,
                        'specialty_label' => $fallbackUser->specialty?->label() ?? 'Umum',
                        'is_active' => $fallbackUser->is_active,
                        'active_tasks_count' => (int) ($fallbackUser->getAttribute('active_tasks_count') ?? 0),
                    ];
                }
            }
        }

        $now = now();

        return Inertia::render('reports/admin-index', [
            'reports' => $reports,
            'filters' => [
                'q' => $search,
                'status' => $statusEnum !== null ? $statusEnum->value : 'all',
                'priority' => $priorityEnum !== null ? $priorityEnum->value : 'all',
                'building_id' => $buildingId !== null ? (string) $buildingId : '',
                'category_id' => $categoryId !== null ? (string) $categoryId : '',
                'technician_id' => $technicianId !== null ? (string) $technicianId : '',
                'overdue' => $overdueOnly,
                'invalid_flagged' => $invalidFlaggedOnly,
            ],
            'selectedTechnician' => $selectedTechnician,
            'buildings' => $buildings,
            'categories' => $categories,
            'technicians' => $technicians,
            'statusOptions' => $this->statusOptions(),
            'priorityOptions' => $this->priorityOptions(),
            'summary' => [
                'total' => Report::query()->count(),
                'waiting' => Report::query()->where('status', ReportStatus::Menunggu->value)->count(),
                'in_progress' => Report::query()->whereIn('status', [
                    ReportStatus::Ditugaskan->value,
                    ReportStatus::DalamPerbaikan->value,
                    ReportStatus::Tertunda->value,
                    ReportStatus::MenungguKonfirmasi->value,
                ])->count(),
                'pending_confirmation' => Report::query()->where('status', ReportStatus::MenungguKonfirmasi->value)->count(),
                'overdue' => Report::query()
                    ->whereIn('status', self::ACTIVE_STATUSES)
                    ->whereNotNull('sla_due_at')
                    ->where('sla_due_at', '<', $now)
                    ->count(),
                'invalid_flagged' => Report::query()
                    ->whereIn('status', self::ACTIVE_STATUSES)
                    ->whereNotNull('invalid_flagged_at')
                    ->count(),
                'filtered' => $reports->total(),
            ],
        ]);
    }

    private function resolveSearchTerm(Request $request): string
    {
        $primary = trim($request->string('q')->toString());

        if ($primary !== '') {
            return $primary;
        }

        return trim($request->string('search')->toString());
    }

    /**
     * @param  Builder<Report>  $query
     */
    private function applyReportSearchFilter(Builder $query, string $search, bool $includeReporterIdentity): void
    {
        $like = $this->escapeLikePattern($search);

        $query->where(function (Builder $builder) use ($like, $includeReporterIdentity): void {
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
                })
                ->orWhereHas('assignedTechnician', function (Builder $techQuery) use ($like): void {
                    $techQuery->where('name', 'like', $like);
                });

            if ($includeReporterIdentity) {
                $builder->orWhereHas('reporter', function (Builder $reporterQuery) use ($like): void {
                    $reporterQuery
                        ->where('name', 'like', $like)
                        ->orWhere('email', 'like', $like)
                        ->orWhere('identity_number', 'like', $like);
                });
            }
        });
    }

    private function isMaskedWatcher(Report $report, User $user): bool
    {
        return ! $user->hasRole(UserRole::Admin)
            && $report->reporter_id !== $user->id
            && $report->assigned_technician_id !== $user->id;
    }

    /**
     * @return array<string, mixed>
     */
    private function formatReportListItem(Report $report, User $user, string $tz): array
    {
        $status = $report->status ?? ReportStatus::Menunggu;
        $priority = $report->priority;
        $facility = $report->facility;
        $room = $facility?->room;
        $building = $room?->building;
        $isMaskedWatcher = $this->isMaskedWatcher($report, $user);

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
            'reporter_name' => $isMaskedWatcher
                ? 'Pelapor Terdaftar'
                : ($report->reporter->name ?? 'Pelapor Terdaftar'),
            'is_masked_watcher' => $isMaskedWatcher,
            'is_owner' => $report->reporter_id === $user->id,
            'is_watching' => (bool) ($report->getAttribute('is_watching') ?? false),
            'assigned_technician_id' => $report->assigned_technician_id,
            'assigned_technician_name' => $report->assignedTechnician?->name,
            'assigned_technician_specialty' => $report->assignedTechnician?->specialty?->label(),
            'sla_due_at' => $report->sla_due_at?->toIso8601String(),
            'sla_due_label' => $this->formatTranslatedDate($report->sla_due_at, $tz),
            'is_overdue' => $report->isOverdue(),
            'is_invalid_flagged' => $report->invalid_flagged_at !== null,
            'invalid_flag_note' => $report->invalid_flag_note,
            'photos_count' => (int) ($report->getAttribute('photos_count') ?? 0),
            'created_at' => $report->created_at?->toIso8601String(),
            'created_at_label' => $this->formatTranslatedDate($report->created_at, $tz),
            'created_at_human' => $this->formatHumanDiff($report->created_at, $tz),
            'updated_at_human' => $this->formatHumanDiff($report->updated_at, $tz),
        ];
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    private function statusOptions(): array
    {
        return array_map(
            static fn (ReportStatus $status): array => [
                'value' => $status->value,
                'label' => $status->label(),
            ],
            ReportStatus::cases(),
        );
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    private function priorityOptions(): array
    {
        return array_map(
            static fn (ReportPriority $priority): array => [
                'value' => $priority->value,
                'label' => $priority->label(),
            ],
            ReportPriority::cases(),
        );
    }

    private function formatTranslatedDate(?CarbonInterface $date, string $tz): ?string
    {
        if ($date === null) {
            return null;
        }

        return $date->copy()->timezone($tz)->locale('id')->translatedFormat('d M Y, H:i');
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
