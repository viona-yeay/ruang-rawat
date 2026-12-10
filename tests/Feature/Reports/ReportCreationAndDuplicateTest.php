<?php

use App\Enums\FacilityCondition;
use App\Enums\PhotoType;
use App\Enums\ReportLogAction;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Models\Building;
use App\Models\DamageCategory;
use App\Models\Facility;
use App\Models\Report;
use App\Models\ReportLog;
use App\Models\ReportPhoto;
use App\Models\ReportWatcher;
use App\Models\Room;
use App\Models\User;
use App\Services\FacilityConditionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

afterEach(function () {
    Carbon::setTestNow();
});

test('guests cannot access report creation, duplicate lookup, or watcher routes', function () {
    $facility = Facility::factory()->create(['is_active' => true]);
    $report = Report::factory()->create(['facility_id' => $facility->id]);

    $this->get('/reports/create')->assertRedirect('/login');
    $this->post('/reports', [])->assertRedirect('/login');
    $this->get("/facilities/{$facility->id}/active-reports")->assertRedirect('/login');
    $this->post("/reports/{$report->id}/watch")->assertRedirect('/login');
    $this->delete("/reports/{$report->id}/watch")->assertRedirect('/login');
});

test('teknisi is forbidden from report creation while pelapor and admin receive active master options and safe preselected duplicates', function () {
    $pelapor = User::factory()->pelapor()->create([
        'name' => 'Pelapor Pertama',
        'email' => 'pelapor1.rahasia@kampus.test',
        'phone' => '081111111111',
        'identity_number' => '2401111',
    ]);
    $otherPelapor = User::factory()->pelapor()->create([
        'name' => 'Pelapor Rahasia Lain',
        'email' => 'rahasia.lain@kampus.test',
        'phone' => '082222222222',
        'identity_number' => '2402222',
    ]);
    $admin = User::factory()->admin()->create();
    $teknisi = User::factory()->teknisi()->create(['name' => 'Teknisi Andi']);

    $activeBuilding = Building::factory()->create(['code' => 'GD-A', 'name' => 'Gedung A', 'is_active' => true]);
    $inactiveBuilding = Building::factory()->create(['code' => 'GD-Z', 'name' => 'Gedung Nonaktif', 'is_active' => false]);

    $activeRoom = Room::factory()->for($activeBuilding)->create(['name' => 'Lab Jaringan', 'floor' => 'Lantai 2', 'is_active' => true]);
    $inactiveRoom = Room::factory()->for($activeBuilding)->create(['name' => 'Gudang Lama', 'floor' => 'Lantai 1', 'is_active' => false]);
    Room::factory()->for($inactiveBuilding)->create(['name' => 'Ruang Tertutup', 'floor' => 'Lantai 1', 'is_active' => true]);

    $activeCategory = DamageCategory::factory()->create(['name' => 'Pendingin AC', 'is_active' => true]);
    $inactiveCategory = DamageCategory::factory()->create(['name' => 'Kategori Nonaktif', 'is_active' => false]);

    $activeFacility = Facility::factory()->for($activeRoom)->create([
        'asset_code' => 'AC-GDA-01',
        'name' => 'AC Split Lab Jaringan',
        'default_category_id' => $activeCategory->id,
        'is_active' => true,
    ]);
    $inactiveFacility = Facility::factory()->for($activeRoom)->create([
        'asset_code' => 'AC-GDA-99',
        'name' => 'AC Nonaktif',
        'default_category_id' => $activeCategory->id,
        'is_active' => false,
    ]);
    Facility::factory()->for($inactiveRoom)->create([
        'asset_code' => 'AC-GDA-98',
        'name' => 'AC Ruang Nonaktif',
        'default_category_id' => $activeCategory->id,
        'is_active' => true,
    ]);

    $activeReport = Report::factory()->create([
        'code' => 'RR-20261210-0010',
        'reporter_id' => $otherPelapor->id,
        'facility_id' => $activeFacility->id,
        'damage_category_id' => $activeCategory->id,
        'assigned_technician_id' => $teknisi->id,
        'priority' => ReportPriority::Tinggi,
        'status' => ReportStatus::Ditugaskan,
        'description' => 'Unit AC bocor deras dan menetes ke meja komputer utama.',
    ]);

    ReportPhoto::create([
        'report_id' => $activeReport->id,
        'uploaded_by' => $otherPelapor->id,
        'type' => PhotoType::Before,
        'path' => 'reports/secret-initial.jpg',
        'original_name' => 'secret-initial.jpg',
    ]);

    // Teknisi forbidden
    $this->actingAs($teknisi)->get('/reports/create')->assertForbidden();
    $this->actingAs($teknisi)->post('/reports', [])->assertForbidden();

    // Admin allowed
    $this->actingAs($admin)->get('/reports/create')->assertOk();

    // Inactive facility query param ignored cleanly
    $this->actingAs($pelapor)
        ->get("/reports/create?facility={$inactiveFacility->id}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/create')
            ->where('preselectedFacilityId', null)
            ->has('activeDuplicates', 0)
            ->has('buildings', 1)
            ->has('rooms', 1)
            ->has('facilities', 1)
            ->has('categories', 1)
            ->where('categories.0.id', $activeCategory->id)
        );

    // Active facility query param preselects facility and returns zero-PII activeDuplicates
    $this->actingAs($pelapor)
        ->get("/reports/create?facility={$activeFacility->id}")
        ->assertOk()
        ->assertDontSee('Pelapor Rahasia Lain', false)
        ->assertDontSee('rahasia.lain@kampus.test', false)
        ->assertDontSee('082222222222', false)
        ->assertDontSee('2402222', false)
        ->assertDontSee('secret-initial.jpg', false)
        ->assertDontSee($inactiveCategory->name, false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/create')
            ->where('preselectedFacilityId', $activeFacility->id)
            ->where('facilities.0.id', $activeFacility->id)
            ->where('facilities.0.location_label', 'Lab Jaringan · Lantai 2')
            ->where('facilities.0.default_category_id', $activeCategory->id)
            ->has('activeDuplicates', 1)
            ->where('activeDuplicates.0.id', $activeReport->id)
            ->where('activeDuplicates.0.code', 'RR-20261210-0010')
            ->where('activeDuplicates.0.assigned_technician_name', 'Teknisi Andi')
            ->where('activeDuplicates.0.is_watching', false)
            ->where('activeDuplicates.0.is_owner', false)
            ->missing('activeDuplicates.0.reporter_id')
            ->missing('activeDuplicates.0.reporter_name')
            ->missing('activeDuplicates.0.photos')
        );
});

