<?php

use App\Enums\ReportStatus;
use App\Enums\TechnicianSpecialty;
use App\Enums\UserRole;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login and non-admins receive 403 on technician and user management routes', function () {
    $teknisi = User::factory()->teknisi()->create();
    $pelapor = User::factory()->pelapor()->create();
    $admin = User::factory()->admin()->create();

    $guestRoutes = [
        ['GET', '/admin/technicians'],
        ['POST', '/admin/technicians'],
        ['PATCH', "/admin/technicians/{$teknisi->id}"],
        ['GET', '/admin/users'],
        ['POST', '/admin/users'],
        ['PATCH', "/admin/users/{$pelapor->id}"],
    ];

    foreach ($guestRoutes as [$method, $uri]) {
        $this->call($method, $uri)
            ->assertRedirect('/login')
            ->assertSessionMissing('error');
    }

    expect(Gate::forUser($admin)->allows('viewAny', User::class))->toBeTrue();
    expect(Gate::forUser($pelapor)->allows('viewAny', User::class))->toBeFalse();
    expect(Gate::forUser($teknisi)->allows('viewAny', User::class))->toBeFalse();

    foreach ([$pelapor, $teknisi] as $nonAdmin) {
        $this->actingAs($nonAdmin)->get('/admin/technicians')->assertForbidden();
        $this->actingAs($nonAdmin)->post('/admin/technicians', [
            'name' => 'Teknisi Baru',
            'email' => 'teknisi.baru@kampus.test',
            'specialty' => TechnicianSpecialty::Listrik->value,
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ])->assertForbidden();
        $this->actingAs($nonAdmin)->patch("/admin/technicians/{$teknisi->id}", [
            'name' => 'Teknisi Edit',
        ])->assertForbidden();

        $this->actingAs($nonAdmin)->get('/admin/users')->assertForbidden();
        $this->actingAs($nonAdmin)->post('/admin/users', [
            'name' => 'User Baru',
            'email' => 'user.baru@kampus.test',
            'role' => UserRole::Pelapor->value,
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ])->assertForbidden();
        $this->actingAs($nonAdmin)->patch("/admin/users/{$pelapor->id}", [
            'name' => 'User Edit',
        ])->assertForbidden();
    }

    // Technician-only update endpoint rejects non-technician targets cleanly with 404
    $this->actingAs($admin)
        ->patch("/admin/technicians/{$pelapor->id}", ['is_active' => false])
        ->assertNotFound();
});

test('admin can list and filter technicians with preset specialties and active task counts', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->pelapor()->create(['name' => 'Budi Pelapor']);

    $techVending = User::factory()->teknisi(TechnicianSpecialty::ElektronikVending)->create([
        'name' => 'Raka Pratama',
        'email' => 'raka@kampus.test',
        'identity_number' => 'TEK-001',
        'phone' => '081200001111',
        'is_active' => true,
    ]);

    $techAcInactive = User::factory()->teknisi(TechnicianSpecialty::PendinginAc)->inactive()->create([
        'name' => 'Surya AC',
        'email' => 'surya@kampus.test',
        'is_active' => false,
    ]);

    // Active assigned reports (2) + terminal assigned reports (2) + reported-only report (1)
    Report::factory()->create([
        'assigned_technician_id' => $techVending->id,
        'status' => ReportStatus::Ditugaskan,
    ]);
    Report::factory()->create([
        'assigned_technician_id' => $techVending->id,
        'status' => ReportStatus::MenungguKonfirmasi,
    ]);
    Report::factory()->create([
        'assigned_technician_id' => $techVending->id,
        'status' => ReportStatus::Selesai,
    ]);
    Report::factory()->create([
        'assigned_technician_id' => $techVending->id,
        'status' => ReportStatus::Dibatalkan,
    ]);
    Report::factory()->create([
        'reporter_id' => $techVending->id,
        'assigned_technician_id' => null,
        'status' => ReportStatus::Menunggu,
    ]);

    $this->actingAs($admin)
        ->get('/admin/technicians')
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/technicians')
            ->has('technicians', 2)
            ->has('specialties', 7)
            ->where('summary.total', 2)
            ->where('summary.active', 1)
            ->where('summary.inactive', 1)
            ->where('technicians.0.id', $techVending->id)
            ->where('technicians.0.specialty', TechnicianSpecialty::ElektronikVending->value)
            ->where('technicians.0.specialty_label', TechnicianSpecialty::ElektronikVending->label())
            ->where('technicians.0.dashboard_group', TechnicianSpecialty::ElektronikVending->dashboardGroup())
            ->where('technicians.0.active_tasks_count', 2)
            ->where('technicians.1.id', $techAcInactive->id)
            ->where('technicians.1.active_tasks_count', 0)
        );

    $this->actingAs($admin)
        ->get('/admin/technicians?q=Raka&specialty=elektronik_vending&status=active')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/technicians')
            ->has('technicians', 1)
            ->where('technicians.0.id', $techVending->id)
            ->where('filters.q', 'Raka')
            ->where('filters.specialty', 'elektronik_vending')
            ->where('filters.status', 'active')
        );
});

