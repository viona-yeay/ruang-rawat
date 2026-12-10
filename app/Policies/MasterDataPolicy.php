<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\User;

class MasterDataPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }

    public function view(User $user, mixed $model = null): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }

    public function create(User $user): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }

    public function update(User $user, mixed $model = null): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }

    public function delete(User $user, mixed $model = null): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }

    public function manage(User $user): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }
}
