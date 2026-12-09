<?php

use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Models\Facility;
use App\Models\Report;
use App\Models\User;
use App\Policies\MasterDataPolicy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Contracts\CreatesNewUsers;

uses(RefreshDatabase::class);

beforeEach(function () {
    Route::middleware(['web', 'auth', 'active', 'role:admin'])
        ->get('/_test/admin-only', fn () => 'ok');
});

test('self registration forces pelapor role and active status even when escalated fields are submitted', function () {
    $response = $this->post('/register', [
        'name' => 'Mahasiswa Baru',
        'email' => 'mhs@kampus.test',
        'identity_number' => '2401001',
        'phone' => '08123456789',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'role' => 'admin',
        'is_active' => false,
        'specialty' => 'listrik',
    ]);

    $response->assertRedirect('/dashboard');
    $user = User::where('email', 'mhs@kampus.test')->firstOrFail();
    expect($user->role)->toBe(UserRole::Pelapor);
    expect($user->is_active)->toBeTrue();
    expect($user->specialty)->toBeNull();
    expect($user->identity_number)->toBe('2401001');
    expect($user->phone)->toBe('08123456789');
});

test('inactive user cannot log in and active session is invalidated when deactivated mid-session', function () {
    $inactive = User::factory()->inactive()->create(['password' => 'Password123!']);

    $this->post('/login', ['email' => $inactive->email, 'password' => 'wrong-password'])
        ->assertSessionHasErrors('email');
    expect(session('errors')?->first('email'))->not->toContain('dinonaktifkan');
    $this->assertGuest();

    $this->post('/login', ['email' => $inactive->email, 'password' => 'Password123!'])
        ->assertSessionHasErrors('email');
    expect(session('errors')?->first('email'))
        ->toBe('Akun Anda sedang dinonaktifkan. Hubungi Admin Sarpras.');
    $this->assertGuest();

    $active = User::factory()->pelapor()->create(['password' => 'Password123!']);
    $this->post('/login', ['email' => $active->email, 'password' => 'Password123!'])
        ->assertRedirect('/dashboard');
    $this->get('/dashboard')->assertOk();

    $active->forceFill(['is_active' => false])->save();
    $this->get('/dashboard')
        ->assertRedirect('/login')
        ->assertSessionHas('error', 'Akun Anda sedang dinonaktifkan. Hubungi Admin Sarpras.');
    $this->assertGuest();
});

test('role middleware forbids cross-role access with 403 and preserves intended url across login', function () {
    $pelapor = User::factory()->pelapor()->create(['password' => 'Password123!']);
    $admin = User::factory()->admin()->create();

    $this->actingAs($pelapor)->get('/_test/admin-only')->assertForbidden();
    $this->actingAs($admin)->get('/_test/admin-only')->assertOk();

    auth()->logout();
    $this->get('/profile')->assertRedirect('/login');

    $this->post('/login', ['email' => $pelapor->email, 'password' => 'Password123!'])
        ->assertRedirect('/profile');
});

test('report policy enforces owner, watcher, assigned technician, and admin visibility boundaries', function () {
    $owner = User::factory()->pelapor()->create();
    $watcher = User::factory()->pelapor()->create();
    $stranger = User::factory()->pelapor()->create();
    $assignedTech = User::factory()->teknisi()->create();
    $otherTech = User::factory()->teknisi()->create();
    $admin = User::factory()->admin()->create();

    $report = Report::factory()->create([
        'reporter_id' => $owner->id,
        'assigned_technician_id' => $assignedTech->id,
        'status' => ReportStatus::Ditugaskan,
    ]);
    $report->watcherUsers()->attach($watcher->id);

    expect($owner->can('view', $report))->toBeTrue();
    expect($watcher->can('view', $report))->toBeTrue();
    expect($assignedTech->can('view', $report))->toBeTrue();
    expect($admin->can('view', $report))->toBeTrue();
    expect($stranger->can('view', $report))->toBeFalse();
    expect($otherTech->can('view', $report))->toBeFalse();
});

