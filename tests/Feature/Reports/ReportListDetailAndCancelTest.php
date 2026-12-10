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
use App\Models\Room;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

afterEach(function () {
    Carbon::setTestNow();
});

test('guests and deactivated users cannot access report queues, detail, or cancel routes', function () {
    $report = Report::factory()->create();

    $this->get('/reports')->assertRedirect('/login');
    $this->get("/reports/{$report->id}")->assertRedirect('/login');
    $this->post("/reports/{$report->id}/cancel")->assertRedirect('/login');

    $deactivated = User::factory()->pelapor()->create([
        'password' => 'Password123!',
    ]);

    $this->post('/login', [
        'email' => $deactivated->email,
        'password' => 'Password123!',
    ])->assertRedirect("/reports/{$report->id}");

    $deactivated->forceFill(['is_active' => false])->save();

    $this->get('/reports')
        ->assertRedirect('/login')
        ->assertSessionHas('error', 'Akun Anda sedang dinonaktifkan. Hubungi Admin Sarpras.');
});

test('teknisi hitting reports index is redirected cleanly to technician tasks', function () {
    $teknisi = User::factory()->teknisi()->create();

    $this->actingAs($teknisi)
        ->get('/reports')
        ->assertRedirect(route('technician.tasks'));
});

test('pelapor sees paginated own and watched reports with search, filters, counts, and masked reporter pii on watched tab', function () {
    $pelapor = User::factory()->pelapor()->create([
        'name' => 'Alya Pelapor',
    ]);
    $secretReporter = User::factory()->pelapor()->create([
        'name' => 'Rahasia Pemilik Tiket',
        'email' => 'pemilik.rahasia@kampus.test',
        'identity_number' => '2409911',
        'phone' => '081234509876',
    ]);
    $teknisi = User::factory()->teknisi()->create(['name' => 'Teknisi Hendra']);

    $building = Building::factory()->create(['code' => 'GD-T', 'name' => 'Gedung Teknik']);
    $room = Room::factory()->for($building)->create(['name' => 'Lab Sistem', 'floor' => 'Lantai 3']);
    $facility = Facility::factory()->for($room)->create([
        'asset_code' => 'AC-GDT-01',
        'name' => 'AC Sentral Lab Sistem',
    ]);

    // 13 own reports so pagination (12 per page) spans 2 pages
    $newestOwn = Report::factory()->create([
        'code' => 'RR-20261210-0099',
        'reporter_id' => $pelapor->id,
        'facility_id' => $facility->id,
        'priority' => ReportPriority::Tinggi,
        'status' => ReportStatus::Ditugaskan,
        'assigned_technician_id' => $teknisi->id,
        'description' => 'Unit AC mengeluarkan suara bising dan tidak dingin.',
        'created_at' => now(),
    ]);

    for ($i = 1; $i <= 12; $i++) {
        Report::factory()->create([
            'code' => sprintf('RR-20261210-%04d', $i),
            'reporter_id' => $pelapor->id,
            'facility_id' => $facility->id,
            'priority' => ReportPriority::Rendah,
            'status' => ReportStatus::Menunggu,
            'created_at' => now()->subMinutes($i),
        ]);
    }

    // Other user's report NOT watched (must not appear in mine or watched)
    Report::factory()->create([
        'code' => 'RR-20261210-0888',
        'reporter_id' => $secretReporter->id,
        'facility_id' => $facility->id,
        'status' => ReportStatus::Menunggu,
    ]);

    // Watched report by secretReporter
    $watchedReport = Report::factory()->create([
        'code' => 'RR-20261210-0555',
        'reporter_id' => $secretReporter->id,
        'facility_id' => $facility->id,
        'assigned_technician_id' => $teknisi->id,
        'priority' => ReportPriority::Tinggi,
        'status' => ReportStatus::DalamPerbaikan,
        'description' => 'Kebocoran pipa drainase AC utama.',
    ]);
    $watchedReport->watcherUsers()->attach($pelapor->id);

    // Default tab = mine (page 1 has 12 items, total 13)
    $this->actingAs($pelapor)
        ->get('/reports')
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->where('tab', 'mine')
            ->where('counts.mine', 13)
            ->where('counts.watched', 1)
            ->where('reports.total', 13)
            ->where('reports.per_page', 12)
            ->has('reports.data', 12)
            ->where('reports.data.0.id', $newestOwn->id)
            ->where('reports.data.0.assigned_technician_name', 'Teknisi Hendra')
        );

    // Page 2 returns remaining item while preserving query string
    $this->actingAs($pelapor)
        ->get('/reports?tab=mine&page=2')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->where('reports.current_page', 2)
            ->has('reports.data', 1)
        );

    // Filter mine by q, status, priority
    $this->actingAs($pelapor)
        ->get('/reports?tab=mine&q=bising&status=ditugaskan&priority=tinggi')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->has('reports.data', 1)
            ->where('reports.data.0.id', $newestOwn->id)
            ->where('filters.q', 'bising')
            ->where('filters.status', 'ditugaskan')
            ->where('filters.priority', 'tinggi')
        );

    // Watched tab masks reporter identity completely
    $this->actingAs($pelapor)
        ->get('/reports?tab=watched')
        ->assertOk()
        ->assertDontSee('Rahasia Pemilik Tiket', false)
        ->assertDontSee('pemilik.rahasia@kampus.test', false)
        ->assertDontSee('2409911', false)
        ->assertDontSee('081234509876', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->where('tab', 'watched')
            ->where('counts.mine', 13)
            ->where('counts.watched', 1)
            ->has('reports.data', 1)
            ->where('reports.data.0.id', $watchedReport->id)
            ->where('reports.data.0.reporter_name', 'Pelapor Terdaftar')
            ->where('reports.data.0.is_masked_watcher', true)
            ->missing('reports.data.0.reporter_email')
            ->missing('reports.data.0.reporter_phone')
            ->missing('reports.data.0.reporter_identity_number')
        );
});