test('pelapor and admin can create reports with 0 to 3 photos, atomic codes, sla calculation, log, and facility condition sync', function () {
    Storage::fake('public');
    Carbon::setTestNow(Carbon::create(2026, 12, 10, 9, 0, 0, 'Asia/Jakarta'));

    $pelapor = User::factory()->pelapor()->create();
    $admin = User::factory()->admin()->create();
    $category = DamageCategory::factory()->create(['is_active' => true]);
    $facilityA = Facility::factory()->create([
        'condition_status' => FacilityCondition::Normal,
        'is_active' => true,
    ]);
    $facilityB = Facility::factory()->create([
        'condition_status' => FacilityCondition::Normal,
        'is_active' => true,
    ]);

    // 1. Pelapor submits Tinggi priority with 3 photos
    $response = $this->actingAs($pelapor)->post('/reports', [
        'facility_id' => $facilityA->id,
        'damage_category_id' => $category->id,
        'location_detail' => 'Gedung A · Ruang 201 · Lantai 2',
        'priority' => ReportPriority::Tinggi->value,
        'description' => 'Air menetes deras dari unit AC dan mengenai meja dosen.',
        'photos' => [
            UploadedFile::fake()->image('foto-1.jpg', 640, 480),
            UploadedFile::fake()->image('foto-2.png', 640, 480),
            UploadedFile::fake()->image('foto-3.webp', 640, 480),
        ],
    ]);

    $firstReport = Report::query()->where('code', 'RR-20261210-0001')->first();
    expect($firstReport)->not->toBeNull();
    assert($firstReport instanceof Report);

    $response->assertRedirect(route('reports.show', $firstReport))
        ->assertSessionHas('success', 'Laporan RR-20261210-0001 berhasil dikirim.');

    expect($firstReport->reporter_id)->toBe($pelapor->id);
    expect($firstReport->status)->toBe(ReportStatus::Menunggu);
    expect($firstReport->priority)->toBe(ReportPriority::Tinggi);
    expect($firstReport->sla_due_at?->setTimezone('Asia/Jakarta')->format('Y-m-d H:i:s'))
        ->toBe('2026-12-10 13:00:00');

    $photos = ReportPhoto::query()->where('report_id', $firstReport->id)->get();
    expect($photos)->toHaveCount(3);
    foreach ($photos as $photo) {
        expect($photo->type)->toBe(PhotoType::Before);
        expect($photo->uploaded_by)->toBe($pelapor->id);
        expect($photo->path)->toStartWith("reports/{$firstReport->id}/before/");
        Storage::disk('public')->assertExists($photo->path);
    }

    $log = ReportLog::query()->where('report_id', $firstReport->id)->first();
    expect($log)->not->toBeNull();
    expect($log?->action)->toBe(ReportLogAction::Created);
    expect($log?->actor_id)->toBe($pelapor->id);
    expect($log?->to_status)->toBe(ReportStatus::Menunggu);

    expect($facilityA->fresh()?->condition_status)->toBe(FacilityCondition::Rusak);

    // 2. Admin submits Rendah priority with 0 photos -> atomic sequence #0002 & 72h SLA
    $this->actingAs($admin)->post('/reports', [
        'facility_id' => $facilityB->id,
        'damage_category_id' => $category->id,
        'location_detail' => 'Koridor Gedung B · Lantai 1',
        'priority' => ReportPriority::Rendah->value,
        'description' => 'Cat dinding sedikit mengelupas di dekat pintu masuk utama.',
    ])->assertRedirect();

    $secondReport = Report::query()->where('code', 'RR-20261210-0002')->first();
    expect($secondReport)->not->toBeNull();
    expect($secondReport?->reporter_id)->toBe($admin->id);
    expect($secondReport?->photos()->count())->toBe(0);
    expect($secondReport?->sla_due_at?->setTimezone('Asia/Jakarta')->format('Y-m-d H:i:s'))
        ->toBe('2026-12-13 09:00:00');
    expect($facilityB->fresh()?->condition_status)->toBe(FacilityCondition::Rusak);

    // 3. Pelapor submits Sedang priority -> atomic sequence #0003 & 24h SLA
    $this->actingAs($pelapor)->post('/reports', [
        'facility_id' => $facilityB->id,
        'damage_category_id' => $category->id,
        'location_detail' => 'Koridor Gedung B · Lantai 1',
        'priority' => ReportPriority::Sedang->value,
        'description' => 'Lampu lorong berkedip setiap beberapa menit sekali.',
    ])->assertRedirect();

    $thirdReport = Report::query()->where('code', 'RR-20261210-0003')->first();
    expect($thirdReport)->not->toBeNull();
    expect($thirdReport?->sla_due_at?->setTimezone('Asia/Jakarta')->format('Y-m-d H:i:s'))
        ->toBe('2026-12-11 09:00:00');
});