test('policies enforce cancel, facility, master data, and user management rules', function () {
    $pelapor = User::factory()->pelapor()->create();
    $otherPelapor = User::factory()->pelapor()->create();
    $teknisi = User::factory()->teknisi()->create();
    $admin = User::factory()->admin()->create();
    $inactive = User::factory()->inactive()->create();

    $pendingReport = Report::factory()->create([
        'reporter_id' => $pelapor->id,
        'status' => ReportStatus::Menunggu,
    ]);
    $assignedReport = Report::factory()->create([
        'reporter_id' => $pelapor->id,
        'status' => ReportStatus::Ditugaskan,
    ]);

    expect($pelapor->can('cancel', $pendingReport))->toBeTrue();
    expect($pelapor->can('cancel', $assignedReport))->toBeFalse();
    expect($otherPelapor->can('cancel', $pendingReport))->toBeFalse();
    expect($admin->can('cancel', $pendingReport))->toBeFalse();
    expect($teknisi->can('cancel', $pendingReport))->toBeFalse();

    $facility = Facility::factory()->create();
    expect($pelapor->can('view', $facility))->toBeTrue();
    expect($teknisi->can('view', $facility))->toBeTrue();
    expect($admin->can('view', $facility))->toBeTrue();
    expect($inactive->can('view', $facility))->toBeFalse();

    $masterDataPolicy = new MasterDataPolicy;
    expect($masterDataPolicy->viewAny($admin))->toBeTrue();
    expect($masterDataPolicy->manage($admin))->toBeTrue();
    expect($masterDataPolicy->viewAny($pelapor))->toBeFalse();
    expect($masterDataPolicy->manage($teknisi))->toBeFalse();

    expect($admin->can('deactivate', $pelapor))->toBeTrue();
    expect($admin->can('updateRole', $pelapor))->toBeTrue();
    expect($admin->can('deactivate', $admin))->toBeFalse();
    expect($admin->can('updateRole', $admin))->toBeFalse();
    expect($pelapor->can('deactivate', $teknisi))->toBeFalse();
    expect($teknisi->can('updateRole', $pelapor))->toBeFalse();
});

test('inertia shared props expose null-safe user metadata, unread notifications count, and flash messages', function () {
    $this->get('/login')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.user', null)
            ->where('unreadNotificationsCount', 0)
            ->where('flash.success', null)
            ->where('flash.error', null)
        );

    $teknisi = User::factory()->teknisi()->create([
        'identity_number' => 'NIP-1029',
        'phone' => '081122334455',
    ]);

    DatabaseNotification::create([
        'id' => (string) Str::uuid(),
        'type' => 'App\\Notifications\\ReportAssignedNotification',
        'notifiable_type' => User::class,
        'notifiable_id' => $teknisi->id,
        'data' => ['message' => 'Laporan baru ditugaskan'],
    ]);

    $this->actingAs($teknisi)
        ->withSession(['success' => 'Berhasil disimpan'])
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.user.id', $teknisi->id)
            ->where('auth.user.name', $teknisi->name)
            ->where('auth.user.email', $teknisi->email)
            ->where('auth.user.role', 'teknisi')
            ->where('auth.user.role_label', 'Teknisi')
            ->where('auth.user.identity_number', 'NIP-1029')
            ->where('auth.user.phone', '081122334455')
            ->where('auth.user.specialty', $teknisi->specialty?->value)
            ->where('auth.user.specialty_label', $teknisi->specialty?->label())
            ->where('auth.user.avatar_url', null)
            ->where('auth.user.is_active', true)
            ->where('unreadNotificationsCount', 1)
            ->where('flash.success', 'Berhasil disimpan')
            ->where('flash.error', null)
        );
});