test('admin reports queue filters accurately by technician_id, building, category, status, priority, search, and overdue flag', function () {
    Carbon::setTestNow(Carbon::create(2026, 12, 10, 12, 0, 0, 'Asia/Jakarta'));

    $admin = User::factory()->admin()->create();
    $pelapor = User::factory()->pelapor()->create(['name' => 'Budi Mahasiswa']);
    $techAlpha = User::factory()->teknisi()->create(['name' => 'Teknisi Alpha']);
    $techBeta = User::factory()->teknisi()->create(['name' => 'Teknisi Beta']);

    $buildingA = Building::factory()->create(['code' => 'GD-A', 'name' => 'Gedung Alpha']);
    $buildingB = Building::factory()->create(['code' => 'GD-B', 'name' => 'Gedung Beta']);

    $roomA = Room::factory()->for($buildingA)->create(['name' => 'Ruang 101', 'floor' => 'Lantai 1']);
    $roomB = Room::factory()->for($buildingB)->create(['name' => 'Ruang 202', 'floor' => 'Lantai 2']);

    $categoryAc = DamageCategory::factory()->create(['name' => 'Pendingin AC']);
    $categoryListrik = DamageCategory::factory()->create(['name' => 'Kelistrikan']);

    $facilityA = Facility::factory()->for($roomA)->create(['asset_code' => 'AC-01', 'name' => 'AC Ruang 101']);
    $facilityB = Facility::factory()->for($roomB)->create(['asset_code' => 'LMP-02', 'name' => 'Panel Listrik 202']);

    $reportAlphaOverdue = Report::factory()->create([
        'code' => 'RR-20261210-0011',
        'reporter_id' => $pelapor->id,
        'facility_id' => $facilityA->id,
        'damage_category_id' => $categoryAc->id,
        'assigned_technician_id' => $techAlpha->id,
        'priority' => ReportPriority::Tinggi,
        'status' => ReportStatus::DalamPerbaikan,
        'sla_due_at' => now()->subHours(2),
        'invalid_flagged_at' => now()->subMinutes(30),
        'invalid_flag_note' => 'Unit masih menyala normal saat dicek.',
        'created_at' => now()->subMinutes(10),
    ]);

    $reportAlphaTerminalPastSla = Report::factory()->create([
        'code' => 'RR-20261210-0012',
        'reporter_id' => $pelapor->id,
        'facility_id' => $facilityA->id,
        'damage_category_id' => $categoryAc->id,
        'assigned_technician_id' => $techAlpha->id,
        'priority' => ReportPriority::Sedang,
        'status' => ReportStatus::Selesai,
        'sla_due_at' => now()->subHours(5),
        'created_at' => now()->subMinutes(20),
    ]);

    $reportBeta = Report::factory()->create([
        'code' => 'RR-20261210-0013',
        'reporter_id' => $pelapor->id,
        'facility_id' => $facilityB->id,
        'damage_category_id' => $categoryListrik->id,
        'assigned_technician_id' => $techBeta->id,
        'priority' => ReportPriority::Rendah,
        'status' => ReportStatus::Ditugaskan,
        'sla_due_at' => now()->addHours(12),
        'created_at' => now()->subMinutes(30),
    ]);

    // Filter by ?technician_id= (deep link from UserManagementGuard & Technicians page)
    $this->actingAs($admin)
        ->get("/reports?technician_id={$techAlpha->id}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/admin-index')
            ->where('filters.technician_id', (string) $techAlpha->id)
            ->where('selectedTechnician.id', $techAlpha->id)
            ->where('selectedTechnician.name', 'Teknisi Alpha')
            ->has('reports.data', 2)
            ->where('reports.data.0.id', $reportAlphaOverdue->id)
            ->where('reports.data.0.is_invalid_flagged', true)
            ->where('reports.data.1.id', $reportAlphaTerminalPastSla->id)
        );

    // Filter by another technician
    $this->actingAs($admin)
        ->get("/reports?technician_id={$techBeta->id}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/admin-index')
            ->where('selectedTechnician.id', $techBeta->id)
            ->has('reports.data', 1)
            ->where('reports.data.0.id', $reportBeta->id)
        );

    // Filter by overdue=1 (excludes terminal Selesai report even if sla_due_at is in the past)
    $this->actingAs($admin)
        ->get('/reports?overdue=1')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/admin-index')
            ->where('filters.overdue', true)
            ->has('reports.data', 1)
            ->where('reports.data.0.id', $reportAlphaOverdue->id)
            ->where('reports.data.0.is_overdue', true)
        );

    // Combined multi-filter: building + category + status + priority + q
    $this->actingAs($admin)
        ->get("/reports?building_id={$buildingB->id}&category_id={$categoryListrik->id}&status=ditugaskan&priority=rendah&q=Budi")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/admin-index')
            ->has('reports.data', 1)
            ->where('reports.data.0.id', $reportBeta->id)
            ->where('reports.data.0.reporter_name', 'Budi Mahasiswa')
        );
});

