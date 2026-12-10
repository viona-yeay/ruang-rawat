<?php

use App\Enums\FacilityCondition;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Models\Building;
use App\Models\DamageCategory;
use App\Models\Facility;
use App\Models\Report;
use App\Models\ReportPhoto;
use App\Models\Room;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('unauthenticated qr scan redirects to login and preserves intended qr destination after login', function () {
    $pelapor = User::factory()->pelapor()->create(['password' => 'Password123!']);
    $facility = Facility::factory()->create(['is_active' => true]);

    $this->get("/qr/{$facility->qr_token}")
        ->assertRedirect('/login');

    $this->post('/login', [
        'email' => $pelapor->email,
        'password' => 'Password123!',
    ])->assertRedirect(url("/qr/{$facility->qr_token}"));

    $this->get("/qr/{$facility->qr_token}")
        ->assertRedirect(route('reports.create', ['facility' => $facility->id]));
});

test('guests and deactivated users cannot access qr resolver or facility directory routes', function () {
    $facility = Facility::factory()->create(['is_active' => true]);

    $this->get('/facilities')->assertRedirect('/login');
    $this->get("/facilities/{$facility->id}")->assertRedirect('/login');

    $deactivated = User::factory()->pelapor()->create(['password' => 'Password123!']);
    $this->post('/login', [
        'email' => $deactivated->email,
        'password' => 'Password123!',
    ])->assertRedirect(url("/facilities/{$facility->id}"));

    $deactivated->forceFill(['is_active' => false])->save();

    $this->get("/qr/{$facility->qr_token}")
        ->assertRedirect('/login')
        ->assertSessionHas('error', 'Akun Anda sedang dinonaktifkan. Hubungi Admin Sarpras.');
});

test('missing or inactive facility qr token returns 404 for all roles', function () {
    $pelapor = User::factory()->pelapor()->create();
    $admin = User::factory()->admin()->create();
    $teknisi = User::factory()->teknisi()->create();

    $inactiveFacility = Facility::factory()->create([
        'qr_token' => (string) Str::uuid(),
        'is_active' => false,
    ]);

    $missingToken = (string) Str::uuid();

    foreach ([$pelapor, $admin, $teknisi] as $user) {
        $this->actingAs($user)->get("/qr/{$missingToken}")->assertNotFound();
        $this->actingAs($user)->get("/qr/{$inactiveFacility->qr_token}")->assertNotFound();
    }
});

