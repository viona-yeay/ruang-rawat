<?php

namespace App\Services;

use App\Enums\FacilityCondition;
use App\Enums\ReportStatus;
use App\Models\Facility;
use App\Models\Report;

class FacilityConditionService
{
    /**
     * Synchronize the facility condition status from its current database reports.
     */
    public function sync(Facility $facility): FacilityCondition
    {
        $inProgressStatuses = [
            ReportStatus::DalamPerbaikan->value,
            ReportStatus::Tertunda->value,
        ];

        $damagedStatuses = [
            ReportStatus::Menunggu->value,
            ReportStatus::Ditugaskan->value,
            ReportStatus::MenungguKonfirmasi->value,
        ];

        $activeStatuses = Report::query()
            ->where('facility_id', $facility->getKey())
            ->whereIn('status', [...$inProgressStatuses, ...$damagedStatuses])
            ->distinct()
            ->pluck('status')
            ->map(fn (mixed $status): string => $status instanceof ReportStatus ? $status->value : (string) $status)
            ->all();

        $nextCondition = match (true) {
            array_intersect($activeStatuses, $inProgressStatuses) !== [] => FacilityCondition::DalamPerbaikan,
            array_intersect($activeStatuses, $damagedStatuses) !== [] => FacilityCondition::Rusak,
            default => FacilityCondition::Normal,
        };

        if ($facility->condition_status !== $nextCondition) {
            $facility->condition_status = $nextCondition;
            $facility->save();
        }

        return $nextCondition;
    }
}
