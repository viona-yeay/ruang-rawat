<?php

namespace App\Http\Controllers;

use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Concerns\FiltersAdminReports;
use App\Models\Building;
use App\Models\DamageCategory;
use App\Models\Report;
use App\Models\User;
use App\Services\SimpleXlsxBuilder;
use Carbon\CarbonInterface;
use Dompdf\Dompdf;
use Dompdf\Options;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportExportController extends Controller
{
    use FiltersAdminReports;

    public function __invoke(
        Request $request,
        SimpleXlsxBuilder $xlsxBuilder,
    ): BinaryFileResponse|StreamedResponse|HttpResponse {
        $user = $request->user();
        abort_unless($user instanceof User && $user->isActive() && $user->hasRole(UserRole::Admin), 403);

        $format = strtolower($request->string('format')->toString());

        if (! in_array($format, ['csv', 'xlsx', 'pdf'], true)) {
            $format = 'csv';
        }

        $parsedFilters = $this->extractAdminReportFilters($request);

        $query = Report::query()
            ->with([
                'facility:id,room_id,asset_code,name',
                'facility.room:id,building_id,name,floor',
                'facility.room.building:id,code,name',
                'damageCategory:id,name',
                'assignedTechnician:id,name',
                'reporter:id,name,email',
            ]);

        $this->applyAdminReportFilters($query, $parsedFilters);

        $reports = $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        $tz = (string) config('app.timezone', 'Asia/Jakarta');
        $now = now($tz);
        $timestamp = $now->format('Ymd-His');
        $records = $this->formatExportRecords(array_values($reports->all()), $tz);

        if ($format === 'xlsx') {
            $headers = [
                'No',
                'Kode Tiket',
                'Tanggal Lapor',
                'Gedung',
                'Ruangan & Lantai',
                'Kode Aset',
                'Fasilitas',
                'Lokasi Detail',
                'Kategori',
                'Pelapor',
                'Email Pelapor',
                'Teknisi',
                'Prioritas',
                'Status',
                'Batas SLA',
                'Status SLA',
                'Waktu Selesai',
                'Catatan Penyelesaian',
                'Rating',
                'Ulasan Pelapor',
            ];

            $rows = [];

            foreach ($records as $index => $record) {
                $rows[] = [
                    (string) ($index + 1),
                    $record['code'],
                    $record['created_at_label'],
                    $record['building_label'],
                    $record['room_label'],
                    $record['facility_asset_code'],
                    $record['facility_name'],
                    $record['location_detail'],
                    $record['category_name'],
                    $record['reporter_name'],
                    $record['reporter_email'],
                    $record['technician_name'],
                    $record['priority_label'],
                    $record['status_label'],
                    $record['sla_due_label'],
                    $record['sla_status_label'],
                    $record['resolved_at_label'],
                    $record['resolution_note'],
                    $record['rating_numeric'],
                    $record['rating_comment'],
                ];
            }

            $filePath = $xlsxBuilder->build('Laporan Kerusakan', $headers, $rows);

            return response()
                ->download(
                    $filePath,
                    "laporan-ruangrawat-{$timestamp}.xlsx",
                    [
                        'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    ],
                )
                ->deleteFileAfterSend(true);
        }

        if ($format === 'pdf') {
            $html = view('exports.reports-pdf', [
                'records' => $records,
                'exportedAt' => $this->formatDate($now, $tz),
                'filterSummary' => $this->buildFilterSummary($parsedFilters),
            ])->render();

            $options = new Options;
            $options->set('defaultFont', 'DejaVu Sans');
            $options->set('isRemoteEnabled', false);

            $dompdf = new Dompdf($options);
            $dompdf->loadHtml($html, 'UTF-8');
            $dompdf->setPaper('a4', 'landscape');
            $dompdf->render();

            $filename = "laporan-ruangrawat-{$timestamp}.pdf";

            return response($dompdf->output(), 200, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            ]);
        }

        $filename = "laporan-ruangrawat-{$timestamp}.csv";

        return response()->streamDownload(function () use ($records): void {
            $handle = fopen('php://output', 'w');

            if ($handle === false) {
                return;
            }

            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'No',
                'Kode Tiket',
                'Tanggal Lapor',
                'Gedung',
                'Ruangan & Lantai',
                'Kode Aset',
                'Fasilitas',
                'Lokasi Detail',
                'Kategori',
                'Pelapor',
                'Email Pelapor',
                'Teknisi',
                'Prioritas',
                'Status',
                'Batas SLA',
                'Status SLA',
                'Waktu Selesai',
                'Catatan Penyelesaian',
                'Rating',
                'Ulasan Pelapor',
            ]);

            foreach ($records as $index => $record) {
                fputcsv($handle, [
                    (string) ($index + 1),
                    $record['code'],
                    $record['created_at_label'],
                    $record['building_label'],
                    $record['room_label'],
                    $record['facility_asset_code'],
                    $record['facility_name'],
                    $record['location_detail'],
                    $record['category_name'],
                    $record['reporter_name'],
                    $record['reporter_email'],
                    $record['technician_name'],
                    $record['priority_label'],
                    $record['status_label'],
                    $record['sla_due_label'],
                    $record['sla_status_label'],
                    $record['resolved_at_label'],
                    $record['resolution_note'],
                    $record['rating_numeric'],
                    $record['rating_comment'],
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @param  list<Report>  $reports
     * @return list<array{
     *   code: string,
     *   created_at_label: string,
     *   building_label: string,
     *   room_label: string,
     *   facility_asset_code: string,
     *   facility_name: string,
     *   location_detail: string,
     *   category_name: string,
     *   reporter_name: string,
     *   reporter_email: string,
     *   technician_name: string,
     *   priority_label: string,
     *   status_label: string,
     *   sla_due_label: string,
     *   sla_status_label: string,
     *   resolved_at_label: string,
     *   resolution_note: string,
     *   rating_numeric: string,
     *   rating_comment: string,
     *   rating_label: string
     * }>
     */
    private function formatExportRecords(array $reports, string $tz): array
    {
        $records = [];

        foreach ($reports as $report) {
            $facility = $report->facility;
            $room = $facility?->room;
            $building = $room?->building;
            $status = $report->status ?? ReportStatus::Menunggu;

            $buildingLabel = $building !== null ? "{$building->code} · {$building->name}" : '-';
            $roomLabel = $room !== null ? "{$room->name} ({$room->floor})" : '-';

            $slaStatusLabel = match (true) {
                $status === ReportStatus::Ditolak || $status === ReportStatus::Dibatalkan => 'Ditutup',
                $report->submitted_at !== null && $report->sla_due_at !== null => $report->submitted_at->lte($report->sla_due_at)
                    ? 'Tepat SLA'
                    : 'Lewat SLA',
                $report->isOverdue() => 'Lewat SLA',
                default => 'Dalam Batas SLA',
            };

            $resolutionNote = $report->resolution_note
                ?? ($report->rejection_reason ? "Ditolak: {$report->rejection_reason}" : '-');

            $ratingNumeric = $report->rating !== null ? (string) $report->rating : '-';
            $ratingComment = $report->rating_comment ?? '-';
            $ratingLabel = $report->rating !== null
                ? ($report->rating_comment ? "{$report->rating}/5 — {$report->rating_comment}" : "{$report->rating}/5")
                : '-';

            $records[] = [
                'code' => $report->code,
                'created_at_label' => $this->formatDate($report->created_at, $tz),
                'building_label' => $buildingLabel,
                'room_label' => $roomLabel,
                'facility_asset_code' => $facility->asset_code ?? '-',
                'facility_name' => $facility->name ?? 'Fasilitas Kampus',
                'location_detail' => $report->location_detail,
                'category_name' => $report->damageCategory->name ?? '-',
                'reporter_name' => $report->reporter->name ?? 'Pelapor Terdaftar',
                'reporter_email' => $report->reporter->email ?? '-',
                'technician_name' => $report->assignedTechnician->name ?? 'Belum ditugaskan',
                'priority_label' => $report->priority->label(),
                'status_label' => $status->label(),
                'sla_due_label' => $this->formatDate($report->sla_due_at, $tz),
                'sla_status_label' => $slaStatusLabel,
                'resolved_at_label' => $this->formatDate($report->resolved_at, $tz),
                'resolution_note' => $resolutionNote,
                'rating_numeric' => $ratingNumeric,
                'rating_comment' => $ratingComment,
                'rating_label' => $ratingLabel,
            ];
        }

        return $records;
    }

    private function formatDate(?CarbonInterface $date, string $tz): string
    {
        if ($date === null) {
            return '-';
        }

        return $date->copy()->timezone($tz)->locale('id')->translatedFormat('d M Y, H:i');
    }

    /**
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
    private function buildFilterSummary(array $filters): string
    {
        $parts = [];

        if ($filters['q'] !== '') {
            $parts[] = "Kata kunci: \"{$filters['q']}\"";
        }

        if ($filters['status'] !== null) {
            $parts[] = "Status: {$filters['status']->label()}";
        }

        if ($filters['priority'] !== null) {
            $parts[] = "Prioritas: {$filters['priority']->label()}";
        }

        if ($filters['building_id'] !== null) {
            $buildingName = Building::query()->whereKey($filters['building_id'])->value('name');

            if (is_string($buildingName)) {
                $parts[] = "Gedung: {$buildingName}";
            }
        }

        if ($filters['category_id'] !== null) {
            $categoryName = DamageCategory::query()->whereKey($filters['category_id'])->value('name');

            if (is_string($categoryName)) {
                $parts[] = "Kategori: {$categoryName}";
            }
        }

        if ($filters['technician_id'] !== null) {
            $techName = User::query()->whereKey($filters['technician_id'])->value('name');

            if (is_string($techName)) {
                $parts[] = "Teknisi: {$techName}";
            }
        }

        if ($filters['overdue']) {
            $parts[] = 'Hanya Lewat SLA';
        }

        if ($filters['invalid_flagged']) {
            $parts[] = 'Hanya Temuan Invalid';
        }

        return implode(' · ', $parts);
    }
}
