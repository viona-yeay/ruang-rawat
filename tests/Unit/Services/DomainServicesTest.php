<?php

use App\Enums\FacilityCondition;
use App\Enums\ReportStatus;
use App\Models\DailyReportSequence;
use App\Models\Facility;
use App\Models\Report;
use App\Services\FacilityConditionService;
use App\Services\ReportCodeGenerator;
use Carbon\Carbon;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

test('facility condition service returns normal when facility has no active reports', function () {
    $facility = Facility::factory()->create([
        'condition_status' => FacilityCondition::Rusak,
    ]);

    $service = app(FacilityConditionService::class);
    $result = $service->sync($facility);

    expect($result)->toBe(FacilityCondition::Normal);
    expect($facility->fresh()->condition_status)->toBe(FacilityCondition::Normal);
});

test('facility condition service sets rusak for menunggu, ditugaskan, and menunggu konfirmasi reports', function (ReportStatus $status) {
    $facility = Facility::factory()->create([
        'condition_status' => FacilityCondition::Normal,
    ]);

    Report::factory()->create([
        'facility_id' => $facility->id,
        'status' => $status,
    ]);

    $service = app(FacilityConditionService::class);
    $result = $service->sync($facility);

    expect($result)->toBe(FacilityCondition::Rusak);
    expect($facility->fresh()->condition_status)->toBe(FacilityCondition::Rusak);
})->with([
    'menunggu' => [ReportStatus::Menunggu],
    'ditugaskan' => [ReportStatus::Ditugaskan],
    'menunggu_konfirmasi' => [ReportStatus::MenungguKonfirmasi],
]);

test('facility condition service prioritizes dalam perbaikan over rusak and recovers to normal on terminal statuses', function (ReportStatus $activeRepairStatus) {
    $facility = Facility::factory()->create([
        'condition_status' => FacilityCondition::Normal,
    ]);

    $facility->load('reports');

    $damagedReport = Report::factory()->create([
        'facility_id' => $facility->id,
        'status' => ReportStatus::Menunggu,
    ]);

    $repairReport = Report::factory()->create([
        'facility_id' => $facility->id,
        'status' => $activeRepairStatus,
    ]);

    $service = app(FacilityConditionService::class);

    expect($service->sync($facility))->toBe(FacilityCondition::DalamPerbaikan);
    expect($facility->fresh()->condition_status)->toBe(FacilityCondition::DalamPerbaikan);

    $repairReport->forceFill(['status' => ReportStatus::Selesai])->save();
    expect($service->sync($facility))->toBe(FacilityCondition::Rusak);
    expect($facility->fresh()->condition_status)->toBe(FacilityCondition::Rusak);

    $damagedReport->forceFill(['status' => ReportStatus::Dibatalkan])->save();
    Report::factory()->create([
        'facility_id' => $facility->id,
        'status' => ReportStatus::Ditolak,
    ]);

    expect($service->sync($facility))->toBe(FacilityCondition::Normal);
    expect($facility->fresh()->condition_status)->toBe(FacilityCondition::Normal);
})->with([
    'dalam_perbaikan' => [ReportStatus::DalamPerbaikan],
    'tertunda' => [ReportStatus::Tertunda],
]);

test('report code generator increments sequences atomically per Asia/Jakarta calendar day', function () {
    $generator = app(ReportCodeGenerator::class);

    $morningWib = CarbonImmutable::parse('2026-12-10 09:00:00', 'Asia/Jakarta');
    $nextDayUtc = Carbon::parse('2026-12-10 18:30:00', 'UTC'); // 2026-12-11 01:30:00 Asia/Jakarta
    $nextDayUtcSnapshot = $nextDayUtc->copy();

    expect($generator->generate($morningWib))->toBe('RR-20261210-0001');
    expect($generator->generate($morningWib))->toBe('RR-20261210-0002');
    expect($generator->generate($nextDayUtc))->toBe('RR-20261211-0001');
    expect($generator->generate($morningWib))->toBe('RR-20261210-0003');

    // Caller's mutable Carbon timezone must not be mutated
    expect($nextDayUtc->timezoneName)->toBe($nextDayUtcSnapshot->timezoneName);

    $dec10 = DailyReportSequence::query()->find('2026-12-10');
    $dec11 = DailyReportSequence::query()->find('2026-12-11');

    expect($dec10?->last_number)->toBe(3);
    expect($dec11?->last_number)->toBe(1);
});

test('report code generator defaults to current Asia/Jakarta time when date is omitted', function () {
    Carbon::setTestNow(Carbon::parse('2026-12-15 20:15:00', 'UTC')); // 2026-12-16 03:15:00 Asia/Jakarta

    try {
        $generator = app(ReportCodeGenerator::class);

        expect($generator->generate())->toBe('RR-20261216-0001');
    } finally {
        Carbon::setTestNow();
    }
});
