<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\AppliesMasterDataFilters;
use App\Http\Controllers\Admin\Concerns\DeletesMasterDataSafely;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreDamageCategoryRequest;
use App\Http\Requests\Admin\UpdateDamageCategoryRequest;
use App\Models\DamageCategory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class DamageCategoryController extends Controller
{
    use AppliesMasterDataFilters, DeletesMasterDataSafely;

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', DamageCategory::class);

        $search = $this->normalizeSearchQuery($request);
        $status = $this->normalizeStatusFilter($request);

        $query = DamageCategory::query()
            ->withCount(['facilities', 'reports']);

        if ($search !== '') {
            $like = $this->escapeLikePattern($search);
            $query->where(function (Builder $builder) use ($like): void {
                $builder
                    ->where('name', 'like', $like)
                    ->orWhere('slug', 'like', $like)
                    ->orWhere('icon', 'like', $like);
            });
        }

        $this->applyStatusFilter($query, $status);

        $categories = $query
            ->orderBy('name')
            ->get()
            ->map(fn (DamageCategory $category): array => [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
                'icon' => $category->icon,
                'is_active' => $category->is_active,
                'facilities_count' => (int) ($category->getAttribute('facilities_count') ?? 0),
                'reports_count' => (int) ($category->getAttribute('reports_count') ?? 0),
            ])
            ->values();

        return Inertia::render('admin/categories', [
            'categories' => $categories,
            'filters' => [
                'q' => $search,
                'status' => $status,
            ],
            'summary' => [
                'total' => DamageCategory::query()->count(),
                'active' => DamageCategory::query()->where('is_active', true)->count(),
                'inactive' => DamageCategory::query()->where('is_active', false)->count(),
            ],
        ]);
    }

    public function store(StoreDamageCategoryRequest $request): RedirectResponse
    {
        Gate::authorize('create', DamageCategory::class);

        $validated = $request->validated();

        DamageCategory::create([
            'name' => (string) $validated['name'],
            'slug' => (string) $validated['slug'],
            'icon' => (string) $validated['icon'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Kategori kerusakan berhasil ditambahkan.');
    }

    public function update(UpdateDamageCategoryRequest $request, DamageCategory $category): RedirectResponse
    {
        Gate::authorize('update', $category);

        $validated = $request->validated();

        $category->update([
            'name' => (string) $validated['name'],
            'slug' => (string) ($validated['slug'] ?? $category->slug),
            'icon' => (string) $validated['icon'],
            'is_active' => (bool) ($validated['is_active'] ?? $category->is_active),
        ]);

        return back()->with('success', 'Kategori kerusakan berhasil diperbarui.');
    }

    public function destroy(DamageCategory $category): RedirectResponse
    {
        Gate::authorize('delete', $category);

        return $this->deleteRecordSafely(
            $category,
            static fn (DamageCategory $lockedCategory): bool => $lockedCategory->facilities()->exists() || $lockedCategory->reports()->exists(),
            'Kategori tidak dapat dihapus karena masih digunakan oleh fasilitas atau laporan.',
            'Kategori kerusakan berhasil dihapus.',
        );
    }
}
