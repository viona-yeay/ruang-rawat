<?php

namespace App\Http\Controllers\Concerns;

use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Http\Controllers\Admin\Concerns\AppliesMasterDataFilters;
use App\Models\Report;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

trait FiltersAdminReports
{
    use AppliesMasterDataFilters;

    /**
     * @var list<string>
     */
    protected const ACTIVE_REPORT_STATUSES = [
        ReportStatus::Menunggu->value,
        ReportStatus::Ditugaskan->value,
        ReportStatus::DalamPerbaikan->value,
        ReportStatus::Tertunda->value,
        ReportStatus::MenungguKonfirmasi->value,
    ];

    /**
     * @return array{
     *   q: string,
     *   status: ?ReportStatus,
     *   priority: ?ReportPriority,
     *   building_id: ?int,
     *   category_id: ?int,
     *   technician_id: ?int,
     *   overdue: bool,
     *   invalid_flagged: bool
     * }
     */
    protected function extractAdminReportFilters(Request $request): array
    {
        $primary = trim($request->string('q')->toString());
        $search = $primary !== '' ? $primary : trim($request->string('search')->toString());

        $rawBuildingId = $request->input('building_id');
        $rawCategoryId = $request->input('category_id');
        $rawTechnicianId = $request->input('technician_id');

        return [
            'q' => $search,
            'status' => ReportStatus::tryFrom($request->string('status')->toString()),
            'priority' => ReportPriority::tryFrom($request->string('priority')->toString()),
            'building_id' => is_numeric($rawBuildingId) && (int) $rawBuildingId > 0 ? (int) $rawBuildingId : null,
            'category_id' => is_numeric($rawCategoryId) && (int) $rawCategoryId > 0 ? (int) $rawCategoryId : null,
            'technician_id' => is_numeric($rawTechnicianId) && (int) $rawTechnicianId > 0 ? (int) $rawTechnicianId : null,
            'overdue' => $request->boolean('overdue'),
            'invalid_flagged' => $request->boolean('invalid_flagged'),
        ];
    }

    /**
     * @param  Builder<Report>  $query
     * @param  array{
     *   q: string,
     *   status: ?ReportStatus,
     *   priority: ?ReportPriority,
     *   building_id: ?int,
     *   category_id: ?int,
     *   technician_id: ?int,
     *   overdue: bool,
     *   invalid_flagged: bool
     * }  $filters
     */
    protected function applyAdminReportFilters(Builder $query, array $filters): void
    {
        if ($filters['q'] !== '') {
            $this->applySharedReportSearchFilter($query, $filters['q'], true);
        }

        if ($filters['status'] !== null) {
            $query->where('status', $filters['status']->value);
        }

        if ($filters['priority'] !== null) {
            $query->where('priority', $filters['priority']->value);
        }

        if ($filters['building_id'] !== null) {
            $buildingId = $filters['building_id'];
            $query->whereHas('facility.room', function (Builder $roomQuery) use ($buildingId): void {
                $roomQuery->where('building_id', $buildingId);
            });
        }

        if ($filters['category_id'] !== null) {
            $query->where('damage_category_id', $filters['category_id']);
        }

        if ($filters['technician_id'] !== null) {
            $query->where('assigned_technician_id', $filters['technician_id']);
        }

        if ($filters['overdue']) {
            $query->whereIn('status', self::ACTIVE_REPORT_STATUSES)
                ->whereNotNull('sla_due_at')
                ->where('sla_due_at', '<', now());
        }

        if ($filters['invalid_flagged']) {
            $query->whereIn('status', self::ACTIVE_REPORT_STATUSES)
                ->whereNotNull('invalid_flagged_at');
        }
    }

    /**
     * @param  Builder<Report>  $query
     */
    protected function applySharedReportSearchFilter(Builder $query, string $search, bool $includeReporterIdentity): void
    {
        $like = $this->escapeLikePattern($search);

        $query->where(function (Builder $builder) use ($like, $includeReporterIdentity): void {
            $builder
                ->where('code', 'like', $like)
                ->orWhere('location_detail', 'like', $like)
                ->orWhere('description', 'like', $like)
                ->orWhereHas('facility', function (Builder $facilityQuery) use ($like): void {
                    $facilityQuery
                        ->where('asset_code', 'like', $like)
                        ->orWhere('name', 'like', $like)
                        ->orWhereHas('room', function (Builder $roomQuery) use ($like): void {
                            $roomQuery
                                ->where('name', 'like', $like)
                                ->orWhere('floor', 'like', $like)
                                ->orWhereHas('building', function (Builder $buildingQuery) use ($like): void {
                                    $buildingQuery
                                        ->where('code', 'like', $like)
                                        ->orWhere('name', 'like', $like);
                                });
                        });
                })
                ->orWhereHas('damageCategory', function (Builder $categoryQuery) use ($like): void {
                    $categoryQuery->where('name', 'like', $like);
                })
                ->orWhereHas('assignedTechnician', function (Builder $techQuery) use ($like): void {
                    $techQuery->where('name', 'like', $like);
                });

            if ($includeReporterIdentity) {
                $builder->orWhereHas('reporter', function (Builder $reporterQuery) use ($like): void {
                    $reporterQuery
                        ->where('name', 'like', $like)
                        ->orWhere('email', 'like', $like)
                        ->orWhere('identity_number', 'like', $like);
                });
            }
        });
    }
}
