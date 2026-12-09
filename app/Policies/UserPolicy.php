<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\User;

class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }

    public function view(User $user, User $target): bool
    {
        return $user->isActive() && ($user->hasRole(UserRole::Admin) || $user->id === $target->id);
    }

    public function create(User $user): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }

    public function update(User $user, User $target): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }

    public function deactivate(User $user, User $target): bool
    {
        return $user->isActive()
            && $user->hasRole(UserRole::Admin)
            && $target->id !== $user->id;
    }

    public function updateRole(User $user, User $target): bool
    {
        return $user->isActive()
            && $user->hasRole(UserRole::Admin)
            && $target->id !== $user->id;
    }
}