test('report creation validates active resources, input constraints, photo limits, and deletes stored files on transaction failure', function () {
    Storage::fake('public');

    $pelapor = User::factory()->pelapor()->create();
    $activeFacility = Facility::factory()->create(['is_active' => true]);
    $inactiveFacility = Facility::factory()->create(['is_active' => false]);
    $activeCategory = DamageCategory::factory()->create(['is_active' => true]);
    $inactiveCategory = DamageCategory::factory()->create(['is_active' => false]);

    // Inactive facility rejected
    $this->actingAs($pelapor)->post('/reports', [
        'facility_id' => $inactiveFacility->id,
        'damage_category_id' => $activeCategory->id,
        'location_detail' => 'Ruang 101 · Lantai 1',
        'priority' => ReportPriority::Sedang->value,
        'description' => 'Kerusakan fasilitas yang sudah nonaktif.',
    ])->assertSessionHasErrors('facility_id');

    // Inactive category rejected
    $this->actingAs($pelapor)->post('/reports', [
        'facility_id' => $activeFacility->id,
        'damage_category_id' => $inactiveCategory->id,
        'location_detail' => 'Ruang 101 · Lantai 1',
        'priority' => ReportPriority::Sedang->value,
        'description' => 'Kategori kerusakan sudah dinonaktifkan admin.',
    ])->assertSessionHasErrors('damage_category_id');

    // Short description and invalid priority rejected
    $this->actingAs($pelapor)->post('/reports', [
        'facility_id' => $activeFacility->id,
        'damage_category_id' => $activeCategory->id,
        'location_detail' => 'Ruang 101 · Lantai 1',
        'priority' => 'darurat_palsu',
        'description' => 'Pendek',
    ])->assertSessionHasErrors(['priority', 'description']);

    // > 3 photos rejected
    $this->actingAs($pelapor)->post('/reports', [
        'facility_id' => $activeFacility->id,
        'damage_category_id' => $activeCategory->id,
        'location_detail' => 'Ruang 101 · Lantai 1',
        'priority' => ReportPriority::Sedang->value,
        'description' => 'Mengunggah empat foto untuk menguji batas maksimal tiga.',
        'photos' => [
            UploadedFile::fake()->image('1.jpg'),
            UploadedFile::fake()->image('2.jpg'),
            UploadedFile::fake()->image('3.jpg'),
            UploadedFile::fake()->image('4.jpg'),
        ],
    ])->assertSessionHasErrors('photos');

    // Non-image rejected
    $this->actingAs($pelapor)->post('/reports', [
        'facility_id' => $activeFacility->id,
        'damage_category_id' => $activeCategory->id,
        'location_detail' => 'Ruang 101 · Lantai 1',
        'priority' => ReportPriority::Sedang->value,
        'description' => 'Melampirkan berkas PDF bukan gambar yang valid.',
        'photos' => [
            UploadedFile::fake()->create('dokumen.pdf', 120, 'application/pdf'),
        ],
    ])->assertSessionHasErrors('photos.0');

    // Oversized (> 5120 KB) image rejected
    $this->actingAs($pelapor)->post('/reports', [
        'facility_id' => $activeFacility->id,
        'damage_category_id' => $activeCategory->id,
        'location_detail' => 'Ruang 101 · Lantai 1',
        'priority' => ReportPriority::Sedang->value,
        'description' => 'Melampirkan gambar berukuran lebih dari 5 megabita.',
        'photos' => [
            UploadedFile::fake()->image('besar.jpg')->size(5500),
        ],
    ])->assertSessionHasErrors('photos.0');

    expect(Report::query()->count())->toBe(0);

    // Transaction failure after storing files rolls back DB and deletes orphan files
    $this->mock(FacilityConditionService::class, function ($mock) {
        $mock->shouldReceive('sync')->once()->andThrow(new RuntimeException('Simulated sync failure'));
    });

    $this->withoutExceptionHandling();
    expect(fn () => $this->actingAs($pelapor)->post('/reports', [
        'facility_id' => $activeFacility->id,
        'damage_category_id' => $activeCategory->id,
        'location_detail' => 'Ruang 101 · Lantai 1',
        'priority' => ReportPriority::Tinggi->value,
        'description' => 'Uji rollback transaksi dan penghapusan file yatim.',
        'photos' => [
            UploadedFile::fake()->image('orphan-1.jpg'),
            UploadedFile::fake()->image('orphan-2.png'),
        ],
    ]))->toThrow(RuntimeException::class, 'Simulated sync failure');

    expect(Report::query()->count())->toBe(0);
    expect(ReportPhoto::query()->count())->toBe(0);
    expect(ReportLog::query()->count())->toBe(0);
    expect(Storage::disk('public')->allFiles())->toBe([]);
});

