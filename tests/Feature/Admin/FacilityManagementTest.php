<?php

use App\Enums\FacilityCondition;
use App\Models\Building;
use App\Models\DamageCategory;
use App\Models\Facility;
use App\Models\Report;
use App\Models\Room;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login on facility management and qr print routes', function () {
    $facility = Facility::factory()->create();

    $guestRoutes = [
        ['GET', '/admin/facilities'],
        ['GET', '/admin/facilities/qr-print'],
        ['POST', '/admin/facilities'],
        ['PATCH', "/admin/facilities/{$facility->id}"],
        ['DELETE', "/admin/facilities/{$facility->id}"],
    ];

    foreach ($guestRoutes as [$method, $uri]) {
        $this->call($method, $uri)
            ->assertRedirect('/login')
            ->assertSessionMissing('error');
    }
});

test('pelapor and teknisi are forbidden from admin facility management and qr print routes', function () {
    $building = Building::factory()->create();
    $room = Room::factory()->for($building)->create();
    $facility = Facility::factory()->for($room)->create();

    $pelapor = User::factory()->pelapor()->create();
    $teknisi = User::factory()->teknisi()->create();
    $admin = User::factory()->admin()->create();

    expect(Gate::forUser($admin)->allows('manage', Facility::class))->toBeTrue();
    expect(Gate::forUser($pelapor)->allows('manage', Facility::class))->toBeFalse();
    expect(Gate::forUser($teknisi)->allows('manage', Facility::class))->toBeFalse();

    foreach ([$pelapor, $teknisi] as $nonAdmin) {
        $this->actingAs($nonAdmin)->get('/admin/facilities')->assertForbidden();
        $this->actingAs($nonAdmin)->get('/admin/facilities/qr-print')->assertForbidden();
        $this->actingAs($nonAdmin)->post('/admin/facilities', [
            'asset_code' => 'AC-GDA-01',
            'name' => 'AC Ruang A',
            'room_id' => $room->id,
        ])->assertForbidden();
        $this->actingAs($nonAdmin)->patch("/admin/facilities/{$facility->id}", [
            'asset_code' => 'AC-GDA-02',
            'name' => 'AC Ruang B',
            'room_id' => $room->id,
        ])->assertForbidden();
        $this->actingAs($nonAdmin)->delete("/admin/facilities/{$facility->id}")->assertForbidden();
    }
});

test('admin can list and filter facilities by search, building, condition, and active status', function () {
    $admin = User::factory()->admin()->create();

    $buildingA = Building::factory()->create(['code' => 'GD-A', 'name' => 'Gedung A']);
    $buildingB = Building::factory()->create(['code' => 'GD-B', 'name' => 'Gedung B']);

    $roomA = Room::factory()->for($buildingA)->create(['name' => 'Koridor Lantai 1', 'floor' => 'Lantai 1']);
    $roomB = Room::factory()->for($buildingB)->create(['name' => 'Lab Multimedia', 'floor' => 'Lantai 2']);

    $category = DamageCategory::factory()->create(['name' => 'Elektronik', 'icon' => 'zap']);

    $targetFacility = Facility::factory()->for($roomA)->create([
        'asset_code' => 'VM-GDA-01',
        'name' => 'Vending Machine Lantai 1',
        'default_category_id' => $category->id,
        'condition_status' => FacilityCondition::Rusak,
        'is_active' => true,
    ]);

    Facility::factory()->for($roomA)->create([
        'asset_code' => 'PRJ-GDA-02',
        'name' => 'Proyektor Aula',
        'default_category_id' => null,
        'condition_status' => FacilityCondition::Normal,
        'is_active' => true,
    ]);

    Facility::factory()->for($roomB)->create([
        'asset_code' => 'VM-GDB-99',
        'name' => 'Vending Machine Cadangan',
        'default_category_id' => null,
        'condition_status' => FacilityCondition::Rusak,
        'is_active' => false,
    ]);

    $this->actingAs($admin)
        ->get('/admin/facilities')
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/facilities')
            ->has('facilities', 3)
            ->has('buildings', 2)
            ->has('rooms', 2)
            ->has('categories', 1)
            ->where('summary.total', 3)
            ->where('summary.active', 2)
            ->where('summary.inactive', 1)
        );

    $this->actingAs($admin)
        ->get("/admin/facilities?building_id={$buildingA->id}&condition=rusak&status=active&q=Vending")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/facilities')
            ->has('facilities', 1)
            ->where('facilities.0.id', $targetFacility->id)
            ->where('facilities.0.asset_code', 'VM-GDA-01')
            ->where('facilities.0.condition_status', 'rusak')
            ->where('facilities.0.condition_label', 'Rusak')
            ->where('facilities.0.qr_token', $targetFacility->qr_token)
            ->where('facilities.0.qr_url', url("/qr/{$targetFacility->qr_token}"))
            ->where('facilities.0.building_code', 'GD-A')
            ->where('facilities.0.room_name', 'Koridor Lantai 1')
            ->where('facilities.0.room_floor', 'Lantai 1')
            ->where('facilities.0.default_category_name', 'Elektronik')
            ->where('filters.building_id', (string) $buildingA->id)
            ->where('filters.condition', 'rusak')
            ->where('filters.status', 'active')
            ->where('filters.q', 'Vending')
        );
});

