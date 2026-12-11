<?php

namespace App\Services;

use App\Enums\PhotoType;
use App\Enums\ReportLogAction;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Events\ReportUpdated;
use App\Models\Report;
use App\Models\ReportLog;
use App\Models\ReportPhoto;
use App\Models\User;
use App\Notifications\ReportActivityNotification;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

class ReportTransitionService
{
    public function __construct(
        private readonly FacilityConditionService $conditionService,
    ) {}

    public function notifyReportCreated(Report $report, User $actor): void
    {
        $report->loadMissing(['facility', 'reporter']);
        $facilityName = $report->facility->name ?? 'Fasilitas Kampus';
        $admins = $this->activeAdminsExcluding($actor->id);
        $message = "{$report->code}: Laporan kerusakan baru pada {$facilityName} menunggu peninjauan Admin.";
        $occurredAt = now('Asia/Jakarta')->toIso8601String();

        $this->sendNotificationsAndBroadcast(
            report: $report,
            recipients: $admins,
            title: 'Laporan Kerusakan Baru',
            message: $message,
            action: ReportLogAction::Created,
            broadcastMessage: $message,
            occurredAt: $occurredAt,
            extraRecipientIds: [],
        );
    }

    public function notifyReportCancelled(Report $report, User $actor): void
    {
        $report->loadMissing(['facility', 'watchers.user']);
        $facilityName = $report->facility->name ?? 'Fasilitas Kampus';
        $recipients = $this->mergeUsers(
            $this->activeAdminsExcluding($actor->id),
            $this->watcherUsersExcluding($report, $actor->id),
        );
        $message = "{$report->code}: Laporan pada {$facilityName} dibatalkan oleh pelapor.";
        $occurredAt = now('Asia/Jakarta')->toIso8601String();

        $this->sendNotificationsAndBroadcast(
            report: $report,
            recipients: $recipients,
            title: 'Laporan Dibatalkan',
            message: $message,
            action: ReportLogAction::Cancelled,
            broadcastMessage: $message,
            occurredAt: $occurredAt,
        );
    }

