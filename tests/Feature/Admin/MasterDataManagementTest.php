<?php

use App\Models\Building;
use App\Models\DamageCategory;
use App\Models\Facility;
use App\Models\Report;
use App\Models\Room;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('ensure user is active passes guests through without wiping intended url or flashing deactivation error', function () {
    Route::middleware(['web', 'active'])
        ->get('/_test/active-guest', fn () => 'guest-ok');

    $this->withSession(['url.intended' => '/admin/buildings'])
        ->get('/_test/active-guest')
        ->assertOk()
        ->assertSee('guest-ok')
        ->assertSessionHas('url.intended', '/admin/buildings')
        ->assertSessionMissing('error');
});

test('master data routes redirect guests cleanly and forbid non-admin users', function () {
    $building = Building::factory()->create();
    $room = Room::factory()->for($building)->create();
    $category = DamageCategory::factory()->create();

    $guestRoutes = [
        ['GET', '/admin/buildings'],
        ['POST', '/admin/buildings'],
        ['PATCH', "/admin/buildings/{$building->id}"],
        ['DELETE', "/admin/buildings/{$building->id}"],
        ['GET', '/admin/rooms'],
        ['POST', '/admin/rooms'],
        ['PATCH', "/admin/rooms/{$room->id}"],
        ['DELETE', "/admin/rooms/{$room->id}"],
        ['GET', '/admin/categories'],
        ['POST', '/admin/categories'],
        ['PATCH', "/admin/categories/{$category->id}"],
        ['DELETE', "/admin/categories/{$category->id}"],
    ];

    foreach ($guestRoutes as [$method, $uri]) {
        $this->call($method, $uri)
            ->assertRedirect('/login')
            ->assertSessionMissing('error');
    }

    $pelapor = User::factory()->pelapor()->create();
    $teknisi = User::factory()->teknisi()->create();

    foreach ([$pelapor, $teknisi] as $nonAdmin) {
        $this->actingAs($nonAdmin)->get('/admin/buildings')->assertForbidden();
        $this->actingAs($nonAdmin)->post('/admin/buildings', ['code' => 'GD-X', 'name' => 'Gedung X'])->assertForbidden();
        $this->actingAs($nonAdmin)->patch("/admin/buildings/{$building->id}", ['code' => 'GD-X', 'name' => 'Gedung X'])->assertForbidden();
        $this->actingAs($nonAdmin)->delete("/admin/buildings/{$building->id}")->assertForbidden();

        $this->actingAs($nonAdmin)->get('/admin/rooms')->assertForbidden();
        $this->actingAs($nonAdmin)->post('/admin/rooms', ['building_id' => $building->id, 'name' => 'Ruang X', 'floor' => 'Lantai 1'])->assertForbidden();
        $this->actingAs($nonAdmin)->patch("/admin/rooms/{$room->id}", ['building_id' => $building->id, 'name' => 'Ruang X', 'floor' => 'Lantai 1'])->assertForbidden();
        $this->actingAs($nonAdmin)->delete("/admin/rooms/{$room->id}")->assertForbidden();

        $this->actingAs($nonAdmin)->get('/admin/categories')->assertForbidden();
        $this->actingAs($nonAdmin)->post('/admin/categories', ['name' => 'Kategori X', 'icon' => 'zap'])->assertForbidden();
        $this->actingAs($nonAdmin)->patch("/admin/categories/{$category->id}", ['name' => 'Kategori X', 'icon' => 'zap'])->assertForbidden();
        $this->actingAs($nonAdmin)->delete("/admin/categories/{$category->id}")->assertForbidden();
    }
});

test('master data policy is bound to building, room, and damage category models in gate', function () {
    $admin = User::factory()->admin()->create();
    $pelapor = User::factory()->pelapor()->create();

    $building = Building::factory()->create();
    $room = Room::factory()->for($building)->create();
    $category = DamageCategory::factory()->create();

    foreach ([Building::class, Room::class, DamageCategory::class] as $modelClass) {
        expect(Gate::forUser($admin)->allows('viewAny', $modelClass))->toBeTrue();
        expect(Gate::forUser($admin)->allows('create', $modelClass))->toBeTrue();
        expect(Gate::forUser($pelapor)->allows('viewAny', $modelClass))->toBeFalse();
        expect(Gate::forUser($pelapor)->allows('create', $modelClass))->toBeFalse();
    }

    foreach ([$building, $room, $category] as $model) {
        expect(Gate::forUser($admin)->allows('view', $model))->toBeTrue();
        expect(Gate::forUser($admin)->allows('update', $model))->toBeTrue();
        expect(Gate::forUser($admin)->allows('delete', $model))->toBeTrue();
        expect(Gate::forUser($pelapor)->allows('update', $model))->toBeFalse();
        expect(Gate::forUser($pelapor)->allows('delete', $model))->toBeFalse();
    }
});