test('admin can create facility with auto-generated uuid qr_token and enforced normal condition while ignoring malicious payload fields', function () {
    $admin = User::factory()->admin()->create();
    $room = Room::factory()->create();
    $category = DamageCategory::factory()->create();

    $this->actingAs($admin)
        ->post('/admin/facilities', [
            'asset_code' => ' vm-gda-09 ',
            'name' => 'Vending Machine Lantai 1',
            'room_id' => $room->id,
            'default_category_id' => $category->id,
            'notes' => 'Dekat pintu masuk utama.',
            'is_active' => true,
            'condition_status' => 'rusak',
            'qr_token' => '00000000-0000-0000-0000-hacked000000',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $created = Facility::where('asset_code', 'VM-GDA-09')->firstOrFail();

    expect($created->name)->toBe('Vending Machine Lantai 1');
    expect($created->room_id)->toBe($room->id);
    expect($created->default_category_id)->toBe($category->id);
    expect($created->notes)->toBe('Dekat pintu masuk utama.');
    expect($created->is_active)->toBeTrue();
    expect($created->condition_status)->toBe(FacilityCondition::Normal);
    expect(Str::isUuid($created->qr_token))->toBeTrue();
    expect($created->qr_token)->not->toBe('00000000-0000-0000-0000-hacked000000');

    // Duplicate normalized asset_code and invalid fields must fail in Bahasa Indonesia
    $this->actingAs($admin)
        ->post('/admin/facilities', [
            'asset_code' => 'vm-gda-09',
            'name' => '',
            'room_id' => 999999,
            'default_category_id' => 999999,
            'is_active' => 'bukan-boolean',
        ])
        ->assertSessionHasErrors(['asset_code', 'name', 'room_id', 'default_category_id', 'is_active']);

    expect(session('errors')?->first('asset_code'))->toContain('sudah');
});

test('admin can update facility fields while preserving qr_token and system-managed condition_status', function () {
    $admin = User::factory()->admin()->create();
    $roomA = Room::factory()->create();
    $roomB = Room::factory()->create();
    $category = DamageCategory::factory()->create();

    $originalToken = (string) Str::uuid();
    $facility = Facility::factory()->for($roomA)->create([
        'asset_code' => 'AC-GDA-01',
        'name' => 'AC Ruang A-101',
        'default_category_id' => $category->id,
        'qr_token' => $originalToken,
        'condition_status' => FacilityCondition::DalamPerbaikan,
        'is_active' => true,
    ]);

    $this->actingAs($admin)
        ->patch("/admin/facilities/{$facility->id}", [
            'asset_code' => ' ac-gdb-02 ',
            'name' => 'AC Ruang B-202',
            'room_id' => $roomB->id,
            'default_category_id' => null,
            'notes' => 'Unit inverter baru.',
            'is_active' => false,
            'condition_status' => 'normal',
            'qr_token' => '11111111-1111-1111-1111-111111111111',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $facility->refresh();

    expect($facility->asset_code)->toBe('AC-GDB-02');
    expect($facility->name)->toBe('AC Ruang B-202');
    expect($facility->room_id)->toBe($roomB->id);
    expect($facility->default_category_id)->toBeNull();
    expect($facility->notes)->toBe('Unit inverter baru.');
    expect($facility->is_active)->toBeFalse();
    expect($facility->qr_token)->toBe($originalToken);
    expect($facility->condition_status)->toBe(FacilityCondition::DalamPerbaikan);
});

test('admin cannot delete facility with reports and can delete unused facility', function () {
    $admin = User::factory()->admin()->create();

    $reportedFacility = Facility::factory()->create();
    Report::factory()->create(['facility_id' => $reportedFacility->id]);

    $unusedFacility = Facility::factory()->create();

    $this->actingAs($admin)
        ->delete("/admin/facilities/{$reportedFacility->id}")
        ->assertRedirect()
        ->assertSessionHas('error', 'Fasilitas tidak dapat dihapus karena sudah memiliki riwayat laporan.');

    expect(Facility::find($reportedFacility->id))->not->toBeNull();

    $this->actingAs($admin)
        ->delete("/admin/facilities/{$unusedFacility->id}")
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(Facility::find($unusedFacility->id))->toBeNull();
});

test('admin can open printable a4 qr sheet filtered by ids, building_id, and only_active with exact qr_url', function () {
    $admin = User::factory()->admin()->create();

    $buildingA = Building::factory()->create(['code' => 'GD-A', 'name' => 'Gedung A']);
    $buildingB = Building::factory()->create(['code' => 'GD-B', 'name' => 'Gedung B']);

    $roomA = Room::factory()->for($buildingA)->create(['name' => 'Lobi Utama', 'floor' => 'Lantai 1']);
    $roomB = Room::factory()->for($buildingB)->create(['name' => 'Lab Jaringan', 'floor' => 'Lantai 2']);

    $facA1 = Facility::factory()->for($roomA)->create([
        'asset_code' => 'AST-001',
        'name' => 'Vending Machine Lantai 1',
        'is_active' => true,
    ]);
    $facA2Inactive = Facility::factory()->for($roomA)->create([
        'asset_code' => 'AST-002',
        'name' => 'Dispenser Lama',
        'is_active' => false,
    ]);
    $facB1 = Facility::factory()->for($roomB)->create([
        'asset_code' => 'AST-003',
        'name' => 'Access Point Lab',
        'is_active' => true,
    ]);

    // Comma-separated ids filter
    $this->actingAs($admin)
        ->get("/admin/facilities/qr-print?ids={$facA1->id},{$facB1->id}")
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/facilities/qr-print')
            ->has('facilities', 2)
            ->where('facilities.0.id', $facA1->id)
            ->where('facilities.0.asset_code', 'AST-001')
            ->where('facilities.0.qr_url', url("/qr/{$facA1->qr_token}"))
            ->where('facilities.0.building_name', 'Gedung A')
            ->where('facilities.0.room_name', 'Lobi Utama')
            ->where('facilities.0.room_floor', 'Lantai 1')
            ->where('facilities.1.id', $facB1->id)
            ->where('facilities.1.qr_url', url("/qr/{$facB1->qr_token}"))
        );

    // Array ids[] filter
    $this->actingAs($admin)
        ->get("/admin/facilities/qr-print?ids[]={$facB1->id}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/facilities/qr-print')
            ->has('facilities', 1)
            ->where('facilities.0.id', $facB1->id)
        );

    // building_id + only_active=1 filter excludes inactive facility in same building and other buildings
    $this->actingAs($admin)
        ->get("/admin/facilities/qr-print?building_id={$buildingA->id}&only_active=1")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/facilities/qr-print')
            ->has('facilities', 1)
            ->where('facilities.0.id', $facA1->id)
        );

    // building_id without only_active includes both active and inactive in Building A
    $this->actingAs($admin)
        ->get("/admin/facilities/qr-print?building_id={$buildingA->id}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/facilities/qr-print')
            ->has('facilities', 2)
            ->where('facilities.0.id', $facA1->id)
            ->where('facilities.1.id', $facA2Inactive->id)
        );
});

test('qr print harmonizes status and only_active filters without contradictory empty results', function () {
    $admin = User::factory()->admin()->create();

    $building = Building::factory()->create(['code' => 'GD-A', 'name' => 'Gedung A']);
    $room = Room::factory()->for($building)->create(['name' => 'Lobi Utama', 'floor' => 'Lantai 1']);

    $activeNormal = Facility::factory()->for($room)->create([
        'asset_code' => 'AST-101',
        'name' => 'Vending Machine Lantai 1',
        'condition_status' => FacilityCondition::Normal,
        'is_active' => true,
    ]);
    $activeBroken = Facility::factory()->for($room)->create([
        'asset_code' => 'AST-102',
        'name' => 'Vending Machine Lantai 2',
        'condition_status' => FacilityCondition::Rusak,
        'is_active' => true,
    ]);
    $inactiveFacility = Facility::factory()->for($room)->create([
        'asset_code' => 'AST-103',
        'name' => 'Dispenser Nonaktif',
        'condition_status' => FacilityCondition::Normal,
        'is_active' => false,
    ]);

    // Contradictory ?status=inactive&only_active=1 must let only_active supersede status and return active facilities
    $this->actingAs($admin)
        ->get('/admin/facilities/qr-print?status=inactive&only_active=1')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/facilities/qr-print')
            ->has('facilities', 2)
            ->where('facilities.0.id', $activeNormal->id)
            ->where('facilities.1.id', $activeBroken->id)
            ->where('filters.only_active', true)
            ->where('filters.status', 'all')
        );

    // ?status=active without explicit only_active harmonizes to only_active=true and status=all
    $this->actingAs($admin)
        ->get('/admin/facilities/qr-print?status=active')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/facilities/qr-print')
            ->has('facilities', 2)
            ->where('facilities.0.id', $activeNormal->id)
            ->where('facilities.1.id', $activeBroken->id)
            ->where('filters.only_active', true)
            ->where('filters.status', 'all')
        );

    // ?status=inactive alone filters inactive facilities and exposes status=inactive
    $this->actingAs($admin)
        ->get('/admin/facilities/qr-print?status=inactive')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/facilities/qr-print')
            ->has('facilities', 1)
            ->where('facilities.0.id', $inactiveFacility->id)
            ->where('filters.only_active', false)
            ->where('filters.status', 'inactive')
        );

    // Forwarded search and condition filters remain accurately reflected in props
    $this->actingAs($admin)
        ->get('/admin/facilities/qr-print?q=Vending&condition=rusak')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/facilities/qr-print')
            ->has('facilities', 1)
            ->where('facilities.0.id', $activeBroken->id)
            ->where('filters.q', 'Vending')
            ->where('filters.condition', 'rusak')
        );
});