    public function assign(
        User $admin,
        Report $report,
        User $technician,
        ?ReportPriority $priority = null,
        ?string $note = null,
    ): Report {
        $this->ensureActiveAdmin($admin);

        if (! $technician->isActive() || ! $technician->hasRole(UserRole::Teknisi)) {
            throw ValidationException::withMessages([
                'technician_id' => 'Teknisi yang dipilih harus berstatus aktif dan memiliki peran Teknisi.',
            ]);
        }

        $trimmedNote = $this->normalizeOptionalNote($note);
        $now = now('Asia/Jakarta');

        /** @var array{report: Report, is_reassign: bool, previous_technician: ?User} $result */
        $result = DB::transaction(function () use ($admin, $report, $technician, $priority, $trimmedNote, $now): array {
            $lockedReport = $this->lockReport($report);
            $fromStatus = $lockedReport->status ?? ReportStatus::Menunggu;

            $allowedFrom = [
                ReportStatus::Menunggu,
                ReportStatus::Ditugaskan,
                ReportStatus::DalamPerbaikan,
                ReportStatus::Tertunda,
            ];

            if (! in_array($fromStatus, $allowedFrom, true)) {
                throw ValidationException::withMessages([
                    'status' => 'Laporan pada status ini tidak dapat ditugaskan atau dialihkan ke teknisi.',
                ]);
            }

            $isReassign = $lockedReport->assigned_technician_id !== null;

            if ($isReassign && $lockedReport->assigned_technician_id === $technician->id) {
                throw ValidationException::withMessages([
                    'technician_id' => 'Laporan ini sudah ditugaskan kepada teknisi tersebut.',
                ]);
            }

            $previousTechnician = $lockedReport->assignedTechnician;
            $previousPriority = $lockedReport->priority;
            $nextPriority = $priority ?? $previousPriority;
            $priorityChanged = $priority !== null && $priority !== $previousPriority;

            $updates = [
                'assigned_technician_id' => $technician->id,
                'status' => ReportStatus::Ditugaskan,
                'assigned_at' => $now,
                'started_at' => null,
                'invalid_flagged_at' => null,
                'invalid_flag_note' => null,
            ];

            if ($priorityChanged) {
                $updates['priority'] = $nextPriority;
                $updates['sla_due_at'] = $now->copy()->addHours($nextPriority->slaHours());
            }

            $lockedReport->forceFill($updates)->save();
            $this->syncFacilityCondition($lockedReport);

            $action = $isReassign ? ReportLogAction::Reassigned : ReportLogAction::Assigned;
            $defaultNote = $isReassign
                ? 'Penugasan dialihkan dari '.($previousTechnician->name ?? 'teknisi sebelumnya')." ke {$technician->name}."
                : "Laporan ditugaskan kepada {$technician->name}.";

            ReportLog::create([
                'report_id' => $lockedReport->id,
                'actor_id' => $admin->id,
                'action' => $action,
                'from_status' => $fromStatus,
                'to_status' => ReportStatus::Ditugaskan,
                'note' => $trimmedNote ?? $defaultNote,
                'metadata' => [
                    'technician_id' => $technician->id,
                    'technician_name' => $technician->name,
                    'previous_technician_id' => $previousTechnician?->id,
                    'previous_technician_name' => $previousTechnician?->name,
                    'priority_changed' => $priorityChanged,
                    'previous_priority' => $previousPriority->value,
                    'priority' => $nextPriority->value,
                ],
            ]);

            $lockedReport->load(['facility', 'reporter', 'assignedTechnician', 'watchers.user']);

            return [
                'report' => $lockedReport,
                'is_reassign' => $isReassign,
                'previous_technician' => $previousTechnician,
            ];
        });

        $updatedReport = $result['report'];
        $isReassign = $result['is_reassign'];
        $previousTechnician = $result['previous_technician'];
        $facilityName = $updatedReport->facility->name ?? 'Fasilitas Kampus';
        $occurredAt = $now->toIso8601String();
        $action = $isReassign ? ReportLogAction::Reassigned : ReportLogAction::Assigned;
        $broadcastMessage = $isReassign
            ? "{$updatedReport->code}: Penanganan dialihkan ke {$technician->name}."
            : "{$updatedReport->code}: {$technician->name} ditugaskan menangani {$facilityName}.";

        // Send tailored notification to newly assigned technician.
        if ($technician->id !== $admin->id) {
            $this->sendDatabaseAndSafeBroadcast(
                recipients: collect([$technician]),
                notification: new ReportActivityNotification(
                    reportId: $updatedReport->id,
                    reportCode: $updatedReport->code,
                    title: $isReassign ? 'Tugas Baru Dialihkan Kepada Anda' : 'Tugas Baru Diterima',
                    message: "{$updatedReport->code}: Anda ditugaskan menangani {$facilityName}.",
                    action: $action->value,
                    status: ReportStatus::Ditugaskan->value,
                    url: "/reports/{$updatedReport->id}",
                    occurredAt: $occurredAt,
                ),
            );
        }

        // Notify previous technician with safe redirect to their queue because detail page access ends on unassign.
        if ($isReassign && $previousTechnician instanceof User && $previousTechnician->isActive() && $previousTechnician->id !== $admin->id) {
            $this->sendDatabaseAndSafeBroadcast(
                recipients: collect([$previousTechnician]),
                notification: new ReportActivityNotification(
                    reportId: $updatedReport->id,
                    reportCode: $updatedReport->code,
                    title: 'Penugasan Laporan Dialihkan',
                    message: "{$updatedReport->code}: Penanganan dialihkan Admin ke teknisi lain.",
                    action: $action->value,
                    status: ReportStatus::Ditugaskan->value,
                    url: '/technician/tasks',
                    occurredAt: $occurredAt,
                ),
            );
        }

        // Notify reporter & watchers cleanly.
        $citizenRecipients = $this->reporterAndWatchersExcluding(
            $updatedReport,
            [
                $admin->id,
                $technician->id,
                $previousTechnician instanceof User ? $previousTechnician->id : 0,
            ],
        );

        if ($citizenRecipients->isNotEmpty()) {
            $this->sendDatabaseAndSafeBroadcast(
                recipients: $citizenRecipients,
                notification: new ReportActivityNotification(
                    reportId: $updatedReport->id,
                    reportCode: $updatedReport->code,
                    title: $isReassign ? 'Teknisi Laporan Dialihkan' : 'Teknisi Telah Ditugaskan',
                    message: $broadcastMessage,
                    action: $action->value,
                    status: ReportStatus::Ditugaskan->value,
                    url: "/reports/{$updatedReport->id}",
                    occurredAt: $occurredAt,
                ),
            );
        }

        /** @var list<int> $extraUserIds */
        $extraUserIds = array_values(array_filter(
            [$technician->id, $previousTechnician?->id],
            static fn (?int $id): bool => is_int($id) && $id > 0,
        ));

        $this->dispatchReportUpdated(
            report: $updatedReport,
            action: $action,
            message: $broadcastMessage,
            recipients: $citizenRecipients,
            occurredAt: $occurredAt,
            extraRecipientIds: $extraUserIds,
        );

        return $updatedReport;
    }

    public function updatePriority(
        User $admin,
        Report $report,
        ReportPriority $priority,
        ?string $note = null,
    ): Report {
        $this->ensureActiveAdmin($admin);
        $trimmedNote = $this->normalizeOptionalNote($note);
        $now = now('Asia/Jakarta');

        /** @var array{report: Report, previous_priority: ReportPriority} $result */
        $result = DB::transaction(function () use ($admin, $report, $priority, $trimmedNote, $now): array {
            $lockedReport = $this->lockReport($report);
            $fromStatus = $lockedReport->status ?? ReportStatus::Menunggu;

            if ($fromStatus->isTerminal()) {
                throw ValidationException::withMessages([
                    'status' => 'Prioritas tidak dapat diubah karena laporan sudah berstatus akhir.',
                ]);
            }

            $previousPriority = $lockedReport->priority;

            if ($priority === $previousPriority) {
                throw ValidationException::withMessages([
                    'priority' => 'Prioritas baru sama dengan prioritas laporan saat ini.',
                ]);
            }

            $lockedReport->forceFill([
                'priority' => $priority,
                'sla_due_at' => $now->copy()->addHours($priority->slaHours()),
            ])->save();

            ReportLog::create([
                'report_id' => $lockedReport->id,
                'actor_id' => $admin->id,
                'action' => ReportLogAction::PriorityChanged,
                'from_status' => $fromStatus,
                'to_status' => $fromStatus,
                'note' => $trimmedNote ?? "Prioritas diubah dari {$previousPriority->label()} menjadi {$priority->label()}.",
                'metadata' => [
                    'previous_priority' => $previousPriority->value,
                    'priority' => $priority->value,
                ],
            ]);

            $lockedReport->load(['facility', 'reporter', 'assignedTechnician', 'watchers.user']);

            return [
                'report' => $lockedReport,
                'previous_priority' => $previousPriority,
            ];
        });

        $updatedReport = $result['report'];
        $previousPriority = $result['previous_priority'];
        $recipients = $this->stakeholdersExcluding($updatedReport, [$admin->id], includeAdmins: false);
        $message = "{$updatedReport->code}: Prioritas diubah dari {$previousPriority->label()} menjadi {$priority->label()}.";

        $this->sendNotificationsAndBroadcast(
            report: $updatedReport,
            recipients: $recipients,
            title: 'Prioritas Laporan Diperbarui',
            message: $message,
            action: ReportLogAction::PriorityChanged,
            broadcastMessage: $message,
            occurredAt: $now->toIso8601String(),
        );

        return $updatedReport;
    }

