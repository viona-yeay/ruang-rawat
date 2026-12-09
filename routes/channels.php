<?php

use App\Enums\UserRole;
use App\Models\Report;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function (User $user, int|string $id): bool {
    return $user->isActive() && (string) $user->id === (string) $id;
});

Broadcast::channel('admin.reports', function (User $user): bool {
    return $user->isActive() && $user->hasRole(UserRole::Admin);
});

Broadcast::channel('report.{reportId}', function (User $user, int|string $reportId): bool {
    $report = Report::find($reportId);

    return $report !== null && $user->isActive() && $user->can('view', $report);
});
