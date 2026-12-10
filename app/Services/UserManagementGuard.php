<?php

namespace App\Services;

use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Models\Report;
use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class UserManagementGuard
{
    /**
     * Non-terminal report statuses that count as active technician workload.
     *
     * @return list<string>
     */
    public static function activeTaskStatusValues(): array
    {
        return array_map(
            static fn (ReportStatus $status): string => $status->value,
            [
                ReportStatus::Menunggu,
                ReportStatus::Ditugaskan,
                ReportStatus::DalamPerbaikan,
                ReportStatus::Tertunda,
                ReportStatus::MenungguKonfirmasi,
            ],
        );
    }

    public function activeAssignedTaskCount(User $user): int
    {
        return Report::query()
            ->where('assigned_technician_id', $user->id)
            ->whereIn('status', self::activeTaskStatusValues())
            ->count();
    }

    public function ensureCanMutateRoleOrStatus(
        User $actor,
        User $target,
        UserRole $nextRole,
        bool $nextIsActive,
    ): void {
        if (! $nextIsActive) {
            Gate::forUser($actor)->authorize('deactivate', $target);
        }

        if ($nextRole !== $target->role) {
            Gate::forUser($actor)->authorize('updateRole', $target);
        }

        if ($target->role !== UserRole::Teknisi) {
            return;
        }

        if ($nextIsActive && $nextRole === UserRole::Teknisi) {
            return;
        }

        $activeCount = $this->activeAssignedTaskCount($target);

        if ($activeCount <= 0) {
            return;
        }

        $reassignmentUrl = "/reports?technician_id={$target->id}";
        $messages = [];

        if (! $nextIsActive) {
            $messages['is_active'] = "Teknisi masih memegang {$activeCount} tugas aktif dan tidak dapat dinonaktifkan. Alihkan tugas terlebih dahulu di {$reassignmentUrl}";
        }

        if ($nextRole !== UserRole::Teknisi) {
            $messages['role'] = "Teknisi masih memegang {$activeCount} tugas aktif sehingga perannya tidak dapat diubah. Alihkan tugas terlebih dahulu di {$reassignmentUrl}";
        }

        throw ValidationException::withMessages($messages);
    }
}
