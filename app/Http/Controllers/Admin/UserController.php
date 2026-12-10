<?php

namespace App\Http\Controllers\Admin;

use App\Enums\TechnicianSpecialty;
use App\Enums\UserRole;
use App\Http\Controllers\Admin\Concerns\AppliesMasterDataFilters;
use App\Http\Controllers\Admin\Concerns\FormatsManagedUsers;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\User;
use App\Services\UserManagementGuard;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    use AppliesMasterDataFilters, FormatsManagedUsers;

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', User::class);

        $search = $this->normalizeSearchQuery($request);
        $status = $this->normalizeStatusFilter($request);
        $roleEnum = UserRole::tryFrom($request->string('role')->toString());
        $role = $roleEnum !== null ? $roleEnum->value : 'all';

        $query = User::query();

        $this->applyActiveTaskCount($query);
        $this->applyUserSearchFilter($query, $search);

        if ($roleEnum !== null) {
            $query->where('role', $roleEnum->value);
        }

        $this->applyStatusFilter($query, $status);

        $users = $query
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->orderBy('id')
            ->get()
            ->map(fn (User $user): array => $this->formatManagedUser($user))
            ->values();

        $roleOptions = array_map(
            static fn (UserRole $case): array => [
                'value' => $case->value,
                'label' => $case->label(),
            ],
            UserRole::cases(),
        );

        return Inertia::render('admin/users', [
            'users' => $users,
            'roles' => $roleOptions,
            'specialties' => $this->specialtyOptions(),
            'filters' => [
                'q' => $search,
                'role' => $role,
                'status' => $status,
            ],
            'summary' => [
                'total' => User::query()->count(),
                'active' => User::query()->where('is_active', true)->count(),
                'inactive' => User::query()->where('is_active', false)->count(),
            ],
            'roleSummary' => [
                'pelapor' => User::query()->where('role', UserRole::Pelapor->value)->count(),
                'admin' => User::query()->where('role', UserRole::Admin->value)->count(),
                'teknisi' => User::query()->where('role', UserRole::Teknisi->value)->count(),
            ],
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]);
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        Gate::authorize('create', User::class);

        $validated = $request->validated();
        $role = UserRole::from((string) $validated['role']);
        $specialty = $role === UserRole::Teknisi && isset($validated['specialty']) && is_string($validated['specialty'])
            ? TechnicianSpecialty::from($validated['specialty'])
            : null;

        User::create([
            'name' => (string) $validated['name'],
            'email' => (string) $validated['email'],
            'identity_number' => isset($validated['identity_number']) && is_string($validated['identity_number'])
                ? $validated['identity_number']
                : null,
            'phone' => isset($validated['phone']) && is_string($validated['phone'])
                ? $validated['phone']
                : null,
            'role' => $role,
            'specialty' => $specialty,
            'password' => (string) $validated['password'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Akun pengguna berhasil ditambahkan.');
    }

    public function update(UpdateUserRequest $request, User $user, UserManagementGuard $guard): RedirectResponse
    {
        Gate::authorize('update', $user);

        $actor = $request->user();
        abort_unless($actor instanceof User, 403);

        $validated = $request->validated();
        $nextRole = array_key_exists('role', $validated)
            ? UserRole::from((string) $validated['role'])
            : ($user->role ?? UserRole::Pelapor);
        $nextIsActive = array_key_exists('is_active', $validated)
            ? (bool) $validated['is_active']
            : $user->is_active;

        $guard->ensureCanMutateRoleOrStatus($actor, $user, $nextRole, $nextIsActive);

        $nextSpecialty = $nextRole === UserRole::Teknisi
            ? (array_key_exists('specialty', $validated) && is_string($validated['specialty'])
                ? TechnicianSpecialty::from($validated['specialty'])
                : $user->specialty)
            : null;

        $user->update(
            $this->buildUserUpdateAttributes(
                $user,
                $validated,
                $nextRole,
                $nextSpecialty,
                $nextIsActive,
            ),
        );

        return back()->with('success', 'Data pengguna berhasil diperbarui.');
    }
}
