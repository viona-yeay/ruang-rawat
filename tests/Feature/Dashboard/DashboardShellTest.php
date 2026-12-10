<?php

use App\Enums\ReportLogAction;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Enums\TechnicianSpecialty;
use App\Models\DamageCategory;
use App\Models\Facility;
use App\Models\Report;
use App\Models\ReportLog;
use App\Models\User;
use Database\Seeders\CampusDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests visiting dashboard are redirected to login', function () {
    $this->get('/dashboard')->assertRedirect('/login');
});

test('home route redirects guests to login and active users to dashboard', function () {
    $this->get('/')->assertRedirect('/login');

    $user = User::factory()->pelapor()->create();

    $this->actingAs($user)
        ->get('/')
        ->assertRedirect('/dashboard');
});

test('dashboard renders role-specific glass bento inertia views with real stats', function () {
    $this->seed(CampusDemoSeeder::class);

    $pelapor = User::where('email', 'pelapor@ruangrawat.test')->firstOrFail();
    $admin = User::where('email', 'admin@ruangrawat.test')->firstOrFail();
    $teknisi = User::where('email', 'budi@ruangrawat.test')->firstOrFail();

    $this->actingAs($pelapor)->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/pelapor')
            ->where('auth.user.role', 'pelapor')
            ->has('stats', fn (Assert $s) => $s
                ->where('total', 2)
                ->where('menunggu', 1)
                ->where('diproses', 1)
                ->where('selesai', 0)
            )
            ->has('recentReports', 2)
            ->has('spotlightReport')
            ->has('watchedReports')
            ->has('popularFacilities')
            ->has('statusSummary')
        );

    $this->actingAs($admin)->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/admin')
            ->where('auth.user.role', 'admin')
            ->has('stats', fn (Assert $s) => $s
                ->where('total', 4)
                ->where('diproses', 2)
                ->where('menunggu_tindakan', 1)
                ->has('kritis_sla')
            )
            ->has('recentReports', 4)
            ->has('technicianCapacity', fn (Assert $cap) => $cap
                ->where('activeTasks', 2)
                ->where('maxSlots', 16)
                ->has('technicians', 4)
                ->has('groups', 3)
                ->where('groups.0.label', 'Elektronik & Listrik')
                ->where('groups.1.label', 'AC, Air & Gedung')
                ->where('groups.2.label', 'Jaringan & Umum')
            )
            ->has('statusBreakdown')
            ->has('urgentReport')
            ->has('trendSeries')
            ->has('flowSeries')
        );

    $this->actingAs($teknisi)->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/teknisi')
            ->where('auth.user.role', 'teknisi')
            ->where('auth.user.specialty', 'elektronik_vending')
            ->has('stats', fn (Assert $s) => $s
                ->where('aktif', 0)
                ->where('perlu_dimulai', 0)
                ->where('tertunda', 0)
                ->where('selesai_bulan_ini', 0)
            )
            ->has('assignedTasks', 0)
            ->where('urgentTask', null)
            ->has('slaPerformance')
            ->has('categoryBreakdown')
            ->has('todayLogs')
            ->has('recentRatings')
        );
});

test('pelapor dashboard isolates personal reports and masks watched report reporters', function () {
    $pelapor = User::factory()->pelapor()->create(['name' => 'Pelapor Utama']);
    $otherPelapor = User::factory()->pelapor()->create(['name' => 'Pelapor Rahasia']);
    $teknisi = User::factory()->teknisi(TechnicianSpecialty::Listrik)->create(['name' => 'Teknisi Listrik']);

    $facilityA = Facility::factory()->create(['name' => 'Panel Listrik A']);
    $facilityB = Facility::factory()->create(['name' => 'Lampu Koridor B']);

    $ownReport = Report::factory()->create([
        'reporter_id' => $pelapor->id,
        'facility_id' => $facilityA->id,
        'assigned_technician_id' => $teknisi->id,
        'status' => ReportStatus::DalamPerbaikan,
        'priority' => ReportPriority::Tinggi,
    ]);

    $otherReport = Report::factory()->create([
        'reporter_id' => $otherPelapor->id,
        'facility_id' => $facilityB->id,
        'status' => ReportStatus::Menunggu,
    ]);
    $otherReport->watcherUsers()->attach($pelapor->id);

    $this->actingAs($pelapor)->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/pelapor')
            ->has('recentReports', 1)
            ->where('recentReports.0.id', $ownReport->id)
            ->where('recentReports.0.assigned_technician_name', 'Teknisi Listrik')
            ->where('spotlightReport.id', $ownReport->id)
            ->has('watchedReports', 1)
            ->where('watchedReports.0.id', $otherReport->id)
            ->where('watchedReports.0.reporter_name', 'Pelapor Terdaftar')
        );
});