test('qr resolver redirects pelapor, admin, and teknisi according to role and active assigned tasks', function () {
    $pelapor = User::factory()->pelapor()->create();
    $admin = User::factory()->admin()->create();
    $teknisi = User::factory()->teknisi()->create();
    $otherTeknisi = User::factory()->teknisi()->create();

    $facilityNoTasks = Facility::factory()->create(['is_active' => true]);
    $facilityOneTask = Facility::factory()->create(['is_active' => true]);
    $facilityMultiTasks = Facility::factory()->create(['is_active' => true]);
    $facilityOtherTech = Facility::factory()->create(['is_active' => true]);

    // Terminal report assigned to teknisi on facilityNoTasks should NOT redirect to report
    Report::factory()->create([
        'facility_id' => $facilityNoTasks->id,
        'assigned_technician_id' => $teknisi->id,
        'status' => ReportStatus::Selesai,
    ]);

    // Exactly 1 active assigned task + 1 completed task on facilityOneTask
    $singleActiveTask = Report::factory()->create([
        'facility_id' => $facilityOneTask->id,
        'assigned_technician_id' => $teknisi->id,
        'status' => ReportStatus::DalamPerbaikan,
    ]);
    Report::factory()->create([
        'facility_id' => $facilityOneTask->id,
        'assigned_technician_id' => $teknisi->id,
        'status' => ReportStatus::Selesai,
    ]);
    Report::factory()->create([
        'facility_id' => $facilityOneTask->id,
        'assigned_technician_id' => $otherTeknisi->id,
        'status' => ReportStatus::Ditugaskan,
    ]);

    // 2 active assigned tasks on facilityMultiTasks
    Report::factory()->create([
        'facility_id' => $facilityMultiTasks->id,
        'assigned_technician_id' => $teknisi->id,
        'status' => ReportStatus::Ditugaskan,
    ]);
    Report::factory()->create([
        'facility_id' => $facilityMultiTasks->id,
        'assigned_technician_id' => $teknisi->id,
        'status' => ReportStatus::Tertunda,
    ]);

    // Only another technician has an active task on facilityOtherTech
    $otherTechReport = Report::factory()->create([
        'facility_id' => $facilityOtherTech->id,
        'assigned_technician_id' => $otherTeknisi->id,
        'status' => ReportStatus::Ditugaskan,
    ]);

    // Pelapor -> report creation with facility preselected
    $this->actingAs($pelapor)
        ->get("/qr/{$facilityOneTask->qr_token}")
        ->assertRedirect(route('reports.create', ['facility' => $facilityOneTask->id]));

    // Admin -> shared facility detail view
    $this->actingAs($admin)
        ->get("/qr/{$facilityOneTask->qr_token}")
        ->assertRedirect(route('facilities.show', $facilityOneTask));

    // Teknisi with 0 active tasks -> facility detail view
    $this->actingAs($teknisi)
        ->get("/qr/{$facilityNoTasks->qr_token}")
        ->assertRedirect(route('facilities.show', $facilityNoTasks));

    // Teknisi with 1 active task -> direct to report detail
    $this->actingAs($teknisi)
        ->get("/qr/{$facilityOneTask->qr_token}")
        ->assertRedirect(route('reports.show', $singleActiveTask));

    // Teknisi with >1 active tasks -> facility detail view to pick task
    $this->actingAs($teknisi)
        ->get("/qr/{$facilityMultiTasks->qr_token}")
        ->assertRedirect(route('facilities.show', $facilityMultiTasks));

    // Teknisi when only another technician has an active task -> facility detail view
    $this->actingAs($teknisi)
        ->get("/qr/{$facilityOtherTech->qr_token}")
        ->assertRedirect(route('facilities.show', $facilityOtherTech));

    // Following redirect to assigned report works, while unauthorized report detail returns 403
    $this->actingAs($teknisi)->get(route('reports.show', $singleActiveTask))->assertOk();
    $this->actingAs($teknisi)->get(route('reports.show', $otherTechReport))->assertForbidden();
});

test('facility directory lists only active facilities and filters by search, building, and condition', function () {
    $pelapor = User::factory()->pelapor()->create();
    $teknisi = User::factory()->teknisi()->create();

    $buildingA = Building::factory()->create(['code' => 'GD-A', 'name' => 'Gedung A']);
    $buildingB = Building::factory()->create(['code' => 'GD-B', 'name' => 'Gedung B']);

    $roomA = Room::factory()->for($buildingA)->create(['name' => 'Koridor Utama', 'floor' => 'Lantai 1']);
    $roomB = Room::factory()->for($buildingB)->create(['name' => 'Lab Komputer', 'floor' => 'Lantai 2']);

    $category = DamageCategory::factory()->create(['name' => 'Pendingin AC', 'icon' => 'wind']);

    $facilityA = Facility::factory()->for($roomA)->create([
        'asset_code' => 'AC-GDA-01',
        'name' => 'AC Koridor Utama',
        'default_category_id' => $category->id,
        'condition_status' => FacilityCondition::Rusak,
        'is_active' => true,
    ]);

    $facilityB = Facility::factory()->for($roomB)->create([
        'asset_code' => 'PRJ-GDB-02',
        'name' => 'Proyektor Lab',
        'default_category_id' => null,
        'condition_status' => FacilityCondition::Normal,
        'is_active' => true,
    ]);

    Facility::factory()->for($roomA)->create([
        'asset_code' => 'AC-GDA-99',
        'name' => 'AC Gudang Nonaktif',
        'condition_status' => FacilityCondition::Rusak,
        'is_active' => false,
    ]);

    Report::factory()->create([
        'facility_id' => $facilityA->id,
        'status' => ReportStatus::Menunggu,
    ]);
    Report::factory()->create([
        'facility_id' => $facilityA->id,
        'status' => ReportStatus::Selesai,
    ]);

    $this->actingAs($pelapor)
        ->get('/facilities')
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('facilities/index')
            ->has('facilities', 2)
            ->where('facilities.0.id', $facilityA->id)
            ->where('facilities.0.active_reports_count', 1)
            ->where('facilities.1.id', $facilityB->id)
            ->where('summary.total_active', 2)
            ->where('summary.filtered', 2)
            ->where('summary.rusak', 1)
            ->where('summary.normal', 1)
        );

    $this->actingAs($teknisi)
        ->get("/facilities?building_id={$buildingA->id}&condition=rusak&q=Koridor")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('facilities/index')
            ->has('facilities', 1)
            ->where('facilities.0.id', $facilityA->id)
            ->where('filters.q', 'Koridor')
            ->where('filters.building_id', (string) $buildingA->id)
            ->where('filters.condition', 'rusak')
            ->where('summary.filtered', 1)
            ->where('summary.total_active', 2)
        );
});

