<?php

namespace App\Http\Controllers\Admin\Concerns;

use App\Enums\TechnicianSpecialty;
use App\Enums\UserRole;
use App\Models\User;
use App\Services\UserManagementGuard;
use Illuminate\Database\Eloquent\Builder;

trait FormatsManagedUsers
{
    /**
     * @param  Builder<User>  $query
     */
    protected function applyUserSearchFilter(Builder $query, string $search): void
    {
        if ($search === '') {
            return;
        }

        $like = $this->escapeLikePattern($search);

        $query->where(function (Builder $builder) use ($like): void {
            $builder
                ->where('name', 'like', $like)
                ->orWhere('email', 'like', $like)
                ->orWhere('identity_number', 'like', $like)
                ->orWhere('phone', 'like', $like);
        });
    }

    /**
     * @param  Builder<User>  $query
     */
    protected function applyActiveTaskCount(Builder $query): void
    {
        $activeStatuses = UserManagementGuard::activeTaskStatusValues();

        $query->withCount([
            'assignedReports as active_tasks_count' => static function ($reportQuery) use ($activeStatuses): void {
                $reportQuery->whereIn('status', $activeStatuses);
            },
        ]);
    }

    /**
     * @return list<array{value: string, label: string, dashboard_group: string}>
     */
    protected function specialtyOptions(): array
    {
        return array_map(
            static fn (TechnicianSpecialty $specialty): array => [
                'value' => $specialty->value,
                'label' => $specialty->label(),
                'dashboard_group' => $specialty->dashboardGroup(),
            ],
            TechnicianSpecialty::cases(),
        );
    }

    /**
     * @return array<string, mixed>
     */
    protected function formatManagedUser(User $user): array
    {
        $role = $user->role ?? UserRole::Pelapor;
        $specialty = $role === UserRole::Teknisi ? $user->specialty : null;

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $role->value,
            'role_label' => $role->label(),
            'identity_number' => $user->identity_number,
            'phone' => $user->phone,
            'specialty' => $specialty?->value,
            'specialty_label' => $specialty?->label(),
            'dashboard_group' => $specialty?->dashboardGroup(),
            'avatar_url' => $user->avatarUrl(),
            'is_active' => $user->is_active,
            'active_tasks_count' => (int) ($user->getAttribute('active_tasks_count') ?? 0),
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    protected function buildUserUpdateAttributes(
        User $user,
        array $validated,
        UserRole $nextRole,
        ?TechnicianSpecialty $nextSpecialty,
        bool $nextIsActive,
    ): array {
        $attributes = [
            'name' => array_key_exists('name', $validated) ? (string) $validated['name'] : $user->name,
            'email' => array_key_exists('email', $validated) ? (string) $validated['email'] : $user->email,
            'identity_number' => array_key_exists('identity_number', $validated)
                ? (is_string($validated['identity_number']) ? $validated['identity_number'] : null)
                : $user->identity_number,
            'phone' => array_key_exists('phone', $validated)
                ? (is_string($validated['phone']) ? $validated['phone'] : null)
                : $user->phone,
            'role' => $nextRole,
            'specialty' => $nextRole === UserRole::Teknisi ? $nextSpecialty : null,
            'is_active' => $nextIsActive,
        ];

        if (isset($validated['password']) && is_string($validated['password']) && $validated['password'] !== '') {
            $attributes['password'] = $validated['password'];
        }

        return $attributes;
    }
}