test('admin can list, filter, create, update, and safely delete buildings', function () {
    $admin = User::factory()->admin()->create();

    $gedungLama = Building::factory()->create([
        'code' => 'GD-A',
        'name' => 'Gedung Kuliah Utama',
        'is_active' => true,
    ]);
    $gedungNonaktif = Building::factory()->create([
        'code' => 'GD-Z',
        'name' => 'Gudang Lama',
        'is_active' => false,
    ]);
    Room::factory()->for($gedungLama)->create();

    $this->actingAs($admin)
        ->get('/admin/buildings')
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/buildings')
            ->has('buildings', 2)
        );

    $this->actingAs($admin)
        ->get('/admin/buildings?q=Gudang&status=inactive')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/buildings')
            ->has('buildings', 1)
            ->where('buildings.0.id', $gedungNonaktif->id)
        );

    $this->actingAs($admin)
        ->post('/admin/buildings', [
            'code' => ' gd-c ',
            'name' => 'Gedung Laboratorium Terpadu',
            'floors_count' => 4,
            'description' => 'Pusat riset mahasiswa.',
            'is_active' => true,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $created = Building::where('code', 'GD-C')->firstOrFail();
    expect($created->name)->toBe('Gedung Laboratorium Terpadu');
    expect($created->floors_count)->toBe(4);
    expect($created->is_active)->toBeTrue();

    // Duplicate normalized code must fail in Bahasa Indonesia
    $this->actingAs($admin)
        ->post('/admin/buildings', [
            'code' => 'gd-c',
            'name' => 'Gedung Duplikat',
            'is_active' => true,
        ])
        ->assertSessionHasErrors('code');

    expect(session('errors')?->first('code'))->toContain('sudah');

    $this->actingAs($admin)
        ->patch("/admin/buildings/{$created->id}", [
            'code' => 'gd-c',
            'name' => 'Gedung Riset & Lab',
            'floors_count' => 5,
            'description' => 'Diperbarui.',
            'is_active' => false,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $created->refresh();
    expect($created->name)->toBe('Gedung Riset & Lab');
    expect($created->floors_count)->toBe(5);
    expect($created->is_active)->toBeFalse();

    // Deleting building with rooms must be blocked cleanly without FK 500
    $this->actingAs($admin)
        ->delete("/admin/buildings/{$gedungLama->id}")
        ->assertRedirect()
        ->assertSessionHas('error', 'Gedung tidak dapat dihapus karena masih memiliki ruangan terdaftar.');
    expect(Building::find($gedungLama->id))->not->toBeNull();

    // Deleting building without rooms succeeds
    $this->actingAs($admin)
        ->delete("/admin/buildings/{$created->id}")
        ->assertRedirect()
        ->assertSessionHas('success');
    expect(Building::find($created->id))->toBeNull();
});

test('admin can list, filter, create, update, and safely delete rooms', function () {
    $admin = User::factory()->admin()->create();
    $buildingA = Building::factory()->create(['code' => 'GD-A', 'name' => 'Gedung A']);
    $buildingB = Building::factory()->create(['code' => 'GD-B', 'name' => 'Gedung B']);

    $roomWithFacility = Room::factory()->for($buildingA)->create([
        'name' => 'Lab Komputer 1',
        'floor' => 'Lantai 2',
        'is_active' => true,
    ]);
    Facility::factory()->for($roomWithFacility)->create();

    $inactiveRoomB = Room::factory()->for($buildingB)->create([
        'name' => 'Ruang Rapat B',
        'floor' => 'Lantai 1',
        'is_active' => false,
    ]);

    $this->actingAs($admin)
        ->get("/admin/rooms?building_id={$buildingB->id}&status=inactive&q=Rapat")
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/rooms')
            ->has('rooms', 1)
            ->where('rooms.0.id', $inactiveRoomB->id)
            ->has('buildings', 2)
        );

    $this->actingAs($admin)
        ->post('/admin/rooms', [
            'building_id' => $buildingA->id,
            'name' => 'Ruang Kelas A-301',
            'floor' => 'Lantai 3',
            'is_active' => true,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $created = Room::where('name', 'Ruang Kelas A-301')->firstOrFail();

    $this->actingAs($admin)
        ->post('/admin/rooms', [
            'building_id' => 999999,
            'name' => '',
            'floor' => '',
        ])
        ->assertSessionHasErrors(['building_id', 'name', 'floor']);

    $this->actingAs($admin)
        ->patch("/admin/rooms/{$created->id}", [
            'building_id' => $buildingB->id,
            'name' => 'Studio Multimedia B-301',
            'floor' => 'Lantai 3',
            'is_active' => false,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $created->refresh();
    expect($created->building_id)->toBe($buildingB->id);
    expect($created->name)->toBe('Studio Multimedia B-301');
    expect($created->is_active)->toBeFalse();

    // Deleting room with facilities must fail cleanly with Indonesian flash error
    $this->actingAs($admin)
        ->delete("/admin/rooms/{$roomWithFacility->id}")
        ->assertRedirect()
        ->assertSessionHas('error', 'Ruangan tidak dapat dihapus karena masih memiliki fasilitas terdaftar.');
    expect(Room::find($roomWithFacility->id))->not->toBeNull();

    // Deleting empty room succeeds
    $this->actingAs($admin)
        ->delete("/admin/rooms/{$created->id}")
        ->assertRedirect()
        ->assertSessionHas('success');
    expect(Room::find($created->id))->toBeNull();
});

test('admin can list, filter, create with auto-slug, update, and safely delete damage categories', function () {
    $admin = User::factory()->admin()->create();

    $usedByFacility = DamageCategory::factory()->create([
        'name' => 'Elektronik & Listrik',
        'slug' => 'elektronik-listrik',
        'icon' => 'zap',
        'is_active' => true,
    ]);
    Facility::factory()->create(['default_category_id' => $usedByFacility->id]);

    $facilityWithoutDefault = Facility::factory()->create(['default_category_id' => null]);
    $usedByReportOnly = DamageCategory::factory()->create([
        'name' => 'Sanitasi Air',
        'slug' => 'sanitasi-air',
        'icon' => 'droplets',
        'is_active' => false,
    ]);
    Report::factory()->create([
        'facility_id' => $facilityWithoutDefault->id,
        'damage_category_id' => $usedByReportOnly->id,
    ]);

    $this->actingAs($admin)
        ->get('/admin/categories?q=Sanitasi&status=inactive')
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/categories')
            ->has('categories', 1)
            ->where('categories.0.id', $usedByReportOnly->id)
        );

    $this->actingAs($admin)
        ->post('/admin/categories', [
            'name' => 'Pencahayaan Koridor',
            'icon' => 'lightbulb',
            'is_active' => true,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $created = DamageCategory::where('slug', 'pencahayaan-koridor')->firstOrFail();
    expect($created->name)->toBe('Pencahayaan Koridor');
    expect($created->icon)->toBe('lightbulb');

    // Duplicate name and invalid slug fail cleanly
    $this->actingAs($admin)
        ->post('/admin/categories', [
            'name' => 'Pencahayaan Koridor',
            'slug' => 'invalid slug!!',
            'icon' => '',
        ])
        ->assertSessionHasErrors(['name', 'slug', 'icon']);

    $this->actingAs($admin)
        ->patch("/admin/categories/{$created->id}", [
            'name' => 'Pencahayaan Kampus',
            'slug' => 'pencahayaan-kampus',
            'icon' => 'sun',
            'is_active' => false,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $created->refresh();
    expect($created->slug)->toBe('pencahayaan-kampus');
    expect($created->is_active)->toBeFalse();

    // Deleting category referenced by facility or report must be blocked cleanly
    $this->actingAs($admin)
        ->delete("/admin/categories/{$usedByFacility->id}")
        ->assertRedirect()
        ->assertSessionHas('error', 'Kategori tidak dapat dihapus karena masih digunakan oleh fasilitas atau laporan.');
    expect(DamageCategory::find($usedByFacility->id))->not->toBeNull();

    $this->actingAs($admin)
        ->delete("/admin/categories/{$usedByReportOnly->id}")
        ->assertRedirect()
        ->assertSessionHas('error', 'Kategori tidak dapat dihapus karena masih digunakan oleh fasilitas atau laporan.');
    expect(DamageCategory::find($usedByReportOnly->id))->not->toBeNull();

    // Deleting unused category succeeds
    $this->actingAs($admin)
        ->delete("/admin/categories/{$created->id}")
        ->assertRedirect()
        ->assertSessionHas('success');
    expect(DamageCategory::find($created->id))->toBeNull();
});

test('master data delete handles raced query exceptions cleanly without throwing 500', function () {
    $admin = User::factory()->admin()->create();
    $building = Building::factory()->create();

    Building::deleting(static function (): void {
        throw new QueryException('sqlite', 'delete from buildings', [], new RuntimeException('Simulated FK race'));
    });

    try {
        $this->actingAs($admin)
            ->delete("/admin/buildings/{$building->id}")
            ->assertRedirect()
            ->assertSessionHas('error', 'Gedung tidak dapat dihapus karena masih memiliki ruangan terdaftar.');
    } finally {
        Building::getEventDispatcher()?->forget('eloquent.deleting: '.Building::class);
    }

    expect(Building::find($building->id))->not->toBeNull();
});
