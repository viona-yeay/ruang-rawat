<?php

namespace App\Services;

use App\Models\DailyReportSequence;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class ReportCodeGenerator
{
    /**
     * Generate a unique sequential report code scoped to the Asia/Jakarta calendar day.
     */
    public function generate(?CarbonInterface $date = null): string
    {
        $jakartaDate = ($date ?? now('Asia/Jakarta'))
            ->toImmutable()
            ->setTimezone('Asia/Jakarta');

        $reportDate = $jakartaDate->format('Y-m-d');
        $dateSegment = $jakartaDate->format('Ymd');

        return DB::transaction(function () use ($reportDate, $dateSegment): string {
            DB::table('daily_report_sequences')->insertOrIgnore([
                'report_date' => $reportDate,
                'last_number' => 0,
                'updated_at' => now(),
            ]);

            $sequence = DailyReportSequence::query()
                ->whereKey($reportDate)
                ->lockForUpdate()
                ->firstOrFail();

            $nextNumber = $sequence->last_number + 1;
            $sequence->last_number = $nextNumber;
            $sequence->save();

            return sprintf('RR-%s-%04d', $dateSegment, $nextNumber);
        });
    }
}