test('admin can create and update technicians with normalized lowercase email, specialty validation, and optional password', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->post('/admin/technicians', [
            'name' => '  Andi Elektronik  ',
            'email' => '  Andi.Vending@Kampus.Test  ',
            'identity_number' => ' NIP-404 ',
            'phone' => ' 081344556677 ',
            'specialty' => TechnicianSpecialty::ElektronikVending->value,
            'password' => 'Teknisi123!',
            'password_confirmation' => 'Teknisi123!',
            'is_active' => true,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $tech = User::where('email', 'andi.vending@kampus.test')->firstOrFail();

    expect($tech->name)->toBe('Andi Elektronik');
    expect($tech->email)->toBe('andi.vending@kampus.test');
    expect($tech->role)->toBe(UserRole::Teknisi);
    expect($tech->specialty)->toBe(TechnicianSpecialty::ElektronikVending);
    expect($tech->identity_number)->toBe('NIP-404');
    expect($tech->phone)->toBe('081344556677');
    expect($tech->is_active)->toBeTrue();
    expect(Hash::check('Teknisi123!', $tech->password))->toBeTrue();

    // Case-differing duplicate email, invalid specialty, strict boolean check, and password mismatch fail cleanly
    $this->actingAs($admin)
        ->post('/admin/technicians', [
            'name' => 'Duplikat',
            'email' => 'ANDI.VENDING@KAMPUS.TEST',
            'specialty' => 'spesialisasi_ngawur',
            'password' => 'Teknisi123!',
            'password_confirmation' => 'TidakCocok',
            'is_active' => 'bukan-boolean',
        ])
        ->assertSessionHasErrors(['email', 'specialty', 'password', 'is_active']);

    // Update without changing password keeps original password hash
    $this->actingAs($admin)
        ->patch("/admin/technicians/{$tech->id}", [
            'name' => 'Andi Listrik',
            'email' => 'Andi.Vending@Kampus.Test',
            'identity_number' => '',
            'phone' => '081900009999',
            'specialty' => TechnicianSpecialty::Listrik->value,
            'password' => '',
            'password_confirmation' => '',
            'is_active' => true,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $tech->refresh();
    expect($tech->name)->toBe('Andi Listrik');
    expect($tech->specialty)->toBe(TechnicianSpecialty::Listrik);
    expect($tech->identity_number)->toBeNull();
    expect($tech->phone)->toBe('081900009999');
    expect(Hash::check('Teknisi123!', $tech->password))->toBeTrue();

    // Update with new password hashes the new password
    $this->actingAs($admin)
        ->patch("/admin/technicians/{$tech->id}", [
            'password' => 'TeknisiBaru456!',
            'password_confirmation' => 'TeknisiBaru456!',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(Hash::check('TeknisiBaru456!', $tech->fresh()->password))->toBeTrue();

    // Updating technician with another user's case-differing email or invalid boolean fails cleanly
    $otherTech = User::factory()->teknisi()->create(['email' => 'rekan@kampus.test']);
    $this->actingAs($admin)
        ->patch("/admin/technicians/{$tech->id}", [
            'email' => 'REKAN@KAMPUS.TEST',
            'is_active' => 'bukan-boolean',
        ])
        ->assertSessionHasErrors(['email', 'is_active']);
    expect($tech->fresh()->email)->toBe('andi.vending@kampus.test');
    expect($otherTech->fresh()->email)->toBe('rekan@kampus.test');
});

test('admin can list, filter, create admin and pelapor users, reject duplicate emails, and clear specialty on non-technicians', function () {
    $admin = User::factory()->admin()->create(['name' => 'Admin Utama']);
    $pelapor = User::factory()->pelapor()->create(['name' => 'Citra Mahasiswa']);
    $teknisi = User::factory()->teknisi(TechnicianSpecialty::JaringanWifi)->create(['name' => 'Doni Jaringan']);

    $this->actingAs($admin)
        ->get('/admin/users?role=admin&status=active&q=Utama')
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/users')
            ->has('users', 1)
            ->where('users.0.id', $admin->id)
            ->where('filters.role', 'admin')
            ->where('filters.status', 'active')
            ->where('filters.q', 'Utama')
        );

    // Creating a new admin ignores any submitted specialty and normalizes email
    $this->actingAs($admin)
        ->post('/admin/users', [
            'name' => 'Admin Sarpras Dua',
            'email' => 'Admin.Dua@Kampus.Test',
            'identity_number' => 'ADM-02',
            'phone' => '081111222333',
            'role' => UserRole::Admin->value,
            'specialty' => TechnicianSpecialty::Listrik->value,
            'password' => 'AdminBaru123!',
            'password_confirmation' => 'AdminBaru123!',
            'is_active' => true,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $newAdmin = User::where('email', 'admin.dua@kampus.test')->firstOrFail();
    expect($newAdmin->role)->toBe(UserRole::Admin);
    expect($newAdmin->specialty)->toBeNull();
    expect($newAdmin->is_active)->toBeTrue();

    // Case-differing duplicate email fails
    $this->actingAs($admin)
        ->post('/admin/users', [
            'name' => 'Admin Duplikat',
            'email' => 'ADMIN.DUA@KAMPUS.TEST',
            'role' => UserRole::Pelapor->value,
            'password' => 'AdminBaru123!',
            'password_confirmation' => 'AdminBaru123!',
            'is_active' => true,
        ])
        ->assertSessionHasErrors('email');

    // Promoting pelapor to teknisi requires a valid specialty
    $this->actingAs($admin)
        ->patch("/admin/users/{$pelapor->id}", [
            'role' => UserRole::Teknisi->value,
        ])
        ->assertSessionHasErrors('specialty');

    // Demoting technician with 0 active tasks to pelapor succeeds and clears specialty to null
    $this->actingAs($admin)
        ->patch("/admin/users/{$teknisi->id}", [
            'name' => 'Doni Staf',
            'email' => $teknisi->email,
            'role' => UserRole::Pelapor->value,
            'specialty' => TechnicianSpecialty::JaringanWifi->value,
            'is_active' => true,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $teknisi->refresh();
    expect($teknisi->role)->toBe(UserRole::Pelapor);
    expect($teknisi->specialty)->toBeNull();
});

test('admin cannot deactivate or change role on own logged-in account (403) while allowed to update own name', function () {
    $admin = User::factory()->admin()->create([
        'name' => 'Admin Aktif',
        'is_active' => true,
    ]);

    $this->actingAs($admin)
        ->patch("/admin/users/{$admin->id}", [
            'name' => 'Admin Aktif',
            'email' => $admin->email,
            'role' => UserRole::Admin->value,
            'is_active' => false,
        ])
        ->assertForbidden();

    expect($admin->fresh()->is_active)->toBeTrue();

    $this->actingAs($admin)
        ->patch("/admin/users/{$admin->id}", [
            'name' => 'Admin Aktif',
            'email' => $admin->email,
            'role' => UserRole::Pelapor->value,
            'is_active' => true,
        ])
        ->assertForbidden();

    expect($admin->fresh()->role)->toBe(UserRole::Admin);

    $this->actingAs($admin)
        ->patch("/admin/users/{$admin->id}", [
            'name' => 'Admin Diperbarui',
            'email' => $admin->email,
            'role' => UserRole::Admin->value,
            'is_active' => true,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($admin->fresh()->name)->toBe('Admin Diperbarui');
});

test('deactivating or demoting technician with active assigned reports fails with 422 containing count and reports link until tasks become terminal', function () {
    $admin = User::factory()->admin()->create();
    $teknisi = User::factory()->teknisi(TechnicianSpecialty::PendinginAc)->create([
        'is_active' => true,
    ]);

    $activeReportOne = Report::factory()->create([
        'assigned_technician_id' => $teknisi->id,
        'status' => ReportStatus::Menunggu,
    ]);
    $activeReportTwo = Report::factory()->create([
        'assigned_technician_id' => $teknisi->id,
        'status' => ReportStatus::Ditugaskan,
    ]);
    $activeReportThree = Report::factory()->create([
        'assigned_technician_id' => $teknisi->id,
        'status' => ReportStatus::DalamPerbaikan,
    ]);
    $activeReportFour = Report::factory()->create([
        'assigned_technician_id' => $teknisi->id,
        'status' => ReportStatus::Tertunda,
    ]);
    $activeReportFive = Report::factory()->create([
        'assigned_technician_id' => $teknisi->id,
        'status' => ReportStatus::MenungguKonfirmasi,
    ]);
    // Reports only created by the technician (not assigned_technician_id) must NOT count
    Report::factory()->create([
        'reporter_id' => $teknisi->id,
        'assigned_technician_id' => null,
        'status' => ReportStatus::Menunggu,
    ]);
    $expectedLink = "/reports?technician_id={$teknisi->id}";

    // Deactivating via technician endpoint returns 422 JSON with count and link
    $deactivateJsonResponse = $this->actingAs($admin)
        ->patchJson("/admin/technicians/{$teknisi->id}", [
            'is_active' => false,
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('is_active');

    $deactivateMessage = (string) $deactivateJsonResponse->json('errors.is_active.0');
    expect($deactivateMessage)->toContain('5');
    expect($deactivateMessage)->toContain($expectedLink);
    expect($teknisi->fresh()->is_active)->toBeTrue();

    // Deactivating via web Inertia endpoint also returns session errors containing count and link
    $this->actingAs($admin)
        ->patch("/admin/users/{$teknisi->id}", [
            'is_active' => false,
        ])
        ->assertSessionHasErrors('is_active');

    $sessionDeactivateError = (string) session('errors')?->first('is_active');
    expect($sessionDeactivateError)->toContain('5');
    expect($sessionDeactivateError)->toContain($expectedLink);
    expect($teknisi->fresh()->is_active)->toBeTrue();

    // Demoting technician away from teknisi role returns 422 with count and link
    $demoteJsonResponse = $this->actingAs($admin)
        ->patchJson("/admin/users/{$teknisi->id}", [
            'role' => UserRole::Pelapor->value,
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('role');

    $demoteMessage = (string) $demoteJsonResponse->json('errors.role.0');
    expect($demoteMessage)->toContain('5');
    expect($demoteMessage)->toContain($expectedLink);
    expect($teknisi->fresh()->role)->toBe(UserRole::Teknisi);

    // Move all 5 active assigned reports to terminal statuses
    $activeReportOne->update(['status' => ReportStatus::Selesai]);
    $activeReportTwo->update(['status' => ReportStatus::Selesai]);
    $activeReportThree->update(['status' => ReportStatus::Ditolak]);
    $activeReportFour->update(['status' => ReportStatus::Dibatalkan]);
    $activeReportFive->update(['status' => ReportStatus::Selesai]);

    // Deactivation now succeeds
    $this->actingAs($admin)
        ->patch("/admin/technicians/{$teknisi->id}", [
            'is_active' => false,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($teknisi->fresh()->is_active)->toBeFalse();

    // Demoting to pelapor now succeeds and clears specialty
    $this->actingAs($admin)
        ->patch("/admin/users/{$teknisi->id}", [
            'role' => UserRole::Pelapor->value,
            'is_active' => false,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $teknisi->refresh();
    expect($teknisi->role)->toBe(UserRole::Pelapor);
    expect($teknisi->specialty)->toBeNull();
    expect($teknisi->is_active)->toBeFalse();
});

test('admin can toggle active status and partially update legacy technician with null specialty via admin users endpoint', function () {
    $admin = User::factory()->admin()->create();
    $legacyTech = User::factory()->teknisi()->create([
        'name' => 'Teknisi Lama',
        'specialty' => null,
        'is_active' => true,
    ]);

    expect($legacyTech->specialty)->toBeNull();

    // Partial status toggle on null-specialty technician with 0 active tasks succeeds
    $this->actingAs($admin)
        ->patch("/admin/users/{$legacyTech->id}", [
            'is_active' => false,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($legacyTech->fresh()->is_active)->toBeFalse();
    expect($legacyTech->fresh()->specialty)->toBeNull();

    // Reactivating and partial name update without specialty also succeed
    $this->actingAs($admin)
        ->patch("/admin/users/{$legacyTech->id}", [
            'is_active' => true,
            'name' => 'Teknisi Lama Aktif',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($legacyTech->fresh()->is_active)->toBeTrue();
    expect($legacyTech->fresh()->name)->toBe('Teknisi Lama Aktif');

    // Explicit empty specialty still fails validation when updating a technician
    $this->actingAs($admin)
        ->patch("/admin/users/{$legacyTech->id}", [
            'specialty' => '',
        ])
        ->assertSessionHasErrors('specialty');

    // Active task guard still blocks deactivation with is_active error (not specialty error)
    Report::factory()->create([
        'assigned_technician_id' => $legacyTech->id,
        'status' => ReportStatus::Ditugaskan,
    ]);

    $this->actingAs($admin)
        ->patchJson("/admin/users/{$legacyTech->id}", [
            'is_active' => false,
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('is_active')
        ->assertJsonMissingValidationErrors('specialty');

    expect($legacyTech->fresh()->is_active)->toBeTrue();
});