test('active duplicates endpoint returns 404 for inactive facility and excludes terminal reports, reporter pii, and photos', function () {
    $viewer = User::factory()->pelapor()->create([
        'name' => 'Viewer Pelapor',
        'email' => 'viewer.only@kampus.test',
    ]);
    $secretReporter = User::factory()->pelapor()->create([
        'name' => 'Siti Rahasia',
        'email' => 'siti.rahasia@kampus.test',
        'phone' => '081988887777',
        'identity_number' => '2409876',
    ]);
    $teknisi = User::factory()->teknisi()->create(['name' => 'Teknisi Budi']);

    $category = DamageCategory::factory()->create(['name' => 'Kelistrikan', 'is_active' => true]);
    $facility = Facility::factory()->create(['is_active' => true]);
    $inactiveFacility = Facility::factory()->create(['is_active' => false]);

    $longDescription = str_repeat('Lampu kelas tidak menyala dan saklar terasa panas. ', 6);

    $ownActive = Report::factory()->create([
        'code' => 'RR-20261210-0021',
        'reporter_id' => $viewer->id,
        'facility_id' => $facility->id,
        'damage_category_id' => $category->id,
        'assigned_technician_id' => null,
        'location_detail' => 'Ruang A · Lantai 1',
        'priority' => ReportPriority::Rendah,
        'status' => ReportStatus::Menunggu,
        'description' => 'Saklar lampu agak longgar pada bagian atas.',
        'created_at' => now()->subMinutes(5),
    ]);

    $watchedActive = Report::factory()->create([
        'code' => 'RR-20261210-0020',
        'reporter_id' => $secretReporter->id,
        'facility_id' => $facility->id,
        'damage_category_id' => $category->id,
        'assigned_technician_id' => $teknisi->id,
        'location_detail' => 'Ruang A · Lantai 1',
        'priority' => ReportPriority::Tinggi,
        'status' => ReportStatus::DalamPerbaikan,
        'description' => $longDescription,
        'created_at' => now()->subMinutes(15),
    ]);
    $watchedActive->watcherUsers()->attach($viewer->id);

    $otherActive = Report::factory()->create([
        'code' => 'RR-20261210-0019',
        'reporter_id' => $secretReporter->id,
        'facility_id' => $facility->id,
        'damage_category_id' => $category->id,
        'assigned_technician_id' => null,
        'status' => ReportStatus::MenungguKonfirmasi,
        'created_at' => now()->subMinutes(30),
    ]);

    ReportPhoto::create([
        'report_id' => $watchedActive->id,
        'uploaded_by' => $secretReporter->id,
        'type' => PhotoType::Before,
        'path' => 'reports/secret-duplicate-photo.jpg',
        'original_name' => 'secret-duplicate-photo.jpg',
    ]);

    // Terminal statuses must NOT be returned
    foreach ([ReportStatus::Selesai, ReportStatus::Ditolak, ReportStatus::Dibatalkan] as $terminalStatus) {
        Report::factory()->create([
            'reporter_id' => $secretReporter->id,
            'facility_id' => $facility->id,
            'damage_category_id' => $category->id,
            'status' => $terminalStatus,
        ]);
    }

    $this->actingAs($viewer)
        ->getJson("/facilities/{$inactiveFacility->id}/active-reports")
        ->assertNotFound();

    $response = $this->actingAs($viewer)
        ->getJson("/facilities/{$facility->id}/active-reports")
        ->assertOk();

    $rawBody = $response->getContent();
    expect($rawBody)->not->toContain('Siti Rahasia');
    expect($rawBody)->not->toContain('siti.rahasia@kampus.test');
    expect($rawBody)->not->toContain('081988887777');
    expect($rawBody)->not->toContain('2409876');
    expect($rawBody)->not->toContain('secret-duplicate-photo.jpg');
    expect($rawBody)->not->toContain('reporter_id');
    expect($rawBody)->not->toContain('Viewer Pelapor');

    $duplicates = $response->json('duplicates');
    expect($duplicates)->toHaveCount(3);
    expect(array_keys($duplicates[0]))->toEqualCanonicalizing([
        'id',
        'code',
        'status',
        'status_label',
        'priority',
        'priority_label',
        'category_name',
        'location_detail',
        'description_excerpt',
        'created_at_human',
        'assigned_technician_name',
        'is_watching',
        'is_owner',
    ]);

    expect($duplicates[0]['id'])->toBe($ownActive->id);
    expect($duplicates[0]['is_owner'])->toBeTrue();
    expect($duplicates[0]['is_watching'])->toBeFalse();

    expect($duplicates[1]['id'])->toBe($watchedActive->id);
    expect($duplicates[1]['is_owner'])->toBeFalse();
    expect($duplicates[1]['is_watching'])->toBeTrue();
    expect($duplicates[1]['assigned_technician_name'])->toBe('Teknisi Budi');
    expect($duplicates[1]['description_excerpt'])->toBe(Str::limit($longDescription, 160));

    expect($duplicates[2]['id'])->toBe($otherActive->id);
    expect($duplicates[2]['status'])->toBe(ReportStatus::MenungguKonfirmasi->value);
});

