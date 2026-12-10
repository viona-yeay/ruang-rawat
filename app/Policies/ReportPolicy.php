<?php

namespace App\Policies;

use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Models\Report;
use App\Models\User;

class ReportPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isActive();
    }

    public function view(User $user, Report $report): bool
    {
        if (! $user->isActive()) {
            return false;
        }

        if ($user->hasRole(UserRole::Admin)) {
            return true;
        }

        if ($report->reporter_id === $user->id || $report->assigned_technician_id === $user->id) {
            return true;
        }

        return $report->watchers()->where('user_id', $user->id)->exists();
    }

    public function create(User $user): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Pelapor, UserRole::Admin);
    }

    public function cancel(User $user, Report $report): bool
    {
        return $user->isActive()
            && $user->hasRole(UserRole::Pelapor)
            && $report->reporter_id === $user->id
            && $report->status === ReportStatus::Menunggu;
    }
}
