<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\AppliesMasterDataFilters;
use App\Http\Controllers\Admin\Concerns\DeletesMasterDataSafely;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreBuildingRequest;
use App\Http\Requests\Admin\UpdateBuildingRequest;
use App\Models\Building;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BuildingController extends Controller
{
    use AppliesMasterDataFilters, DeletesMasterDataSafely;

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Building::class);

        $search = $this->normalizeSearchQuery($request);
        $status = $this->normalizeStatusFilter($request);

        $query = Building::query()
            ->withCount(['rooms', 'facilities']);

        if ($search !== '') {
            $like = $this->escapeLikePattern($search);
            $query->where(function (Builder $builder) use ($like): void {
                $builder
                    ->where('code', 'like', $like)
                    ->orWhere('name', 'like', $like)
                    ->orWhere('description', 'like', $like);
            });
        }

        $this->applyStatusFilter($query, $status);

        $buildings = $query
            ->orderBy('code')
            ->orderBy('name')
            ->get()
            ->map(fn (Building $building): array => [
                'id' => $building->id,
                'code' => $building->code,
                'name' => $building->name,
                'floors_count' => $building->floors_count,
                'description' => $building->description,
                'is_active' => $building->is_active,
                'rooms_count' => (int) ($building->getAttribute('rooms_count') ?? 0),
                'facilities_count' => (int) ($building->getAttribute('facilities_count') ?? 0),
            ])
            ->values();

        return Inertia::render('admin/buildings', [
            'buildings' => $buildings,
            'filters' => [
                'q' => $search,
                'status' => $status,
            ],
            'summary' => [
                'total' => Building::query()->count(),
                'active' => Building::query()->where('is_active', true)->count(),
                'inactive' => Building::query()->where('is_active', false)->count(),
            ],
        ]);
    }

    public function store(StoreBuildingRequest $request): RedirectResponse
    {
        Gate::authorize('create', Building::class);

        $validated = $request->validated();

        Building::create([
            'code' => (string) $validated['code'],
            'name' => (string) $validated['name'],
            'floors_count' => isset($validated['floors_count']) ? (int) $validated['floors_count'] : null,
            'description' => isset($validated['description']) ? (string) $validated['description'] : null,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Gedung berhasil ditambahkan.');
    }

    public function update(UpdateBuildingRequest $request, Building $building): RedirectResponse
    {
        Gate::authorize('update', $building);

        $validated = $request->validated();

        $building->update([
            'code' => (string) $validated['code'],
            'name' => (string) $validated['name'],
            'floors_count' => array_key_exists('floors_count', $validated) && $validated['floors_count'] !== null
                ? (int) $validated['floors_count']
                : null,
            'description' => array_key_exists('description', $validated) && is_string($validated['description'])
                ? $validated['description']
                : null,
            'is_active' => (bool) ($validated['is_active'] ?? $building->is_active),
        ]);

        return back()->with('success', 'Data gedung berhasil diperbarui.');
    }

    public function destroy(Building $building): RedirectResponse
    {
        Gate::authorize('delete', $building);

        return $this->deleteRecordSafely(
            $building,
            static fn (Building $lockedBuilding): bool => $lockedBuilding->rooms()->exists(),
            'Gedung tidak dapat dihapus karena masih memiliki ruangan terdaftar.',
            'Gedung berhasil dihapus.',
        );
    }
}