test('report detail enforces authorization boundaries and complete watcher pii masking across reporter, logs, and photos', function () {
    $owner = User::factory()->pelapor()->create([
        'name' => 'Siti Pelapor Rahasia',
        'email' => 'siti.secret@kampus.test',
        'identity_number' => '2407788',
        'phone' => '081911112222',
    ]);
    $watcher = User::factory()->pelapor()->create(['name' => 'Dewi Pengikut']);
    $stranger = User::factory()->pelapor()->create(['name' => 'Orang Asing']);
    $assignedTech = User::factory()->teknisi()->create(['name' => 'Teknisi Rudi']);
    $otherTech = User::factory()->teknisi()->create(['name' => 'Teknisi Lain']);
    $admin = User::factory()->admin()->create(['name' => 'Admin Sarpras Utama']);

    $facility = Facility::factory()->create([
        'asset_code' => 'PRJ-01',
        'name' => 'Proyektor Aula',
        'is_active' => true,
    ]);
    $category = DamageCategory::factory()->create(['name' => 'Audio Visual']);

    $report = Report::factory()->create([
        'code' => 'RR-20261210-0301',
        'reporter_id' => $owner->id,
        'facility_id' => $facility->id,
        'damage_category_id' => $category->id,
        'assigned_technician_id' => $assignedTech->id,
        'status' => ReportStatus::DalamPerbaikan,
        'assigned_at' => now()->subHour(),
    ]);
    $report->watcherUsers()->attach($watcher->id);

    $beforePhoto = ReportPhoto::create([
        'report_id' => $report->id,
        'uploaded_by' => $owner->id,
        'type' => PhotoType::Before,
        'path' => 'reports/test/before-1.jpg',
        'original_name' => 'lensa-buram.jpg',
        'created_at' => now()->subHours(2),
    ]);

    $inspectionPhoto = ReportPhoto::create([
        'report_id' => $report->id,
        'uploaded_by' => $assignedTech->id,
        'type' => PhotoType::Inspection,
        'path' => 'reports/test/inspection-1.jpg',
        'original_name' => 'cek-kabel.jpg',
        'created_at' => now()->subMinutes(45),
    ]);

    $afterPhoto = ReportPhoto::create([
        'report_id' => $report->id,
        'uploaded_by' => $assignedTech->id,
        'type' => PhotoType::After,
        'path' => 'reports/test/after-1.jpg',
        'original_name' => 'proyektor-normal.jpg',
        'created_at' => now()->subMinutes(15),
    ]);

    ReportLog::create([
        'report_id' => $report->id,
        'actor_id' => $owner->id,
        'action' => ReportLogAction::Created,
        'from_status' => null,
        'to_status' => ReportStatus::Menunggu,
        'note' => 'Laporan kerusakan dibuat.',
        'created_at' => now()->subHours(2),
    ]);

    ReportLog::create([
        'report_id' => $report->id,
        'actor_id' => $admin->id,
        'action' => ReportLogAction::Assigned,
        'from_status' => ReportStatus::Menunggu,
        'to_status' => ReportStatus::Ditugaskan,
        'note' => 'Ditugaskan ke teknisi AV.',
        'created_at' => now()->subHour(),
    ]);

    ReportLog::create([
        'report_id' => $report->id,
        'actor_id' => $assignedTech->id,
        'action' => ReportLogAction::StatusChanged,
        'from_status' => ReportStatus::Ditugaskan,
        'to_status' => ReportStatus::DalamPerbaikan,
        'note' => 'Sedang memeriksa modul lampu proyektor.',
        'created_at' => now()->subMinutes(30),
    ]);

    // /reports/create still resolves before /reports/{report}
    $this->actingAs($owner)
        ->get('/reports/create')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('reports/create'));

    // Strangers & unassigned technicians -> 403
    $this->actingAs($stranger)->get("/reports/{$report->id}")->assertForbidden();
    $this->actingAs($otherTech)->get("/reports/{$report->id}")->assertForbidden();

    // Watcher -> 200 with COMPLETE reporter PII masking across reporter, logs, and photos
    $this->actingAs($watcher)
        ->get("/reports/{$report->id}")
        ->assertOk()
        ->assertDontSee('Siti Pelapor Rahasia', false)
        ->assertDontSee('siti.secret@kampus.test', false)
        ->assertDontSee('2407788', false)
        ->assertDontSee('081911112222', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/show')
            ->where('permissions.isMaskedWatcher', true)
            ->where('permissions.canCancel', false)
            ->where('permissions.isWatching', true)
            ->where('permissions.canWatch', false)
            ->where('permissions.canUnwatch', true)
            ->where('report.code', 'RR-20261210-0301')
            ->where('report.reporter.name', 'Pelapor Terdaftar')
            ->where('report.reporter.email', null)
            ->where('report.reporter.identity_number', null)
            ->where('report.reporter.phone', null)
            ->where('report.reporter.avatar_url', null)
            ->where('report.assigned_technician.name', 'Teknisi Rudi')
            ->has('photos.before', 1)
            ->where('photos.before.0.url', $beforePhoto->url())
            ->where('photos.before.0.uploader_name', 'Pelapor Terdaftar')
            ->has('photos.inspection', 1)
            ->where('photos.inspection.0.url', $inspectionPhoto->url())
            ->where('photos.inspection.0.uploader_name', 'Teknisi Rudi')
            ->has('photos.after', 1)
            ->where('photos.after.0.url', $afterPhoto->url())
            ->where('photos.after.0.type_label', 'Foto Bukti Selesai')
            ->where('photos.after.0.uploader_name', 'Teknisi Rudi')
            ->has('logs', 3)
            ->where('logs.0.actor_name', 'Pelapor Terdaftar')
            ->where('logs.0.actor_role_label', 'Pelapor')
            ->where('logs.1.actor_name', 'Admin Sarpras Utama')
            ->where('logs.2.actor_name', 'Teknisi Rudi')
        );

    // Owner -> 200 without masking (canCancel false here since status is DalamPerbaikan)
    $this->actingAs($owner)
        ->get("/reports/{$report->id}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/show')
            ->where('permissions.isMaskedWatcher', false)
            ->where('permissions.canCancel', false)
            ->where('report.reporter.name', 'Siti Pelapor Rahasia')
            ->where('report.reporter.email', 'siti.secret@kampus.test')
            ->where('logs.0.actor_name', 'Siti Pelapor Rahasia')
            ->where('photos.before.0.uploader_name', 'Siti Pelapor Rahasia')
        );

    // Assigned Technician -> 200 without watcher masking
    $this->actingAs($assignedTech)
        ->get("/reports/{$report->id}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/show')
            ->where('permissions.isMaskedWatcher', false)
            ->where('permissions.canCancel', false)
            ->where('report.reporter.name', 'Siti Pelapor Rahasia')
        );

    // Admin -> 200 without watcher masking
    $this->actingAs($admin)
        ->get("/reports/{$report->id}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/show')
            ->where('permissions.isMaskedWatcher', false)
            ->where('permissions.canCancel', false)
            ->where('report.reporter.name', 'Siti Pelapor Rahasia')
        );
});