    public function reject(User $admin, Report $report, string $reason): Report
    {
        $this->ensureActiveAdmin($admin);
        $trimmedReason = trim($reason);

        if (mb_strlen($trimmedReason) < 10) {
            throw ValidationException::withMessages([
                'reason' => 'Alasan penolakan minimal 10 karakter.',
            ]);
        }

        $now = now('Asia/Jakarta');

        /** @var Report $updatedReport */
        $updatedReport = DB::transaction(function () use ($admin, $report, $trimmedReason, $now): Report {
            $lockedReport = $this->lockReport($report);
            $fromStatus = $lockedReport->status ?? ReportStatus::Menunggu;

            $allowedFrom = [
                ReportStatus::Menunggu,
                ReportStatus::Ditugaskan,
                ReportStatus::DalamPerbaikan,
                ReportStatus::Tertunda,
            ];

            if (! in_array($fromStatus, $allowedFrom, true)) {
                throw ValidationException::withMessages([
                    'status' => 'Laporan pada status ini tidak dapat ditolak.',
                ]);
            }

            $lockedReport->forceFill([
                'status' => ReportStatus::Ditolak,
                'rejection_reason' => $trimmedReason,
                'rejected_at' => $now,
                'invalid_flagged_at' => null,
                'invalid_flag_note' => null,
            ])->save();

            $this->syncFacilityCondition($lockedReport);

            ReportLog::create([
                'report_id' => $lockedReport->id,
                'actor_id' => $admin->id,
                'action' => ReportLogAction::Rejected,
                'from_status' => $fromStatus,
                'to_status' => ReportStatus::Ditolak,
                'note' => $trimmedReason,
                'metadata' => [
                    'previous_status' => $fromStatus->value,
                ],
            ]);

            return $lockedReport->load(['facility', 'reporter', 'assignedTechnician', 'watchers.user']);
        });

        $recipients = $this->stakeholdersExcluding($updatedReport, [$admin->id], includeAdmins: false);
        $message = "{$updatedReport->code}: Laporan ditolak oleh Admin Sarpras.";

        $this->sendNotificationsAndBroadcast(
            report: $updatedReport,
            recipients: $recipients,
            title: 'Laporan Ditolak',
            message: $message,
            action: ReportLogAction::Rejected,
            broadcastMessage: $message,
            occurredAt: $now->toIso8601String(),
        );

        return $updatedReport;
    }

    public function dismissInvalidFlag(User $admin, Report $report, ?string $note = null): Report
    {
        $this->ensureActiveAdmin($admin);
        $trimmedNote = $this->normalizeOptionalNote($note);
        $now = now('Asia/Jakarta');

        /** @var Report $updatedReport */
        $updatedReport = DB::transaction(function () use ($admin, $report, $trimmedNote): Report {
            $lockedReport = $this->lockReport($report);
            $fromStatus = $lockedReport->status ?? ReportStatus::Menunggu;

            if ($fromStatus->isTerminal() || $lockedReport->invalid_flagged_at === null) {
                throw ValidationException::withMessages([
                    'invalid_flag' => 'Tidak ada temuan tidak valid yang aktif pada laporan ini.',
                ]);
            }

            $previousFlagNote = $lockedReport->invalid_flag_note;

            $lockedReport->forceFill([
                'invalid_flagged_at' => null,
                'invalid_flag_note' => null,
            ])->save();

            ReportLog::create([
                'report_id' => $lockedReport->id,
                'actor_id' => $admin->id,
                'action' => ReportLogAction::InvalidFlagDismissed,
                'from_status' => $fromStatus,
                'to_status' => $fromStatus,
                'note' => $trimmedNote ?? 'Admin menolak temuan tidak valid dan meminta teknisi melanjutkan perbaikan.',
                'metadata' => [
                    'dismissed_flag_note' => $previousFlagNote,
                ],
            ]);

            return $lockedReport->load(['facility', 'reporter', 'assignedTechnician', 'watchers.user']);
        });

        $technician = $updatedReport->assignedTechnician;
        $recipients = $technician instanceof User && $technician->isActive() && $technician->id !== $admin->id
            ? collect([$technician])
            : collect();
        $message = "{$updatedReport->code}: Admin mengabaikan temuan tidak valid; mohon lanjutkan penanganan.";

        $this->sendNotificationsAndBroadcast(
            report: $updatedReport,
            recipients: $recipients,
            title: 'Temuan Tidak Valid Diabaikan',
            message: $message,
            action: ReportLogAction::InvalidFlagDismissed,
            broadcastMessage: $message,
            occurredAt: $now->toIso8601String(),
        );

        return $updatedReport;
    }