test('reverb channels authorize user, admin, and report visibility boundaries', function () {
    $owner = User::factory()->pelapor()->create();
    $watcher = User::factory()->pelapor()->create();
    $stranger = User::factory()->pelapor()->create();
    $assignedTech = User::factory()->teknisi()->create();
    $admin = User::factory()->admin()->create();
    $inactiveAdmin = User::factory()->admin()->inactive()->create();

    $report = Report::factory()->create([
        'reporter_id' => $owner->id,
        'assigned_technician_id' => $assignedTech->id,
    ]);
    $report->watcherUsers()->attach($watcher->id);

    $channels = Broadcast::getChannels();

    expect($channels->has('App.Models.User.{id}'))->toBeTrue();
    expect($channels->has('admin.reports'))->toBeTrue();
    expect($channels->has('report.{reportId}'))->toBeTrue();

    $userChannel = $channels->get('App.Models.User.{id}');
    expect($userChannel($owner, $owner->id))->toBeTrue();
    expect($userChannel($owner, $stranger->id))->toBeFalse();
    expect($userChannel($inactiveAdmin, $inactiveAdmin->id))->toBeFalse();

    $adminChannel = $channels->get('admin.reports');
    expect($adminChannel($admin))->toBeTrue();
    expect($adminChannel($owner))->toBeFalse();
    expect($adminChannel($assignedTech))->toBeFalse();
    expect($adminChannel($inactiveAdmin))->toBeFalse();

    $reportChannel = $channels->get('report.{reportId}');
    expect($reportChannel($owner, $report->id))->toBeTrue();
    expect($reportChannel($watcher, $report->id))->toBeTrue();
    expect($reportChannel($assignedTech, $report->id))->toBeTrue();
    expect($reportChannel($admin, $report->id))->toBeTrue();
    expect($reportChannel($stranger, $report->id))->toBeFalse();
    expect($reportChannel($inactiveAdmin, $report->id))->toBeFalse();
    expect($reportChannel($admin, 999999))->toBeFalse();
});

test('deactivated user is logged out when requesting or updating settings profile', function () {
    $user = User::factory()->pelapor()->create(['password' => 'Password123!']);

    $this->post('/login', ['email' => $user->email, 'password' => 'Password123!'])
        ->assertRedirect('/dashboard');

    $user->forceFill(['is_active' => false])->save();

    $this->get('/settings/profile')
        ->assertRedirect('/login')
        ->assertSessionHas('error', 'Akun Anda sedang dinonaktifkan. Hubungi Admin Sarpras.');
    $this->assertGuest();

    $secondUser = User::factory()->pelapor()->create(['password' => 'Password123!']);
    $this->post('/login', ['email' => $secondUser->email, 'password' => 'Password123!'])
        ->assertRedirect('/dashboard');

    $secondUser->forceFill(['is_active' => false])->save();

    $this->patch('/settings/profile', [
        'name' => 'Nama Diubah',
        'email' => $secondUser->email,
    ])
        ->assertRedirect('/login')
        ->assertSessionHas('error', 'Akun Anda sedang dinonaktifkan. Hubungi Admin Sarpras.');
    $this->assertGuest();
    expect($secondUser->fresh()->name)->not->toBe('Nama Diubah');
});

test('registration normalizes mixed-case email, allows mixed-case login, and rejects case-differing duplicates', function () {
    $this->post('/register', [
        'name' => 'Mahasiswa Mixed Case',
        'email' => 'Mahasiswa@Kampus.Test',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
    ])->assertRedirect('/dashboard');

    $user = User::where('email', 'mahasiswa@kampus.test')->first();
    expect($user)->not->toBeNull();
    expect($user?->email)->toBe('mahasiswa@kampus.test');

    $this->post('/logout')->assertRedirect('/');
    $this->assertGuest();

    $this->post('/login', [
        'email' => 'mAhAsIsWa@kAmPuS.tEsT',
        'password' => 'Password123!',
    ])->assertRedirect('/dashboard');
    $this->assertAuthenticatedAs($user);

    $this->post('/logout')->assertRedirect('/');

    $this->post('/register', [
        'name' => 'Duplikat Kapital',
        'email' => 'MAHASISWA@KAMPUS.TEST',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
    ])->assertSessionHasErrors('email');

    $directUser = app(CreatesNewUsers::class)->create([
        'name' => 'Direct Creator',
        'email' => 'Direct.Mixed@Kampus.Test',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
    ]);
    expect($directUser->email)->toBe('direct.mixed@kampus.test');

    expect(fn () => app(CreatesNewUsers::class)->create([
        'name' => 'Direct Duplicate',
        'email' => 'DIRECT.MIXED@KAMPUS.TEST',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
    ]))->toThrow(ValidationException::class);
});
