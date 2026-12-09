<?php

use App\Enums\FacilityCondition;
use App\Enums\PhotoType;
use App\Enums\ReportLogAction;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Enums\TechnicianSpecialty;
use App\Enums\UserRole;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;

uses(RefreshDatabase::class);

test('all eleven core tables and expected columns exist without sql enum columns', function () {
    $expectedTables = [
        'users' => ['role', 'identity_number', 'phone', 'specialty', 'avatar_path', 'is_active'],
        'buildings' => ['id', 'code', 'name', 'floors_count', 'description', 'is_active'],
        'rooms' => ['id', 'building_id', 'name', 'floor', 'is_active'],
        'damage_categories' => ['id', 'name', 'slug', 'icon', 'is_active'],
        'facilities' => ['id', 'asset_code', 'name', 'room_id', 'default_category_id', 'qr_token', 'condition_status', 'notes', 'is_active'],
        'daily_report_sequences' => ['report_date', 'last_number', 'updated_at'],
        'reports' => ['id', 'code', 'reporter_id', 'facility_id', 'damage_category_id', 'assigned_technician_id', 'location_detail', 'priority', 'status', 'description', 'rejection_reason', 'resolution_note', 'invalid_flagged_at', 'invalid_flag_note', 'sla_due_at', 'assigned_at', 'started_at', 'submitted_at', 'resolved_at', 'rejected_at', 'cancelled_at', 'rating', 'rating_comment', 'rated_at'],
        'report_logs' => ['id', 'report_id', 'actor_id', 'action', 'from_status', 'to_status', 'note', 'metadata', 'created_at'],
        'report_photos' => ['id', 'report_id', 'uploaded_by', 'type', 'path', 'original_name', 'created_at'],
        'report_watchers' => ['id', 'report_id', 'user_id', 'created_at'],
        'notifications' => ['id', 'type', 'notifiable_type', 'notifiable_id', 'data', 'read_at'],
    ];

    foreach ($expectedTables as $table => $columns) {
        expect(Schema::hasTable($table))->toBeTrue("Missing table {$table}");
        expect(Schema::hasColumns($table, $columns))->toBeTrue("Missing columns on {$table}");
    }

    foreach (glob(database_path('migrations/*.php')) as $migrationFile) {
        $content = file_get_contents($migrationFile);
        expect($content)->not->toContain('->enum(');
    }
});

test('backed enums expose exact spec values, sla hours, terminal flags, and specialty groups', function () {
    expect(array_column(UserRole::cases(), 'value'))->toBe(['pelapor', 'admin', 'teknisi']);
    expect(array_column(ReportStatus::cases(), 'value'))->toBe([
        'menunggu', 'ditugaskan', 'dalam_perbaikan', 'tertunda',
        'menunggu_konfirmasi', 'selesai', 'ditolak', 'dibatalkan',
    ]);
    expect(ReportPriority::Tinggi->slaHours())->toBe(4);
    expect(ReportPriority::Sedang->slaHours())->toBe(24);
    expect(ReportPriority::Rendah->slaHours())->toBe(72);

    expect(ReportStatus::Selesai->isTerminal())->toBeTrue();
    expect(ReportStatus::Ditolak->isTerminal())->toBeTrue();
    expect(ReportStatus::Dibatalkan->isTerminal())->toBeTrue();
    expect(ReportStatus::DalamPerbaikan->isTerminal())->toBeFalse();

    expect(TechnicianSpecialty::ElektronikVending->dashboardGroup())->toBe('Elektronik & Listrik');
    expect(TechnicianSpecialty::Listrik->dashboardGroup())->toBe('Elektronik & Listrik');
    expect(TechnicianSpecialty::PendinginAc->dashboardGroup())->toBe('AC, Air & Gedung');
    expect(TechnicianSpecialty::SanitasiAir->dashboardGroup())->toBe('AC, Air & Gedung');
    expect(TechnicianSpecialty::FurniturBangunan->dashboardGroup())->toBe('AC, Air & Gedung');
    expect(TechnicianSpecialty::JaringanWifi->dashboardGroup())->toBe('Jaringan & Umum');
    expect(TechnicianSpecialty::Umum->dashboardGroup())->toBe('Jaringan & Umum');

    expect(array_column(FacilityCondition::cases(), 'value'))->toBe(['normal', 'rusak', 'dalam_perbaikan']);
    expect(array_column(PhotoType::cases(), 'value'))->toBe(['before', 'after', 'inspection']);
    expect(count(ReportLogAction::cases()))->toBe(13);
});