    public function startWork(User $technician, Report $report, ?string $note = null): Report
    {
        $this->ensureAssignedActiveTechnician($technician, $report);
        $trimmedNote = $this->normalizeOptionalNote($note);
        $now = now('Asia/Jakarta');

        /** @var Report $updatedReport */
        $updatedReport = DB::transaction(function () use ($technician, $report, $trimmedNote, $now): Report {
            $lockedReport = $this->lockReport($report);

            if ($lockedReport->assigned_technician_id !== $technician->id) {
                abort(403);
            }

            $fromStatus = $lockedReport->status ?? ReportStatus::Menunggu;

            if ($fromStatus !== ReportStatus::Ditugaskan) {
                throw ValidationException::withMessages([
                    'status' => 'Perbaikan hanya dapat dimulai saat laporan berstatus Ditugaskan.',
                ]);
            }

            $lockedReport->forceFill([
                'status' => ReportStatus::DalamPerbaikan,
                'started_at' => $lockedReport->started_at ?? $now,
            ])->save();

            $this->syncFacilityCondition($lockedReport);

            ReportLog::create([
                'report_id' => $lockedReport->id,
                'actor_id' => $technician->id,
                'action' => ReportLogAction::StatusChanged,
                'from_status' => $fromStatus,
                'to_status' => ReportStatus::DalamPerbaikan,
                'note' => $trimmedNote ?? "{$technician->name} mulai mengerjakan perbaikan di lapangan.",
            ]);

            return $lockedReport->load(['facility', 'reporter', 'assignedTechnician', 'watchers.user']);
        });

        $recipients = $this->stakeholdersExcluding($updatedReport, [$technician->id], includeAdmins: true);
        $message = "{$updatedReport->code}: {$technician->name} mulai mengerjakan perbaikan.";

        $this->sendNotificationsAndBroadcast(
            report: $updatedReport,
            recipients: $recipients,
            title: 'Perbaikan Dimulai',
            message: $message,
            action: ReportLogAction::StatusChanged,
            broadcastMessage: $message,
            occurredAt: $now->toIso8601String(),
        );

        return $updatedReport;
    }

    public function pauseWork(User $technician, Report $report, string $note): Report
    {
        $this->ensureAssignedActiveTechnician($technician, $report);
        $trimmedNote = trim($note);

        if (mb_strlen($trimmedNote) < 5) {
            throw ValidationException::withMessages([
                'note' => 'Alasan penundaan perbaikan minimal 5 karakter.',
            ]);
        }

        $now = now('Asia/Jakarta');

        /** @var Report $updatedReport */
        $updatedReport = DB::transaction(function () use ($technician, $report, $trimmedNote): Report {
            $lockedReport = $this->lockReport($report);

            if ($lockedReport->assigned_technician_id !== $technician->id) {
                abort(403);
            }

            $fromStatus = $lockedReport->status ?? ReportStatus::Menunggu;

            if ($fromStatus !== ReportStatus::DalamPerbaikan) {
                throw ValidationException::withMessages([
                    'status' => 'Laporan hanya dapat ditunda saat berstatus Dalam Perbaikan.',
                ]);
            }

            $lockedReport->forceFill([
                'status' => ReportStatus::Tertunda,
            ])->save();

            $this->syncFacilityCondition($lockedReport);

            ReportLog::create([
                'report_id' => $lockedReport->id,
                'actor_id' => $technician->id,
                'action' => ReportLogAction::StatusChanged,
                'from_status' => $fromStatus,
                'to_status' => ReportStatus::Tertunda,
                'note' => $trimmedNote,
            ]);

            return $lockedReport->load(['facility', 'reporter', 'assignedTechnician', 'watchers.user']);
        });

        $recipients = $this->stakeholdersExcluding($updatedReport, [$technician->id], includeAdmins: true);
        $message = "{$updatedReport->code}: Pengerjaan ditunda sementara oleh {$technician->name}.";

        $this->sendNotificationsAndBroadcast(
            report: $updatedReport,
            recipients: $recipients,
            title: 'Perbaikan Ditunda',
            message: $message,
            action: ReportLogAction::StatusChanged,
            broadcastMessage: $message,
            occurredAt: $now->toIso8601String(),
        );

        return $updatedReport;
    }

    public function resumeWork(User $technician, Report $report, ?string $note = null): Report
    {
        $this->ensureAssignedActiveTechnician($technician, $report);
        $trimmedNote = $this->normalizeOptionalNote($note);
        $now = now('Asia/Jakarta');

        /** @var Report $updatedReport */
        $updatedReport = DB::transaction(function () use ($technician, $report, $trimmedNote): Report {
            $lockedReport = $this->lockReport($report);

            if ($lockedReport->assigned_technician_id !== $technician->id) {
                abort(403);
            }

            $fromStatus = $lockedReport->status ?? ReportStatus::Menunggu;

            if ($fromStatus !== ReportStatus::Tertunda) {
                throw ValidationException::withMessages([
                    'status' => 'Perbaikan hanya dapat dilanjutkan dari status Tertunda.',
                ]);
            }

            $lockedReport->forceFill([
                'status' => ReportStatus::DalamPerbaikan,
            ])->save();

            $this->syncFacilityCondition($lockedReport);

            ReportLog::create([
                'report_id' => $lockedReport->id,
                'actor_id' => $technician->id,
                'action' => ReportLogAction::StatusChanged,
                'from_status' => $fromStatus,
                'to_status' => ReportStatus::DalamPerbaikan,
                'note' => $trimmedNote ?? "{$technician->name} melanjutkan pengerjaan perbaikan.",
            ]);

            return $lockedReport->load(['facility', 'reporter', 'assignedTechnician', 'watchers.user']);
        });

        $recipients = $this->stakeholdersExcluding($updatedReport, [$technician->id], includeAdmins: true);
        $message = "{$updatedReport->code}: {$technician->name} melanjutkan perbaikan.";

        $this->sendNotificationsAndBroadcast(
            report: $updatedReport,
            recipients: $recipients,
            title: 'Perbaikan Dilanjutkan',
            message: $message,
            action: ReportLogAction::StatusChanged,
            broadcastMessage: $message,
            occurredAt: $now->toIso8601String(),
        );

        return $updatedReport;
    }