test('teknisi dashboard computes assigned tasks, urgent task, and sla metrics exclusively for logged in technician', function () {
    Carbon::setTestNow(Carbon::parse('2026-12-10 10:00:00', 'Asia/Jakarta'));

    try {
        $teknisi = User::factory()->teknisi(TechnicianSpecialty::PendinginAc)->create();
        $otherTeknisi = User::factory()->teknisi(TechnicianSpecialty::Umum)->create();
        $category = DamageCategory::factory()->create(['name' => 'Pendingin Ruangan']);

        $urgentTask = Report::factory()->create([
            'assigned_technician_id' => $teknisi->id,
            'damage_category_id' => $category->id,
            'priority' => ReportPriority::Tinggi,
            'status' => ReportStatus::Ditugaskan,
            'sla_due_at' => now()->addHour(),
        ]);

        $pausedTask = Report::factory()->create([
            'assigned_technician_id' => $teknisi->id,
            'damage_category_id' => $category->id,
            'priority' => ReportPriority::Sedang,
            'status' => ReportStatus::Tertunda,
            'sla_due_at' => now()->addHours(10),
        ]);

        $completedThisMonth = Report::factory()->create([
            'assigned_technician_id' => $teknisi->id,
            'damage_category_id' => $category->id,
            'priority' => ReportPriority::Rendah,
            'status' => ReportStatus::Selesai,
            'sla_due_at' => now()->addHours(12),
            'submitted_at' => now()->subDay(),
            'resolved_at' => now()->subHours(6),
            'rating' => 5,
            'rating_comment' => 'AC kembali dingin dan rapi.',
            'rated_at' => now()->subHours(2),
        ]);

        // Another technician's task must never appear in this technician's queue
        Report::factory()->create([
            'assigned_technician_id' => $otherTeknisi->id,
            'priority' => ReportPriority::Tinggi,
            'status' => ReportStatus::Ditugaskan,
        ]);

        ReportLog::create([
            'report_id' => $urgentTask->id,
            'actor_id' => $teknisi->id,
            'action' => ReportLogAction::StatusChanged,
            'from_status' => ReportStatus::Ditugaskan->value,
            'to_status' => ReportStatus::DalamPerbaikan->value,
            'note' => 'Menuju ruang kelas untuk pengecekan.',
            'created_at' => now()->subMinutes(15),
        ]);

        $this->actingAs($teknisi)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard/teknisi')
                ->has('stats', fn (Assert $s) => $s
                    ->where('aktif', 2)
                    ->where('perlu_dimulai', 1)
                    ->where('tertunda', 1)
                    ->where('selesai_bulan_ini', 1)
                )
                ->has('assignedTasks', 2)
                ->where('assignedTasks.0.id', $urgentTask->id)
                ->where('assignedTasks.1.id', $pausedTask->id)
                ->where('urgentTask.id', $urgentTask->id)
                ->where('slaPerformance.on_time_rate', 100)
                ->where('slaPerformance.average_rating', 5)
                ->has('todayLogs', 1)
                ->has('recentRatings', 1)
                ->where('recentRatings.0.id', $completedThisMonth->id)
            );
    } finally {
        Carbon::setTestNow();
    }
});
