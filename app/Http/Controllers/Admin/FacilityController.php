<?php

namespace App\Http\Controllers\Admin;

use App\Enums\FacilityCondition;
use App\Http\Controllers\Admin\Concerns\AppliesMasterDataFilters;
use App\Http\Controllers\Admin\Concerns\DeletesMasterDataSafely;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreFacilityRequest;
use App\Http\Requests\Admin\UpdateFacilityRequest;
use App\Models\Building;
use App\Models\DamageCategory;
use App\Models\Facility;
use App\Models\Room;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class FacilityController extends Controller
{
    use AppliesMasterDataFilters, DeletesMasterDataSafely;

    public function index(Request $request): Response
    {
        Gate::authorize('manage', Facility::class);

        $filters = $this->extractFilters($request);

        $query = Facility::query()
            ->with([
                'room:id,building_id,name,floor,is_active',
                'room.building:id,code,name,is_active',
                'defaultCategory:id,name,icon,is_active',
            ])
            ->withCount('reports');

        $this->applyFacilityFilters(
            $query,
            $filters['search'],
            $filters['building_id'],
            $filters['condition_enum'],
            $filters['status'],
        );

        $facilities = $query
            ->orderBy('asset_code')
            ->orderBy('name')
            ->get()
            ->map(fn (Facility $facility): array => $this->formatFacility($facility))
            ->values();

        $buildings = $this->getBuildingOptions();

        $rooms = Room::query()
            ->with('building:id,code,name')
            ->orderBy('building_id')
            ->orderBy('floor')
            ->orderBy('name')
            ->get(['id', 'building_id', 'name', 'floor', 'is_active'])
            ->map(function (Room $room): array {
                $building = $room->building;

                return [
                    'id' => $room->id,
                    'building_id' => $room->building_id,
                    'building_code' => $building !== null ? $building->code : '-',
                    'building_name' => $building !== null ? $building->name : '-',
                    'name' => $room->name,
                    'floor' => $room->floor,
                    'is_active' => $room->is_active,
                ];
            })
            ->values();

        $categories = DamageCategory::query()
            ->orderBy('name')
            ->get(['id', 'name', 'icon', 'is_active'])
            ->map(fn (DamageCategory $category): array => [
                'id' => $category->id,
                'name' => $category->name,
                'icon' => $category->icon,
                'is_active' => $category->is_active,
            ])
            ->values();

        return Inertia::render('admin/facilities', [
            'facilities' => $facilities,
            'buildings' => $buildings,
            'rooms' => $rooms,
            'categories' => $categories,
            'filters' => [
                'q' => $filters['search'],
                'building_id' => $filters['building_id'] !== null ? (string) $filters['building_id'] : '',
                'condition' => $filters['condition'],
                'status' => $filters['status'],
            ],
            'summary' => [
                'total' => Facility::query()->count(),
                'active' => Facility::query()->where('is_active', true)->count(),
                'inactive' => Facility::query()->where('is_active', false)->count(),
            ],
            'conditionSummary' => [
                'normal' => Facility::query()->where('condition_status', FacilityCondition::Normal->value)->count(),
                'rusak' => Facility::query()->where('condition_status', FacilityCondition::Rusak->value)->count(),
                'dalam_perbaikan' => Facility::query()->where('condition_status', FacilityCondition::DalamPerbaikan->value)->count(),
            ],
        ]);
    }

    public function store(StoreFacilityRequest $request): RedirectResponse
    {
        Gate::authorize('create', Facility::class);

        $validated = $request->validated();

        Facility::create([
            'asset_code' => (string) $validated['asset_code'],
            'name' => (string) $validated['name'],
            'room_id' => (int) $validated['room_id'],
            'default_category_id' => isset($validated['default_category_id'])
                ? (int) $validated['default_category_id']
                : null,
            'condition_status' => FacilityCondition::Normal,
            'notes' => isset($validated['notes']) && is_string($validated['notes'])
                ? $validated['notes']
                : null,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Fasilitas berhasil ditambahkan.');
    }

    public function update(UpdateFacilityRequest $request, Facility $facility): RedirectResponse
    {
        Gate::authorize('update', $facility);

        $validated = $request->validated();

        $facility->update([
            'asset_code' => (string) $validated['asset_code'],
            'name' => (string) $validated['name'],
            'room_id' => (int) $validated['room_id'],
            'default_category_id' => array_key_exists('default_category_id', $validated) && $validated['default_category_id'] !== null
                ? (int) $validated['default_category_id']
                : null,
            'notes' => array_key_exists('notes', $validated) && is_string($validated['notes'])
                ? $validated['notes']
                : null,
            'is_active' => (bool) ($validated['is_active'] ?? $facility->is_active),
        ]);

        return back()->with('success', 'Data fasilitas berhasil diperbarui.');
    }

    public function destroy(Facility $facility): RedirectResponse
    {
        Gate::authorize('delete', $facility);

        return $this->deleteRecordSafely(
            $facility,
            static fn (Facility $lockedFacility): bool => $lockedFacility->reports()->exists(),
            'Fasilitas tidak dapat dihapus karena sudah memiliki riwayat laporan.',
            'Fasilitas berhasil dihapus.',
        );
    }

    public function qrPrint(Request $request): Response
    {
        Gate::authorize('manage', Facility::class);

        $filters = $this->extractFilters($request);
        $selectedIds = $this->parseSelectedIds($request->input('ids'));

        $rawOnlyActive = $request->input('only_active');
        $parsedOnlyActive = ($rawOnlyActive !== null && $rawOnlyActive !== '')
            ? filter_var($rawOnlyActive, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE)
            : null;

        $status = $filters['status'];

        if ($parsedOnlyActive === true) {
            $onlyActive = true;
            $status = 'all';
        } elseif ($parsedOnlyActive === false) {
            $onlyActive = false;

            if ($status === 'active') {
                $status = 'all';
            }
        } elseif ($status === 'active') {
            $onlyActive = true;
            $status = 'all';
        } else {
            $onlyActive = false;
        }

        $query = Facility::query()
            ->with([
                'room:id,building_id,name,floor,is_active',
                'room.building:id,code,name,is_active',
                'defaultCategory:id,name,icon,is_active',
            ]);

        if ($selectedIds !== []) {
            $query->whereIn('id', $selectedIds);
        }

        $this->applyFacilityFilters(
            $query,
            $filters['search'],
            $filters['building_id'],
            $filters['condition_enum'],
            $status,
        );

        if ($onlyActive) {
            $query->where('is_active', true);
        }

        $facilities = $query
            ->orderBy('asset_code')
            ->orderBy('name')
            ->get()
            ->map(fn (Facility $facility): array => $this->formatFacility($facility))
            ->values();

        return Inertia::render('admin/facilities/qr-print', [
            'facilities' => $facilities,
            'buildings' => $this->getBuildingOptions(),
            'filters' => [
                'ids' => $selectedIds,
                'q' => $filters['search'],
                'building_id' => $filters['building_id'] !== null ? (string) $filters['building_id'] : '',
                'condition' => $filters['condition'],
                'status' => $status,
                'only_active' => $onlyActive,
            ],
        ]);
    }

    /**
     * @return array{
     *     search: string,
     *     building_id: int|null,
     *     condition: string,
     *     condition_enum: FacilityCondition|null,
     *     status: string
     * }
     */
    private function extractFilters(Request $request): array
    {
        $search = $this->normalizeSearchQuery($request);
        $status = $this->normalizeStatusFilter($request);

        $rawBuildingId = $request->input('building_id');
        $buildingId = is_numeric($rawBuildingId) && (int) $rawBuildingId > 0
            ? (int) $rawBuildingId
            : null;

        $rawCondition = $request->string('condition')->toString();
        $conditionEnum = FacilityCondition::tryFrom($rawCondition);
        $condition = $conditionEnum !== null ? $conditionEnum->value : 'all';

        return [
            'search' => $search,
            'building_id' => $buildingId,
            'condition' => $condition,
            'condition_enum' => $conditionEnum,
            'status' => $status,
        ];
    }

    /**
     * @param  Builder<Facility>  $query
     */
    private function applyFacilityFilters(
        Builder $query,
        string $search,
        ?int $buildingId,
        ?FacilityCondition $condition,
        string $status,
    ): void {
        if ($search !== '') {
            $like = $this->escapeLikePattern($search);
            $query->where(function (Builder $builder) use ($like): void {
                $builder
                    ->where('asset_code', 'like', $like)
                    ->orWhere('name', 'like', $like)
                    ->orWhere('notes', 'like', $like)
                    ->orWhereHas('room', function (Builder $roomQuery) use ($like): void {
                        $roomQuery
                            ->where('name', 'like', $like)
                            ->orWhere('floor', 'like', $like)
                            ->orWhereHas('building', function (Builder $buildingQuery) use ($like): void {
                                $buildingQuery
                                    ->where('code', 'like', $like)
                                    ->orWhere('name', 'like', $like);
                            });
                    })
                    ->orWhereHas('defaultCategory', function (Builder $categoryQuery) use ($like): void {
                        $categoryQuery->where('name', 'like', $like);
                    });
            });
        }

        if ($buildingId !== null) {
            $query->whereHas('room', function (Builder $roomQuery) use ($buildingId): void {
                $roomQuery->where('building_id', $buildingId);
            });
        }

        if ($condition !== null) {
            $query->where('condition_status', $condition->value);
        }

        $this->applyStatusFilter($query, $status);
    }

    /**
     * @return list<int>
     */
    private function parseSelectedIds(mixed $rawIds): array
    {
        $idValues = match (true) {
            is_array($rawIds) => $rawIds,
            is_string($rawIds) && trim($rawIds) !== '' => explode(',', $rawIds),
            is_int($rawIds) => [$rawIds],
            default => [],
        };

        $parsed = [];

        foreach ($idValues as $value) {
            $trimmed = trim((string) $value);

            if (is_numeric($trimmed) && (int) $trimmed > 0) {
                $parsed[] = (int) $trimmed;
            }
        }

        return array_values(array_unique($parsed));
    }

    /**
     * @return Collection<int, array{id: int, code: string, name: string, floors_count: int|null, is_active: bool}>
     */
    private function getBuildingOptions(): Collection
    {
        return Building::query()
            ->orderBy('code')
            ->orderBy('name')
            ->get(['id', 'code', 'name', 'floors_count', 'is_active'])
            ->map(fn (Building $building): array => [
                'id' => $building->id,
                'code' => $building->code,
                'name' => $building->name,
                'floors_count' => $building->floors_count,
                'is_active' => $building->is_active,
            ])
            ->values();
    }

    /**
     * @return array<string, mixed>
     */
    private function formatFacility(Facility $facility): array
    {
        $room = $facility->room;
        $building = $room?->building;
        $category = $facility->defaultCategory;
        $condition = $facility->condition_status ?? FacilityCondition::Normal;

        return [
            'id' => $facility->id,
            'asset_code' => $facility->asset_code,
            'name' => $facility->name,
            'room_id' => $facility->room_id,
            'room_name' => $room !== null ? $room->name : '-',
            'room_floor' => $room !== null ? $room->floor : '-',
            'room_is_active' => $room !== null ? $room->is_active : false,
            'building_id' => $building?->id,
            'building_code' => $building !== null ? $building->code : '-',
            'building_name' => $building !== null ? $building->name : '-',
            'building_is_active' => $building !== null ? $building->is_active : false,
            'default_category_id' => $facility->default_category_id,
            'default_category_name' => $category?->name,
            'default_category_icon' => $category?->icon,
            'qr_token' => $facility->qr_token,
            'qr_url' => url("/qr/{$facility->qr_token}"),
            'condition_status' => $condition->value,
            'condition_label' => $condition->label(),
            'notes' => $facility->notes,
            'is_active' => $facility->is_active,
            'reports_count' => (int) ($facility->getAttribute('reports_count') ?? 0),
        ];
    }
}