    /**
     * @param  array<int, mixed>  $photos
     */
    public function flagInvalid(User $technician, Report $report, string $note, array $photos = []): Report
    {
        $this->ensureAssignedActiveTechnician($technician, $report);
        $trimmedNote = trim($note);

        if (mb_strlen($trimmedNote) < 10) {
            throw ValidationException::withMessages([
                'note' => 'Catatan temuan laporan tidak valid minimal 10 karakter.',
            ]);
        }

        $uploadedPhotos = $this->normalizeUploadedFiles($photos);

        if (count($uploadedPhotos) > 3) {
            throw ValidationException::withMessages([
                'photos' => 'Maksimal 3 foto inspeksi lapangan yang dapat diunggah.',
            ]);
        }

        $now = now('Asia/Jakarta');

        /** @var list<string> $storedPaths */
        $storedPaths = [];

        try {
            /** @var Report $updatedReport */
            $updatedReport = DB::transaction(function () use (
                $technician,
                $report,
                $trimmedNote,
                $uploadedPhotos,
                $now,
                &$storedPaths,
            ): Report {
                $lockedReport = $this->lockReport($report);

                if ($lockedReport->assigned_technician_id !== $technician->id) {
                    abort(403);
                }

                $fromStatus = $lockedReport->status ?? ReportStatus::Menunggu;
                $allowedFrom = [
                    ReportStatus::Ditugaskan,
                    ReportStatus::DalamPerbaikan,
                    ReportStatus::Tertunda,
                ];

                if (! in_array($fromStatus, $allowedFrom, true)) {
                    throw ValidationException::withMessages([
                        'status' => 'Temuan tidak valid hanya dapat dikirim pada laporan aktif yang sedang ditugaskan.',
                    ]);
                }

                foreach ($uploadedPhotos as $photo) {
                    $path = $photo->store("reports/{$lockedReport->id}/inspection", 'public');

                    if (! is_string($path) || $path === '') {
                        throw new RuntimeException('Gagal menyimpan foto inspeksi lapangan.');
                    }

                    $storedPaths[] = $path;

                    ReportPhoto::create([
                        'report_id' => $lockedReport->id,
                        'uploaded_by' => $technician->id,
                        'type' => PhotoType::Inspection,
                        'path' => $path,
                        'original_name' => Str::limit($photo->getClientOriginalName(), 255, ''),
                    ]);
                }

                $lockedReport->forceFill([
                    'invalid_flagged_at' => $now,
                    'invalid_flag_note' => $trimmedNote,
                ])->save();

                ReportLog::create([
                    'report_id' => $lockedReport->id,
                    'actor_id' => $technician->id,
                    'action' => ReportLogAction::InvalidFlagged,
                    'from_status' => $fromStatus,
                    'to_status' => $fromStatus,
                    'note' => $trimmedNote,
                    'metadata' => [
                        'photos_count' => count($storedPaths),
                    ],
                ]);

                return $lockedReport->load(['facility', 'reporter', 'assignedTechnician', 'watchers.user']);
            });
        } catch (Throwable $exception) {
            if ($storedPaths !== []) {
                Storage::disk('public')->delete($storedPaths);
            }

            throw $exception;
        }

        $admins = $this->activeAdminsExcluding($technician->id);
        $message = "{$updatedReport->code}: Teknisi menandai laporan berpotensi tidak valid / duplikat.";

        $this->sendNotificationsAndBroadcast(
            report: $updatedReport,
            recipients: $admins,
            title: 'Temuan Laporan Tidak Valid',
            message: $message,
            action: ReportLogAction::InvalidFlagged,
            broadcastMessage: $message,
            occurredAt: $now->toIso8601String(),
        );

        return $updatedReport;
    }