test('pelapor owner can cancel menunggu report, logs cancellation, and restores facility condition only when no other active report exists', function () {
    Carbon::setTestNow(Carbon::create(2026, 12, 10, 14, 15, 0, 'Asia/Jakarta'));

    $owner = User::factory()->pelapor()->create();
    $otherPelapor = User::factory()->pelapor()->create();
    $admin = User::factory()->admin()->create();
    $teknisi = User::factory()->teknisi()->create();

    $soloFacility = Facility::factory()->create([
        'condition_status' => FacilityCondition::Rusak,
        'is_active' => true,
    ]);
    $sharedFacility = Facility::factory()->create([
        'condition_status' => FacilityCondition::Rusak,
        'is_active' => true,
    ]);

    $soloReport = Report::factory()->create([
        'code' => 'RR-20261210-0401',
        'reporter_id' => $owner->id,
        'facility_id' => $soloFacility->id,
        'status' => ReportStatus::Menunggu,
    ]);

    $sharedCancelledTarget = Report::factory()->create([
        'code' => 'RR-20261210-0402',
        'reporter_id' => $owner->id,
        'facility_id' => $sharedFacility->id,
        'status' => ReportStatus::Menunggu,
    ]);

    // Another active report stays on sharedFacility
    Report::factory()->create([
        'code' => 'RR-20261210-0403',
        'reporter_id' => $otherPelapor->id,
        'facility_id' => $sharedFacility->id,
        'status' => ReportStatus::Ditugaskan,
        'assigned_technician_id' => $teknisi->id,
    ]);

    // Non-owner, Admin, and Teknisi get 403
    $this->actingAs($otherPelapor)->post("/reports/{$soloReport->id}/cancel")->assertForbidden();
    $this->actingAs($admin)->post("/reports/{$soloReport->id}/cancel")->assertForbidden();
    $this->actingAs($teknisi)->post("/reports/{$soloReport->id}/cancel")->assertForbidden();

    // Check canCancel is true on Menunggu report detail for owner
    $this->actingAs($owner)
        ->get("/reports/{$soloReport->id}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('permissions.canCancel', true)
        );

    // Note > 500 chars fails validation
    $this->actingAs($owner)
        ->postJson("/reports/{$soloReport->id}/cancel", [
            'note' => str_repeat('a', 501),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('note');

    // Valid cancel on soloFacility restores facility condition to Normal
    $this->actingAs($owner)
        ->post("/reports/{$soloReport->id}/cancel", [
            'note' => 'Sudah menyala kembali setelah sekring direset.',
        ])
        ->assertRedirect(route('reports.show', $soloReport))
        ->assertSessionHas('success', 'Laporan RR-20261210-0401 berhasil dibatalkan.');

    $soloReport->refresh();
    expect($soloReport->status)->toBe(ReportStatus::Dibatalkan);
    expect($soloReport->cancelled_at?->setTimezone('Asia/Jakarta')->format('Y-m-d H:i:s'))
        ->toBe('2026-12-10 14:15:00');
    expect($soloFacility->fresh()?->condition_status)->toBe(FacilityCondition::Normal);

    $cancelLog = ReportLog::query()
        ->where('report_id', $soloReport->id)
        ->where('action', ReportLogAction::Cancelled)
        ->first();
    expect($cancelLog)->not->toBeNull();
    expect($cancelLog?->actor_id)->toBe($owner->id);
    expect($cancelLog?->from_status)->toBe(ReportStatus::Menunggu);
    expect($cancelLog?->to_status)->toBe(ReportStatus::Dibatalkan);
    expect($cancelLog?->note)->toBe('Sudah menyala kembali setelah sekring direset.');

    // Cancelling sharedFacility report with whitespace note normalizes note to null and keeps facility Rusak
    $this->actingAs($owner)
        ->post("/reports/{$sharedCancelledTarget->id}/cancel", [
            'note' => '   ',
        ])
        ->assertRedirect(route('reports.show', $sharedCancelledTarget))
        ->assertSessionHas('success', 'Laporan RR-20261210-0402 berhasil dibatalkan.');

    expect($sharedCancelledTarget->fresh()?->status)->toBe(ReportStatus::Dibatalkan);
    expect($sharedFacility->fresh()?->condition_status)->toBe(FacilityCondition::Rusak);
    expect(
        ReportLog::query()
            ->where('report_id', $sharedCancelledTarget->id)
            ->where('action', ReportLogAction::Cancelled)
            ->first()?->note
    )->toBeNull();
});

test('owner pelapor receives 422 when attempting to cancel non-menunggu reports', function () {
    $owner = User::factory()->pelapor()->create();
    $teknisi = User::factory()->teknisi()->create();

    foreach ([
        ReportStatus::Ditugaskan,
        ReportStatus::DalamPerbaikan,
        ReportStatus::Tertunda,
        ReportStatus::MenungguKonfirmasi,
        ReportStatus::Selesai,
        ReportStatus::Ditolak,
        ReportStatus::Dibatalkan,
    ] as $status) {
        $report = Report::factory()->create([
            'reporter_id' => $owner->id,
            'assigned_technician_id' => $teknisi->id,
            'status' => $status,
        ]);

        $this->actingAs($owner)
            ->postJson("/reports/{$report->id}/cancel", [
                'note' => 'Ingin membatalkan.',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');

        expect($report->fresh()?->status)->toBe($status);
    }
});

test('unwatching from report detail redirects watcher to watched reports list instead of 403 while unwatching from create still redirects back', function () {
    $owner = User::factory()->pelapor()->create();
    $watcher = User::factory()->pelapor()->create();
    $facility = Facility::factory()->create(['is_active' => true]);

    $report = Report::factory()->create([
        'reporter_id' => $owner->id,
        'facility_id' => $facility->id,
        'status' => ReportStatus::Ditugaskan,
    ]);
    $report->watcherUsers()->attach($watcher->id);

    $this->actingAs($watcher)
        ->from(route('reports.show', $report))
        ->delete("/reports/{$report->id}/watch")
        ->assertRedirect(route('reports.index', ['tab' => 'watched']))
        ->assertSessionHas('success', 'Berhenti mengikuti laporan ini.');

    $this->actingAs($watcher)
        ->get(route('reports.show', $report))
        ->assertForbidden();

    // Re-watch and unwatch from /reports/create -> still redirects back cleanly
    $report->watcherUsers()->attach($watcher->id);

    $createUrl = "/reports/create?facility={$facility->id}";

    $this->actingAs($watcher)
        ->from($createUrl)
        ->delete("/reports/{$report->id}/watch")
        ->assertRedirect($createUrl)
        ->assertSessionHas('success', 'Berhenti mengikuti laporan ini.');
});

test('report detail reflects full facility hierarchy status in report.facility.is_active', function () {
    $owner = User::factory()->pelapor()->create();
    $assignedTech = User::factory()->teknisi()->create();
    $admin = User::factory()->admin()->create();

    $activeBuilding = Building::factory()->create(['is_active' => true]);
    $inactiveBuilding = Building::factory()->create(['is_active' => false]);

    $activeRoom = Room::factory()->for($activeBuilding)->create(['is_active' => true]);
    $inactiveRoom = Room::factory()->for($activeBuilding)->create(['is_active' => false]);
    $roomInInactiveBuilding = Room::factory()->for($inactiveBuilding)->create(['is_active' => true]);

    $activeFacility = Facility::factory()->for($activeRoom)->create(['is_active' => true]);
    $inactiveFacility = Facility::factory()->for($activeRoom)->create(['is_active' => false]);
    $facilityInInactiveRoom = Facility::factory()->for($inactiveRoom)->create(['is_active' => true]);
    $facilityInInactiveBuilding = Facility::factory()->for($roomInInactiveBuilding)->create(['is_active' => true]);

    $activeReport = Report::factory()->create([
        'reporter_id' => $owner->id,
        'facility_id' => $activeFacility->id,
        'assigned_technician_id' => $assignedTech->id,
        'status' => ReportStatus::Ditugaskan,
    ]);

    $this->actingAs($owner)
        ->get(route('reports.show', $activeReport))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/show')
            ->where('report.facility.is_active', true)
        );

    foreach ([$inactiveFacility, $facilityInInactiveRoom, $facilityInInactiveBuilding] as $nonActiveFacility) {
        $report = Report::factory()->create([
            'reporter_id' => $owner->id,
            'facility_id' => $nonActiveFacility->id,
            'assigned_technician_id' => $assignedTech->id,
            'status' => ReportStatus::Ditugaskan,
        ]);

        foreach ([$owner, $assignedTech, $admin] as $viewer) {
            $this->actingAs($viewer)
                ->get(route('reports.show', $report))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('reports/show')
                    ->where('report.facility.is_active', false)
                    ->where('permissions.canWatch', false)
                );
        }
    }
});