test('facility show enforces pii masking and per-report view permissions across roles', function () {
    $pelaporA = User::factory()->pelapor()->create([
        'name' => 'Rina Pelapor',
        'email' => 'rina.secret@kampus.test',
        'phone' => '081299998888',
        'identity_number' => '2409999',
    ]);
    $pelaporB = User::factory()->pelapor()->create([
        'name' => 'Bima Rahasia',
        'email' => 'bima.secret@kampus.test',
        'phone' => '081377776666',
        'identity_number' => '2408888',
    ]);
    $pelaporC = User::factory()->pelapor()->create([
        'name' => 'Citra Tersembunyi',
        'email' => 'citra.secret@kampus.test',
        'phone' => '081566665555',
        'identity_number' => '2407777',
    ]);

    $teknisi1 = User::factory()->teknisi()->create(['name' => 'Teknisi Satu']);
    $teknisi2 = User::factory()->teknisi()->create(['name' => 'Teknisi Dua']);
    $admin = User::factory()->admin()->create();

    $facility = Facility::factory()->create([
        'asset_code' => 'VM-GDA-01',
        'name' => 'Vending Machine Lantai 1',
        'condition_status' => FacilityCondition::DalamPerbaikan,
        'is_active' => true,
    ]);

    $inactiveFacility = Facility::factory()->create(['is_active' => false]);

    $ownReport = Report::factory()->create([
        'code' => 'RR-20261210-0001',
        'reporter_id' => $pelaporA->id,
        'facility_id' => $facility->id,
        'assigned_technician_id' => $teknisi1->id,
        'priority' => ReportPriority::Tinggi,
        'status' => ReportStatus::Ditugaskan,
        'created_at' => now()->subMinutes(10),
    ]);

    $watchedReport = Report::factory()->create([
        'code' => 'RR-20261210-0002',
        'reporter_id' => $pelaporB->id,
        'facility_id' => $facility->id,
        'assigned_technician_id' => $teknisi2->id,
        'priority' => ReportPriority::Sedang,
        'status' => ReportStatus::DalamPerbaikan,
        'created_at' => now()->subMinutes(20),
    ]);
    $watchedReport->watcherUsers()->attach($pelaporA->id);

    $otherReport = Report::factory()->create([
        'code' => 'RR-20261210-0003',
        'reporter_id' => $pelaporC->id,
        'facility_id' => $facility->id,
        'assigned_technician_id' => null,
        'priority' => ReportPriority::Rendah,
        'status' => ReportStatus::Menunggu,
        'created_at' => now()->subMinutes(30),
    ]);

    // Terminal report should NOT appear in activeReports
    Report::factory()->create([
        'code' => 'RR-20261210-0004',
        'reporter_id' => $pelaporB->id,
        'facility_id' => $facility->id,
        'status' => ReportStatus::Selesai,
    ]);

    // Photo attached to report must NOT be exposed on shared facility view
    ReportPhoto::create([
        'report_id' => $otherReport->id,
        'uploaded_by' => $pelaporC->id,
        'type' => 'before',
        'path' => 'reports/secret-photo.jpg',
        'original_name' => 'secret-photo.jpg',
    ]);

    // Non-admin cannot view inactive facility directly
    $this->actingAs($pelaporA)->get("/facilities/{$inactiveFacility->id}")->assertNotFound();
    $this->actingAs($teknisi1)->get("/facilities/{$inactiveFacility->id}")->assertNotFound();
    $this->actingAs($admin)->get("/facilities/{$inactiveFacility->id}")->assertOk();

    // Pelapor A sees own name + own/watched can_open_report=true, other masked & can_open_report=false
    $this->actingAs($pelaporA)
        ->get("/facilities/{$facility->id}")
        ->assertOk()
        ->assertDontSee('bima.secret@kampus.test', false)
        ->assertDontSee('081377776666', false)
        ->assertDontSee('2408888', false)
        ->assertDontSee('Bima Rahasia', false)
        ->assertDontSee('citra.secret@kampus.test', false)
        ->assertDontSee('081566665555', false)
        ->assertDontSee('2407777', false)
        ->assertDontSee('Citra Tersembunyi', false)
        ->assertDontSee('secret-photo.jpg', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('facilities/show')
            ->where('facility.id', $facility->id)
            ->has('activeReports', 3)
            ->where('activeReports.0.id', $ownReport->id)
            ->where('activeReports.0.reporter_name', 'Rina Pelapor')
            ->where('activeReports.0.can_open_report', true)
            ->where('activeReports.1.id', $watchedReport->id)
            ->where('activeReports.1.reporter_name', 'Pelapor Terdaftar')
            ->where('activeReports.1.can_open_report', true)
            ->where('activeReports.2.id', $otherReport->id)
            ->where('activeReports.2.reporter_name', 'Pelapor Terdaftar')
            ->where('activeReports.2.can_open_report', false)
            ->missing('activeReports.0.reporter_id')
            ->missing('activeReports.0.photos')
        );

    // Teknisi 1 only gets clickable access to own assigned report; all reporter PII is masked
    $this->actingAs($teknisi1)
        ->get("/facilities/{$facility->id}")
        ->assertOk()
        ->assertDontSee('Rina Pelapor', false)
        ->assertDontSee('rina.secret@kampus.test', false)
        ->assertDontSee('081299998888', false)
        ->assertDontSee('2409999', false)
        ->assertDontSee('Bima Rahasia', false)
        ->assertDontSee('Citra Tersembunyi', false)
        ->assertDontSee('secret-photo.jpg', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('facilities/show')
            ->has('activeReports', 3)
            ->where('activeReports.0.id', $ownReport->id)
            ->where('activeReports.0.reporter_name', 'Pelapor Terdaftar')
            ->where('activeReports.0.can_open_report', true)
            ->where('activeReports.1.id', $watchedReport->id)
            ->where('activeReports.1.reporter_name', 'Pelapor Terdaftar')
            ->where('activeReports.1.can_open_report', false)
            ->where('activeReports.2.id', $otherReport->id)
            ->where('activeReports.2.reporter_name', 'Pelapor Terdaftar')
            ->where('activeReports.2.can_open_report', false)
        );

    // Admin sees real reporter names and can open all reports, still without leaking email/phone/identity/photos
    $this->actingAs($admin)
        ->get("/facilities/{$facility->id}")
        ->assertOk()
        ->assertDontSee('rina.secret@kampus.test', false)
        ->assertDontSee('081299998888', false)
        ->assertDontSee('2409999', false)
        ->assertDontSee('bima.secret@kampus.test', false)
        ->assertDontSee('secret-photo.jpg', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('facilities/show')
            ->has('activeReports', 3)
            ->where('activeReports.0.reporter_name', 'Rina Pelapor')
            ->where('activeReports.0.can_open_report', true)
            ->where('activeReports.1.reporter_name', 'Bima Rahasia')
            ->where('activeReports.1.can_open_report', true)
            ->where('activeReports.2.reporter_name', 'Citra Tersembunyi')
            ->where('activeReports.2.can_open_report', true)
        );
});