    /**
     * @param  array<int, mixed>  $photos
     */
    public function submitCompletion(
        User $technician,
        Report $report,
        string $resolutionNote,
        array $photos,
    ): Report {
        $this->ensureAssignedActiveTechnician($technician, $report);
        $trimmedNote = trim($resolutionNote);

        if (mb_strlen($trimmedNote) < 10) {
            throw ValidationException::withMessages([
                'resolution_note' => 'Catatan penyelesaian perbaikan minimal 10 karakter.',
            ]);
        }

        $uploadedPhotos = $this->normalizeUploadedFiles($photos);

        if ($uploadedPhotos === [] || count($uploadedPhotos) > 3) {
            throw ValidationException::withMessages([
                'photos' => 'Wajib mengunggah minimal 1 dan maksimal 3 foto bukti perbaikan selesai.',
            ]);
        }

        $now = now('Asia/Jakarta');

        /** @var list<string> $storedPaths */
        $storedPaths = [];

        try {
            /** @var Report $updatedReport */
            $updatedReport = DB::transaction(function () use (
                $technician,
                $report,
                $trimmedNote,
                $uploadedPhotos,
                $now,
                &$storedPaths,
            ): Report {
                $lockedReport = $this->lockReport($report);

                if ($lockedReport->assigned_technician_id !== $technician->id) {
                    abort(403);
                }

                $fromStatus = $lockedReport->status ?? ReportStatus::Menunggu;

                if ($fromStatus !== ReportStatus::DalamPerbaikan) {
                    throw ValidationException::withMessages([
                        'status' => 'Penyelesaian hanya dapat diajukan saat laporan berstatus Dalam Perbaikan.',
                    ]);
                }

                foreach ($uploadedPhotos as $photo) {
                    $path = $photo->store("reports/{$lockedReport->id}/after", 'public');

                    if (! is_string($path) || $path === '') {
                        throw new RuntimeException('Gagal menyimpan foto bukti penyelesaian.');
                    }

                    $storedPaths[] = $path;

                    ReportPhoto::create([
                        'report_id' => $lockedReport->id,
                        'uploaded_by' => $technician->id,
                        'type' => PhotoType::After,
                        'path' => $path,
                        'original_name' => Str::limit($photo->getClientOriginalName(), 255, ''),
                    ]);
                }

                $lockedReport->forceFill([
                    'status' => ReportStatus::MenungguKonfirmasi,
                    'resolution_note' => $trimmedNote,
                    'submitted_at' => $now,
                    'invalid_flagged_at' => null,
                    'invalid_flag_note' => null,
                ])->save();

                $this->syncFacilityCondition($lockedReport);

                ReportLog::create([
                    'report_id' => $lockedReport->id,
                    'actor_id' => $technician->id,
                    'action' => ReportLogAction::CompletionSubmitted,
                    'from_status' => $fromStatus,
                    'to_status' => ReportStatus::MenungguKonfirmasi,
                    'note' => $trimmedNote,
                    'metadata' => [
                        'photos_count' => count($storedPaths),
                    ],
                ]);

                return $lockedReport->load(['facility', 'reporter', 'assignedTechnician', 'watchers.user']);
            });
        } catch (Throwable $exception) {
            if ($storedPaths !== []) {
                Storage::disk('public')->delete($storedPaths);
            }

            throw $exception;
        }

        $recipients = $this->activeAdminsExcluding($technician->id);
        $message = "{$updatedReport->code}: {$technician->name} mengajukan penyelesaian perbaikan; menunggu verifikasi Admin.";

        $this->sendNotificationsAndBroadcast(
            report: $updatedReport,
            recipients: $recipients,
            title: 'Penyelesaian Perbaikan Diajukan',
            message: $message,
            action: ReportLogAction::CompletionSubmitted,
            broadcastMessage: $message,
            occurredAt: $now->toIso8601String(),
        );

        return $updatedReport;
    }

    public function confirmCompletion(User $admin, Report $report, ?string $note = null): Report
    {
        $this->ensureActiveAdmin($admin);
        $trimmedNote = $this->normalizeOptionalNote($note);
        $now = now('Asia/Jakarta');

        /** @var Report $updatedReport */
        $updatedReport = DB::transaction(function () use ($admin, $report, $trimmedNote, $now): Report {
            $lockedReport = $this->lockReport($report);
            $fromStatus = $lockedReport->status ?? ReportStatus::Menunggu;

            if ($fromStatus !== ReportStatus::MenungguKonfirmasi) {
                throw ValidationException::withMessages([
                    'status' => 'Konfirmasi selesai hanya tersedia untuk laporan berstatus Menunggu Konfirmasi.',
                ]);
            }

            $lockedReport->forceFill([
                'status' => ReportStatus::Selesai,
                'resolved_at' => $now,
            ])->save();

            $this->syncFacilityCondition($lockedReport);

            ReportLog::create([
                'report_id' => $lockedReport->id,
                'actor_id' => $admin->id,
                'action' => ReportLogAction::Completed,
                'from_status' => $fromStatus,
                'to_status' => ReportStatus::Selesai,
                'note' => $trimmedNote ?? 'Hasil perbaikan diverifikasi dan laporan dinyatakan selesai.',
            ]);

            return $lockedReport->load(['facility', 'reporter', 'assignedTechnician', 'watchers.user']);
        });

        $recipients = $this->stakeholdersExcluding($updatedReport, [$admin->id], includeAdmins: false);
        $facilityName = $updatedReport->facility->name ?? 'Fasilitas Kampus';
        $message = "{$updatedReport->code}: Perbaikan {$facilityName} telah dikonfirmasi Selesai.";

        $this->sendNotificationsAndBroadcast(
            report: $updatedReport,
            recipients: $recipients,
            title: 'Laporan Selesai',
            message: $message,
            action: ReportLogAction::Completed,
            broadcastMessage: $message,
            occurredAt: $now->toIso8601String(),
        );

        return $updatedReport;
    }

