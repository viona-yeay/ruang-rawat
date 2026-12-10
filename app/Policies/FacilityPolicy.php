<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Facility;
use App\Models\User;

class FacilityPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isActive();
    }

    public function view(User $user, Facility $facility): bool
    {
        return $user->isActive();
    }

    public function create(User $user): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }

    public function update(User $user, Facility $facility): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }

    public function delete(User $user, Facility $facility): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }

    public function manage(User $user): bool
    {
        return $user->isActive() && $user->hasRole(UserRole::Admin);
    }
}