test('pelapor can watch and unwatch active non-owned reports idempotently and invalid watch attempts are rejected', function () {
    $pelapor = User::factory()->pelapor()->create();
    $otherPelapor = User::factory()->pelapor()->create();
    $admin = User::factory()->admin()->create();
    $teknisi = User::factory()->teknisi()->create();

    $activeFacility = Facility::factory()->create(['is_active' => true]);
    $inactiveFacility = Facility::factory()->create(['is_active' => false]);

    $ownReport = Report::factory()->create([
        'reporter_id' => $pelapor->id,
        'facility_id' => $activeFacility->id,
        'status' => ReportStatus::Menunggu,
    ]);
    $otherActiveReport = Report::factory()->create([
        'reporter_id' => $otherPelapor->id,
        'facility_id' => $activeFacility->id,
        'status' => ReportStatus::Ditugaskan,
    ]);
    $terminalReport = Report::factory()->create([
        'reporter_id' => $otherPelapor->id,
        'facility_id' => $activeFacility->id,
        'status' => ReportStatus::Selesai,
    ]);
    $inactiveFacilityReport = Report::factory()->create([
        'reporter_id' => $otherPelapor->id,
        'facility_id' => $inactiveFacility->id,
        'status' => ReportStatus::Menunggu,
    ]);

    // Admin and Teknisi forbidden (403)
    $this->actingAs($admin)->post("/reports/{$otherActiveReport->id}/watch")->assertForbidden();
    $this->actingAs($teknisi)->post("/reports/{$otherActiveReport->id}/watch")->assertForbidden();
    $this->actingAs($admin)->delete("/reports/{$otherActiveReport->id}/watch")->assertForbidden();
    $this->actingAs($teknisi)->delete("/reports/{$otherActiveReport->id}/watch")->assertForbidden();

    // Self-watch rejected (422)
    $this->actingAs($pelapor)
        ->postJson("/reports/{$ownReport->id}/watch")
        ->assertUnprocessable()
        ->assertJsonValidationErrors('report');

    // Terminal status rejected (422)
    $this->actingAs($pelapor)
        ->postJson("/reports/{$terminalReport->id}/watch")
        ->assertUnprocessable()
        ->assertJsonValidationErrors('report');

    // Inactive facility report rejected (422)
    $this->actingAs($pelapor)
        ->postJson("/reports/{$inactiveFacilityReport->id}/watch")
        ->assertUnprocessable()
        ->assertJsonValidationErrors('report');

    // Valid watch + idempotent duplicate watch
    $this->actingAs($pelapor)
        ->from("/reports/create?facility={$activeFacility->id}")
        ->post("/reports/{$otherActiveReport->id}/watch")
        ->assertRedirect("/reports/create?facility={$activeFacility->id}")
        ->assertSessionHas('success', 'Berhasil mengikuti laporan untuk menerima pembaruan.');

    $this->actingAs($pelapor)
        ->from("/reports/create?facility={$activeFacility->id}")
        ->post("/reports/{$otherActiveReport->id}/watch")
        ->assertRedirect("/reports/create?facility={$activeFacility->id}")
        ->assertSessionHas('success', 'Berhasil mengikuti laporan untuk menerima pembaruan.');

    expect(
        ReportWatcher::query()
            ->where('report_id', $otherActiveReport->id)
            ->where('user_id', $pelapor->id)
            ->count()
    )->toBe(1);

    // Unwatch + idempotent unwatch
    $this->actingAs($pelapor)
        ->from("/reports/create?facility={$activeFacility->id}")
        ->delete("/reports/{$otherActiveReport->id}/watch")
        ->assertRedirect("/reports/create?facility={$activeFacility->id}")
        ->assertSessionHas('success', 'Berhenti mengikuti laporan ini.');

    $this->actingAs($pelapor)
        ->from("/reports/create?facility={$activeFacility->id}")
        ->delete("/reports/{$otherActiveReport->id}/watch")
        ->assertRedirect("/reports/create?facility={$activeFacility->id}")
        ->assertSessionHas('success', 'Berhenti mengikuti laporan ini.');

    expect(
        ReportWatcher::query()
            ->where('report_id', $otherActiveReport->id)
            ->where('user_id', $pelapor->id)
            ->exists()
    )->toBeFalse();
});