    public function requestRevision(User $admin, Report $report, string $note): Report
    {
        $this->ensureActiveAdmin($admin);
        $trimmedNote = trim($note);

        if (mb_strlen($trimmedNote) < 10) {
            throw ValidationException::withMessages([
                'note' => 'Catatan permintaan perbaikan ulang minimal 10 karakter.',
            ]);
        }

        $now = now('Asia/Jakarta');

        /** @var Report $updatedReport */
        $updatedReport = DB::transaction(function () use ($admin, $report, $trimmedNote): Report {
            $lockedReport = $this->lockReport($report);
            $fromStatus = $lockedReport->status ?? ReportStatus::Menunggu;

            if ($fromStatus !== ReportStatus::MenungguKonfirmasi) {
                throw ValidationException::withMessages([
                    'status' => 'Permintaan perbaikan ulang hanya dapat dikirim saat status Menunggu Konfirmasi.',
                ]);
            }

            $lockedReport->forceFill([
                'status' => ReportStatus::DalamPerbaikan,
                'submitted_at' => null,
            ])->save();

            $this->syncFacilityCondition($lockedReport);

            ReportLog::create([
                'report_id' => $lockedReport->id,
                'actor_id' => $admin->id,
                'action' => ReportLogAction::RevisionRequested,
                'from_status' => $fromStatus,
                'to_status' => ReportStatus::DalamPerbaikan,
                'note' => $trimmedNote,
            ]);

            return $lockedReport->load(['facility', 'reporter', 'assignedTechnician', 'watchers.user']);
        });

        $technician = $updatedReport->assignedTechnician;
        $recipients = $technician instanceof User && $technician->isActive() && $technician->id !== $admin->id
            ? collect([$technician])
            : collect();
        $message = "{$updatedReport->code}: Admin meminta perbaikan ulang dari teknisi.";

        $this->sendNotificationsAndBroadcast(
            report: $updatedReport,
            recipients: $recipients,
            title: 'Perbaikan Ulang Diminta',
            message: $message,
            action: ReportLogAction::RevisionRequested,
            broadcastMessage: $message,
            occurredAt: $now->toIso8601String(),
        );

        return $updatedReport;
    }

    public function rate(User $pelapor, Report $report, int $rating, ?string $comment = null): Report
    {
        if (! $pelapor->isActive() || ! $pelapor->hasRole(UserRole::Pelapor) || $report->reporter_id !== $pelapor->id) {
            abort(403);
        }

        if ($rating < 1 || $rating > 5) {
            throw ValidationException::withMessages([
                'rating' => 'Nilai rating harus berada di antara 1 hingga 5 bintang.',
            ]);
        }

        $trimmedComment = $this->normalizeOptionalNote($comment);
        $now = now('Asia/Jakarta');

        /** @var Report $updatedReport */
        $updatedReport = DB::transaction(function () use ($pelapor, $report, $rating, $trimmedComment, $now): Report {
            $lockedReport = $this->lockReport($report);

            if ($lockedReport->reporter_id !== $pelapor->id) {
                abort(403);
            }

            $fromStatus = $lockedReport->status ?? ReportStatus::Menunggu;

            if ($fromStatus !== ReportStatus::Selesai) {
                throw ValidationException::withMessages([
                    'status' => 'Penilaian hanya dapat diberikan setelah laporan berstatus Selesai.',
                ]);
            }

            if ($lockedReport->rating !== null) {
                throw ValidationException::withMessages([
                    'rating' => 'Penilaian untuk laporan ini sudah pernah dikirim.',
                ]);
            }

            $lockedReport->forceFill([
                'rating' => $rating,
                'rating_comment' => $trimmedComment,
                'rated_at' => $now,
            ])->save();

            ReportLog::create([
                'report_id' => $lockedReport->id,
                'actor_id' => $pelapor->id,
                'action' => ReportLogAction::Rated,
                'from_status' => ReportStatus::Selesai,
                'to_status' => ReportStatus::Selesai,
                'note' => $trimmedComment ?? "Pelapor memberikan penilaian {$rating}/5 bintang.",
                'metadata' => [
                    'rating' => $rating,
                ],
            ]);

            return $lockedReport->load(['facility', 'reporter', 'assignedTechnician', 'watchers.user']);
        });

        $recipients = collect();

        if ($updatedReport->assignedTechnician instanceof User && $updatedReport->assignedTechnician->isActive() && $updatedReport->assignedTechnician->id !== $pelapor->id) {
            $recipients->push($updatedReport->assignedTechnician);
        }

        $recipients = $this->mergeUsers(
            $recipients,
            $this->activeAdminsExcluding($pelapor->id),
        );

        $facilityName = $updatedReport->facility->name ?? 'Fasilitas Kampus';
        $message = "{$updatedReport->code}: Pelapor memberi rating {$rating}/5 untuk perbaikan {$facilityName}.";

        $this->sendNotificationsAndBroadcast(
            report: $updatedReport,
            recipients: $recipients,
            title: 'Ulasan Baru Diterima',
            message: $message,
            action: ReportLogAction::Rated,
            broadcastMessage: $message,
            occurredAt: $now->toIso8601String(),
        );

        return $updatedReport;
    }

    private function ensureActiveAdmin(User $admin): void
    {
        if (! $admin->isActive() || ! $admin->hasRole(UserRole::Admin)) {
            abort(403);
        }
    }

    private function ensureAssignedActiveTechnician(User $technician, Report $report): void
    {
        if (
            ! $technician->isActive()
            || ! $technician->hasRole(UserRole::Teknisi)
            || $report->assigned_technician_id !== $technician->id
        ) {
            abort(403);
        }
    }

    private function lockReport(Report $report): Report
    {
        return Report::query()
            ->with(['facility', 'reporter', 'assignedTechnician', 'watchers.user'])
            ->whereKey($report->id)
            ->lockForUpdate()
            ->firstOrFail();
    }

    private function syncFacilityCondition(Report $report): void
    {
        $facility = $report->facility;

        if ($facility !== null) {
            $this->conditionService->sync($facility);
        }
    }

    private function normalizeOptionalNote(?string $note): ?string
    {
        if ($note === null) {
            return null;
        }

        $trimmed = trim($note);

        return $trimmed !== '' ? $trimmed : null;
    }

    /**
     * @param  array<int, mixed>  $files
     * @return list<UploadedFile>
     */
    private function normalizeUploadedFiles(array $files): array
    {
        return array_values(array_filter(
            $files,
            static fn (mixed $file): bool => $file instanceof UploadedFile,
        ));
    }