test('deactivated room or building suppresses active child facilities across qr resolver, directory, and non-admin detail views', function () {
    $pelapor = User::factory()->pelapor()->create();
    $teknisi = User::factory()->teknisi()->create();
    $admin = User::factory()->admin()->create();

    $activeBuilding = Building::factory()->create(['code' => 'GD-ACT', 'name' => 'Gedung Aktif', 'is_active' => true]);
    $inactiveBuilding = Building::factory()->create(['code' => 'GD-OFF', 'name' => 'Gedung Nonaktif', 'is_active' => false]);

    $activeRoom = Room::factory()->for($activeBuilding)->create(['name' => 'Ruang Aktif', 'is_active' => true]);
    $inactiveRoom = Room::factory()->for($activeBuilding)->create(['name' => 'Ruang Nonaktif', 'is_active' => false]);
    $roomInInactiveBuilding = Room::factory()->for($inactiveBuilding)->create(['name' => 'Ruang Dalam Gedung Nonaktif', 'is_active' => true]);

    $visibleFacility = Facility::factory()->for($activeRoom)->create([
        'asset_code' => 'AST-ACT-01',
        'name' => 'Aset Aktif Utuh',
        'condition_status' => FacilityCondition::Normal,
        'is_active' => true,
    ]);
    $facilityInInactiveRoom = Facility::factory()->for($inactiveRoom)->create([
        'asset_code' => 'AST-RM-OFF',
        'name' => 'Aset Ruang Nonaktif',
        'condition_status' => FacilityCondition::Rusak,
        'is_active' => true,
    ]);
    $facilityInInactiveBuilding = Facility::factory()->for($roomInInactiveBuilding)->create([
        'asset_code' => 'AST-BLD-OFF',
        'name' => 'Aset Gedung Nonaktif',
        'condition_status' => FacilityCondition::DalamPerbaikan,
        'is_active' => true,
    ]);

    foreach ([$pelapor, $teknisi, $admin] as $user) {
        $this->actingAs($user)->get("/qr/{$facilityInInactiveRoom->qr_token}")->assertNotFound();
        $this->actingAs($user)->get("/qr/{$facilityInInactiveBuilding->qr_token}")->assertNotFound();
    }

    $this->actingAs($pelapor)
        ->get("/qr/{$visibleFacility->qr_token}")
        ->assertRedirect(route('reports.create', ['facility' => $visibleFacility->id]));

    $this->actingAs($pelapor)
        ->get('/facilities')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('facilities/index')
            ->has('facilities', 1)
            ->where('facilities.0.id', $visibleFacility->id)
            ->where('summary.total_active', 1)
            ->where('summary.filtered', 1)
            ->where('summary.normal', 1)
            ->where('summary.rusak', 0)
            ->where('summary.dalam_perbaikan', 0)
        );

    foreach ([$facilityInInactiveRoom, $facilityInInactiveBuilding] as $suppressedFacility) {
        $this->actingAs($pelapor)->get("/facilities/{$suppressedFacility->id}")->assertNotFound();
        $this->actingAs($teknisi)->get("/facilities/{$suppressedFacility->id}")->assertNotFound();
        $this->actingAs($admin)->get("/facilities/{$suppressedFacility->id}")->assertOk();
    }
});
