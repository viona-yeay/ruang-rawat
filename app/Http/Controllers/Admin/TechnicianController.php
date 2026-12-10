<?php

namespace App\Http\Controllers\Admin;

use App\Enums\TechnicianSpecialty;
use App\Enums\UserRole;
use App\Http\Controllers\Admin\Concerns\AppliesMasterDataFilters;
use App\Http\Controllers\Admin\Concerns\FormatsManagedUsers;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTechnicianRequest;
use App\Http\Requests\Admin\UpdateTechnicianRequest;
use App\Models\User;
use App\Services\UserManagementGuard;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class TechnicianController extends Controller
{
    use AppliesMasterDataFilters, FormatsManagedUsers;

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', User::class);

        $search = $this->normalizeSearchQuery($request);
        $status = $this->normalizeStatusFilter($request);
        $specialtyEnum = TechnicianSpecialty::tryFrom($request->string('specialty')->toString());
        $specialty = $specialtyEnum !== null ? $specialtyEnum->value : 'all';

        $query = User::query()
            ->where('role', UserRole::Teknisi->value);

        $this->applyActiveTaskCount($query);
        $this->applyUserSearchFilter($query, $search);

        if ($specialtyEnum !== null) {
            $query->where('specialty', $specialtyEnum->value);
        }

        $this->applyStatusFilter($query, $status);

        $technicians = $query
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->orderBy('id')
            ->get()
            ->map(fn (User $technician): array => $this->formatManagedUser($technician))
            ->values();

        $allTechnicians = User::query()
            ->where('role', UserRole::Teknisi->value)
            ->get(['id', 'specialty', 'is_active']);

        $groupLabels = array_values(array_unique(array_map(
            static fn (TechnicianSpecialty $case): string => $case->dashboardGroup(),
            TechnicianSpecialty::cases(),
        )));

        $groups = array_map(
            static function (string $groupLabel) use ($allTechnicians): array {
                $matching = $allTechnicians->filter(
                    static fn (User $tech): bool => ($tech->specialty ?? TechnicianSpecialty::Umum)->dashboardGroup() === $groupLabel,
                );

                return [
                    'label' => $groupLabel,
                    'total' => $matching->count(),
                    'active' => $matching->where('is_active', true)->count(),
                ];
            },
            $groupLabels,
        );

        return Inertia::render('admin/technicians', [
            'technicians' => $technicians,
            'specialties' => $this->specialtyOptions(),
            'groups' => $groups,
            'filters' => [
                'q' => $search,
                'specialty' => $specialty,
                'status' => $status,
            ],
            'summary' => [
                'total' => $allTechnicians->count(),
                'active' => $allTechnicians->where('is_active', true)->count(),
                'inactive' => $allTechnicians->where('is_active', false)->count(),
            ],
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]);
    }

    public function store(StoreTechnicianRequest $request): RedirectResponse
    {
        Gate::authorize('create', User::class);

        $validated = $request->validated();

        User::create([
            'name' => (string) $validated['name'],
            'email' => (string) $validated['email'],
            'identity_number' => isset($validated['identity_number']) && is_string($validated['identity_number'])
                ? $validated['identity_number']
                : null,
            'phone' => isset($validated['phone']) && is_string($validated['phone'])
                ? $validated['phone']
                : null,
            'role' => UserRole::Teknisi,
            'specialty' => TechnicianSpecialty::from((string) $validated['specialty']),
            'password' => (string) $validated['password'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Akun teknisi berhasil ditambahkan.');
    }

    public function update(UpdateTechnicianRequest $request, User $user, UserManagementGuard $guard): RedirectResponse
    {
        abort_unless($user->role === UserRole::Teknisi, 404);
        Gate::authorize('update', $user);

        $actor = $request->user();
        abort_unless($actor instanceof User, 403);

        $validated = $request->validated();
        $nextIsActive = array_key_exists('is_active', $validated)
            ? (bool) $validated['is_active']
            : $user->is_active;

        $guard->ensureCanMutateRoleOrStatus($actor, $user, UserRole::Teknisi, $nextIsActive);

        $nextSpecialty = array_key_exists('specialty', $validated) && is_string($validated['specialty'])
            ? TechnicianSpecialty::from($validated['specialty'])
            : ($user->specialty ?? TechnicianSpecialty::Umum);

        $user->update(
            $this->buildUserUpdateAttributes(
                $user,
                $validated,
                UserRole::Teknisi,
                $nextSpecialty,
                $nextIsActive,
            ),
        );

        return back()->with('success', 'Data teknisi berhasil diperbarui.');
    }
}