    /**
     * @return Collection<int, User>
     */
    private function activeAdminsExcluding(int ...$excludedIds): Collection
    {
        return User::query()
            ->where('role', UserRole::Admin->value)
            ->where('is_active', true)
            ->whereNotIn('id', $excludedIds)
            ->get();
    }

    /**
     * @return Collection<int, User>
     */
    private function watcherUsersExcluding(Report $report, int ...$excludedIds): Collection
    {
        /** @var Collection<int, User> $users */
        $users = collect();

        foreach ($report->watchers as $watcher) {
            $watcherUser = $watcher->user;

            if ($watcherUser instanceof User && $watcherUser->isActive() && ! in_array($watcherUser->id, $excludedIds, true)) {
                $users->push($watcherUser);
            }
        }

        return $users->values();
    }

    /**
     * @param  list<int>  $excludedIds
     * @return Collection<int, User>
     */
    private function reporterAndWatchersExcluding(Report $report, array $excludedIds): Collection
    {
        $users = collect();

        if ($report->reporter instanceof User && $report->reporter->isActive() && ! in_array($report->reporter->id, $excludedIds, true)) {
            $users->push($report->reporter);
        }

        foreach ($this->watcherUsersExcluding($report, ...$excludedIds) as $watcher) {
            $users->push($watcher);
        }

        return $users->unique('id')->values();
    }

    /**
     * @param  list<int>  $excludedIds
     * @return Collection<int, User>
     */
    private function stakeholdersExcluding(Report $report, array $excludedIds, bool $includeAdmins): Collection
    {
        $collections = [
            $this->reporterAndWatchersExcluding($report, $excludedIds),
        ];

        if (
            $report->assignedTechnician instanceof User
            && $report->assignedTechnician->isActive()
            && ! in_array($report->assignedTechnician->id, $excludedIds, true)
        ) {
            $collections[] = collect([$report->assignedTechnician]);
        }

        if ($includeAdmins) {
            $collections[] = $this->activeAdminsExcluding(...$excludedIds);
        }

        return $this->mergeUsers(...$collections);
    }

    /**
     * @param  Collection<int, User>  ...$collections
     * @return Collection<int, User>
     */
    private function mergeUsers(Collection ...$collections): Collection
    {
        /** @var Collection<int, User> $merged */
        $merged = collect();

        foreach ($collections as $collection) {
            foreach ($collection as $user) {
                $merged->push($user);
            }
        }

        return $merged->unique('id')->values();
    }

    /**
     * @param  Collection<int, User>  $recipients
     * @param  list<int>  $extraRecipientIds
     */
    private function sendNotificationsAndBroadcast(
        Report $report,
        Collection $recipients,
        string $title,
        string $message,
        ReportLogAction $action,
        string $broadcastMessage,
        string $occurredAt,
        array $extraRecipientIds = [],
    ): void {
        $status = $report->status ?? ReportStatus::Menunggu;

        if ($recipients->isNotEmpty()) {
            $this->sendDatabaseAndSafeBroadcast(
                recipients: $recipients,
                notification: new ReportActivityNotification(
                    reportId: $report->id,
                    reportCode: $report->code,
                    title: $title,
                    message: $message,
                    action: $action->value,
                    status: $status->value,
                    url: "/reports/{$report->id}",
                    occurredAt: $occurredAt,
                ),
            );
        }

        $this->dispatchReportUpdated(
            report: $report,
            action: $action,
            message: $broadcastMessage,
            recipients: $recipients,
            occurredAt: $occurredAt,
            extraRecipientIds: $extraRecipientIds,
        );
    }

    /**
     * Persist database notifications first so broadcaster downtime never drops notification history.
     *
     * @param  Collection<int, User>  $recipients
     */
    private function sendDatabaseAndSafeBroadcast(
        Collection $recipients,
        ReportActivityNotification $notification,
    ): void {
        Notification::sendNow($recipients, $notification, ['database']);

        if (config('broadcasting.default') === 'null') {
            return;
        }

        try {
            Notification::sendNow($recipients, $notification, ['broadcast']);
        } catch (Throwable $exception) {
            Log::warning('Broadcast notification gagal dikirim melalui Reverb.', [
                'report_id' => $notification->reportId,
                'error' => $exception->getMessage(),
            ]);
        }
    }

    /**
     * @param  Collection<int, User>  $recipients
     * @param  list<int>  $extraRecipientIds
     */
    private function dispatchReportUpdated(
        Report $report,
        ReportLogAction $action,
        string $message,
        Collection $recipients,
        string $occurredAt,
        array $extraRecipientIds = [],
    ): void {
        $status = $report->status ?? ReportStatus::Menunggu;

        /** @var list<int> $recipientUserIds */
        $recipientUserIds = array_values(array_unique(array_filter([
            ...$recipients->pluck('id')->map(static fn (mixed $id): int => (int) $id)->all(),
            ...array_map(static fn (int $id): int => $id, $extraRecipientIds),
        ], static fn (int $id): bool => $id > 0)));

        $event = new ReportUpdated(
            reportId: $report->id,
            reportCode: $report->code,
            action: $action->value,
            status: $status->value,
            statusLabel: $status->label(),
            assignedTechnicianName: $report->assignedTechnician?->name,
            isInvalidFlagged: $report->invalid_flagged_at !== null,
            message: $message,
            recipientUserIds: $recipientUserIds,
            occurredAt: $occurredAt,
        );

        try {
            event($event);
        } catch (Throwable $exception) {
            Log::warning('Siaran ReportUpdated gagal dikirim melalui Reverb.', [
                'report_id' => $report->id,
                'action' => $action->value,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}