test('deactivated room or building blocks active duplicates, form preselection, report submission, and watching', function () {
    $pelapor = User::factory()->pelapor()->create();
    $otherPelapor = User::factory()->pelapor()->create();
    $category = DamageCategory::factory()->create(['is_active' => true]);

    $activeBuilding = Building::factory()->create(['is_active' => true]);
    $inactiveBuilding = Building::factory()->create(['is_active' => false]);

    $inactiveRoom = Room::factory()->for($activeBuilding)->create(['is_active' => false]);
    $roomInInactiveBuilding = Room::factory()->for($inactiveBuilding)->create(['is_active' => true]);

    $facilityInInactiveRoom = Facility::factory()->for($inactiveRoom)->create(['is_active' => true]);
    $facilityInInactiveBuilding = Facility::factory()->for($roomInInactiveBuilding)->create(['is_active' => true]);
    $directlyInactiveFacility = Facility::factory()->create(['is_active' => false]);

    foreach ([$facilityInInactiveRoom, $facilityInInactiveBuilding] as $blockedFacility) {
        $this->actingAs($pelapor)
            ->getJson("/facilities/{$blockedFacility->id}/active-reports")
            ->assertNotFound();

        $this->actingAs($pelapor)
            ->get("/reports/create?facility={$blockedFacility->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('reports/create')
                ->where('preselectedFacilityId', null)
                ->has('facilities', 0)
            );

        $response = $this->actingAs($pelapor)
            ->postJson('/reports', [
                'facility_id' => $blockedFacility->id,
                'damage_category_id' => $category->id,
                'location_detail' => 'Lantai 1 · Koridor',
                'priority' => ReportPriority::Sedang->value,
                'description' => 'Mencoba melapor pada fasilitas dengan ruangan atau gedung nonaktif.',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('facility_id');

        expect($response->json('errors.facility_id.0'))
            ->toBe('Fasilitas atau lokasi gedung/ruangannya sedang nonaktif.');

        $activeReport = Report::factory()->create([
            'reporter_id' => $otherPelapor->id,
            'facility_id' => $blockedFacility->id,
            'status' => ReportStatus::Menunggu,
        ]);

        $this->actingAs($pelapor)
            ->postJson("/reports/{$activeReport->id}/watch")
            ->assertUnprocessable()
            ->assertJsonValidationErrors('report');
    }

    $directResponse = $this->actingAs($pelapor)
        ->postJson('/reports', [
            'facility_id' => $directlyInactiveFacility->id,
            'damage_category_id' => $category->id,
            'location_detail' => 'Lantai 1',
            'priority' => ReportPriority::Rendah->value,
            'description' => 'Mencoba melapor pada fasilitas yang dinonaktifkan langsung.',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('facility_id');

    expect($directResponse->json('errors.facility_id.0'))
        ->toBe('Fasilitas atau lokasi gedung/ruangannya sedang nonaktif.');
});

test('uploaded photo original filenames longer than 255 characters are truncated cleanly without ellipsis', function () {
    Storage::fake('public');

    $pelapor = User::factory()->pelapor()->create();
    $category = DamageCategory::factory()->create(['is_active' => true]);
    $facility = Facility::factory()->create(['is_active' => true]);

    $longFilename = str_repeat('lampiran-foto-kerusakan-', 12).'akhir.jpg';
    expect(mb_strlen($longFilename))->toBeGreaterThan(255);

    $this->actingAs($pelapor)
        ->post('/reports', [
            'facility_id' => $facility->id,
            'damage_category_id' => $category->id,
            'location_detail' => 'Ruang 101 · Lantai 1',
            'priority' => ReportPriority::Sedang->value,
            'description' => 'Mengunggah foto dengan nama berkas asli lebih dari 255 karakter.',
            'photos' => [
                UploadedFile::fake()->image($longFilename, 320, 240),
            ],
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $photo = ReportPhoto::query()->firstOrFail();

    expect(mb_strlen((string) $photo->original_name))->toBe(255);
    expect($photo->original_name)->toBe(Str::limit($longFilename, 255, ''));
    expect($photo->original_name)->not->toEndWith('...');
});
