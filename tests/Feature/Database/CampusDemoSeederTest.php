<?php

use App\Enums\FacilityCondition;
use App\Enums\PhotoType;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Enums\TechnicianSpecialty;
use App\Enums\UserRole;
use App\Models\Building;
use App\Models\DailyReportSequence;
use App\Models\DamageCategory;
use App\Models\Facility;
use App\Models\Report;
use App\Models\ReportLog;
use App\Models\ReportPhoto;
use App\Models\ReportWatcher;
use App\Models\Room;
use App\Models\User;
use Database\Seeders\CampusDemoSeeder;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

test('campus demo seeder is idempotent and creates all roles plus vending machine lantai 1', function () {
    $this->seed(CampusDemoSeeder::class);
    $this->seed(CampusDemoSeeder::class);

    expect(User::where('role', UserRole::Admin->value)->count())->toBe(1);
    expect(User::where('role', UserRole::Pelapor->value)->count())->toBeGreaterThanOrEqual(2);
    expect(User::where('role', UserRole::Teknisi->value)->count())->toBe(4);

    $vending = Facility::with('room.building', 'defaultCategory')
        ->where('asset_code', 'VM-GDA-01')
        ->first();

    expect($vending)->not->toBeNull();
    expect($vending->name)->toBe('Vending Machine Gedung A Lantai 1');
    expect($vending->qr_token)->toMatch('/^[0-9a-f-]{36}$/i');
    expect($vending->room->building->code)->toBe('GD-A');
    expect($vending->condition_status)->toBeInstanceOf(FacilityCondition::class);

    expect(Report::count())->toBe(4);
    expect(ReportLog::count())->toBe(4);

    $sequence = DailyReportSequence::find('2026-12-09');
    expect($sequence)->not->toBeNull();
    expect($sequence->last_number)->toBeGreaterThanOrEqual(4);
});

test('report isOverdue respects terminal statuses and sla_due_at', function () {
    $activeOverdue = Report::factory()->create([
        'status' => ReportStatus::DalamPerbaikan,
        'priority' => ReportPriority::Tinggi,
        'sla_due_at' => now()->subHour(),
    ]);
    $completedPastDue = Report::factory()->create([
        'status' => ReportStatus::Selesai,
        'sla_due_at' => now()->subHour(),
        'resolved_at' => now(),
    ]);
    $cancelledPastDue = Report::factory()->create([
        'status' => ReportStatus::Dibatalkan,
        'sla_due_at' => now()->subHour(),
        'cancelled_at' => now(),
    ]);

    expect($activeOverdue->isOverdue())->toBeTrue();
    expect($completedPastDue->isOverdue())->toBeFalse();
    expect($cancelledPastDue->isOverdue())->toBeFalse();
});

test('user helpers check active status, roles, and avatar url', function () {
    $admin = User::factory()->admin()->create([
        'avatar_path' => 'avatars/admin.png',
    ]);
    $inactiveTech = User::factory()->teknisi(TechnicianSpecialty::PendinginAc)->inactive()->create();

    expect($admin->isActive())->toBeTrue();
    expect($admin->hasRole(UserRole::Admin))->toBeTrue();
    expect($admin->hasRole('admin', 'teknisi'))->toBeTrue();
    expect($admin->hasRole(UserRole::Pelapor))->toBeFalse();
    expect($admin->avatarUrl())->toBe(Storage::disk('public')->url('avatars/admin.png'));

    expect($inactiveTech->isActive())->toBeFalse();
    expect($inactiveTech->specialty)->toBe(TechnicianSpecialty::PendinginAc);
    expect($inactiveTech->avatarUrl())->toBeNull();
});

test('facility auto generates qr_token on creation and domain relations resolve', function () {
    $building = Building::factory()->create();
    $room = Room::factory()->create(['building_id' => $building->id]);
    $category = DamageCategory::factory()->create();
    $reporter = User::factory()->pelapor()->create();
    $technician = User::factory()->teknisi(TechnicianSpecialty::Listrik)->create();

    $facility = Facility::create([
        'asset_code' => 'TEST-001',
        'name' => 'Panel Listrik Uji',
        'room_id' => $room->id,
        'default_category_id' => $category->id,
        'condition_status' => FacilityCondition::Normal,
    ]);

    expect($facility->qr_token)->toMatch('/^[0-9a-f-]{36}$/i');
    expect($facility->room->is($room))->toBeTrue();
    expect($facility->room->building->is($building))->toBeTrue();

    $report = Report::factory()->create([
        'reporter_id' => $reporter->id,
        'facility_id' => $facility->id,
        'damage_category_id' => $category->id,
        'assigned_technician_id' => $technician->id,
    ]);

    ReportPhoto::create([
        'report_id' => $report->id,
        'uploaded_by' => $reporter->id,
        'type' => PhotoType::Before,
        'path' => 'reports/before.jpg',
        'original_name' => 'before.jpg',
    ]);

    ReportWatcher::create([
        'report_id' => $report->id,
        'user_id' => $reporter->id,
    ]);

    expect($report->facility->is($facility))->toBeTrue();
    expect($report->reporter->is($reporter))->toBeTrue();
    expect($report->assignedTechnician->is($technician))->toBeTrue();
    expect($report->damageCategory->is($category))->toBeTrue();
    expect($report->photos)->toHaveCount(1);
    expect($report->watchers)->toHaveCount(1);
});

test('database seeder enables model events and generates facility qr tokens', function () {
    $this->seed(DatabaseSeeder::class);

    $vending = Facility::where('asset_code', 'VM-GDA-01')->first();

    expect($vending)->not->toBeNull();
    expect($vending->qr_token)->toMatch('/^[0-9a-f-]{36}$/i');
});

test('user defaults and hasRole handle newly created and partial users safely', function () {
    $createdUser = User::create([
        'name' => 'Pelapor Baru',
        'email' => 'baru@ruangrawat.test',
        'password' => Hash::make('password'),
    ]);

    expect($createdUser->hasRole(UserRole::Pelapor))->toBeTrue();
    expect($createdUser->isActive())->toBeTrue();

    $partialUser = new User;
    $partialUser->role = null;

    expect($partialUser->hasRole(UserRole::Pelapor))->toBeFalse();
});

test('report isOverdue handles unsaved or null sla_due_at and status safely', function () {
    $unsavedReport = new Report;

    expect($unsavedReport->isOverdue())->toBeFalse();

    $reportWithNullStatus = new Report(['sla_due_at' => now()->subHour()]);
    $reportWithNullStatus->status = null;

    expect($reportWithNullStatus->isOverdue())->toBeFalse();
});
