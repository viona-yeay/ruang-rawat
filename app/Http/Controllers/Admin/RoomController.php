<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\AppliesMasterDataFilters;
use App\Http\Controllers\Admin\Concerns\DeletesMasterDataSafely;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreRoomRequest;
use App\Http\Requests\Admin\UpdateRoomRequest;
use App\Models\Building;
use App\Models\Room;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class RoomController extends Controller
{
    use AppliesMasterDataFilters, DeletesMasterDataSafely;

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Room::class);

        $search = $this->normalizeSearchQuery($request);
        $status = $this->normalizeStatusFilter($request);
        $rawBuildingId = $request->input('building_id');
        $buildingId = is_numeric($rawBuildingId) && (int) $rawBuildingId > 0
            ? (int) $rawBuildingId
            : null;

        $query = Room::query()
            ->with('building:id,code,name,is_active')
            ->withCount('facilities');

        if ($search !== '') {
            $like = $this->escapeLikePattern($search);
            $query->where(function (Builder $builder) use ($like): void {
                $builder
                    ->where('name', 'like', $like)
                    ->orWhere('floor', 'like', $like)
                    ->orWhereHas('building', function (Builder $buildingQuery) use ($like): void {
                        $buildingQuery
                            ->where('code', 'like', $like)
                            ->orWhere('name', 'like', $like);
                    });
            });
        }

        if ($buildingId !== null) {
            $query->where('building_id', $buildingId);
        }

        $this->applyStatusFilter($query, $status);

        $rooms = $query
            ->orderBy('building_id')
            ->orderBy('floor')
            ->orderBy('name')
            ->get()
            ->map(function (Room $room): array {
                $building = $room->building;

                return [
                    'id' => $room->id,
                    'building_id' => $room->building_id,
                    'building_code' => $building !== null ? $building->code : '-',
                    'building_name' => $building !== null ? $building->name : '-',
                    'building_is_active' => $building !== null ? $building->is_active : false,
                    'name' => $room->name,
                    'floor' => $room->floor,
                    'is_active' => $room->is_active,
                    'facilities_count' => (int) ($room->getAttribute('facilities_count') ?? 0),
                ];
            })
            ->values();

        $buildings = Building::query()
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

        return Inertia::render('admin/rooms', [
            'rooms' => $rooms,
            'buildings' => $buildings,
            'filters' => [
                'q' => $search,
                'building_id' => $buildingId !== null ? (string) $buildingId : '',
                'status' => $status,
            ],
            'summary' => [
                'total' => Room::query()->count(),
                'active' => Room::query()->where('is_active', true)->count(),
                'inactive' => Room::query()->where('is_active', false)->count(),
            ],
        ]);
    }

    public function store(StoreRoomRequest $request): RedirectResponse
    {
        Gate::authorize('create', Room::class);

        $validated = $request->validated();

        Room::create([
            'building_id' => (int) $validated['building_id'],
            'name' => (string) $validated['name'],
            'floor' => (string) $validated['floor'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Ruangan berhasil ditambahkan.');
    }

    public function update(UpdateRoomRequest $request, Room $room): RedirectResponse
    {
        Gate::authorize('update', $room);

        $validated = $request->validated();

        $room->update([
            'building_id' => (int) $validated['building_id'],
            'name' => (string) $validated['name'],
            'floor' => (string) $validated['floor'],
            'is_active' => (bool) ($validated['is_active'] ?? $room->is_active),
        ]);

        return back()->with('success', 'Data ruangan berhasil diperbarui.');
    }

    public function destroy(Room $room): RedirectResponse
    {
        Gate::authorize('delete', $room);

        return $this->deleteRecordSafely(
            $room,
            static fn (Room $lockedRoom): bool => $lockedRoom->facilities()->exists(),
            'Ruangan tidak dapat dihapus karena masih memiliki fasilitas terdaftar.',
            'Ruangan berhasil dihapus.',
        );
    }
}
