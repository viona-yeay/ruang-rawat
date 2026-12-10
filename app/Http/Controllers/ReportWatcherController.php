<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\Report;
use App\Models\ReportWatcher;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class ReportWatcherController extends Controller
{
    public function store(Request $request, Report $report): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User && $user->isActive() && $user->hasRole(UserRole::Pelapor), 403);

        if ($report->reporter_id === $user->id) {
            throw ValidationException::withMessages([
                'report' => 'Anda sudah menjadi pelapor utama laporan ini.',
            ]);
        }

        if ($report->status === null || $report->status->isTerminal()) {
            throw ValidationException::withMessages([
                'report' => 'Laporan yang sudah selesai/ditutup tidak dapat diikuti.',
            ]);
        }

        $report->loadMissing([
            'facility:id,room_id,is_active',
            'facility.room:id,building_id,is_active',
            'facility.room.building:id,is_active',
        ]);
        $facility = $report->facility;

        if ($facility === null || ! $facility->isHierarchyActive()) {
            throw ValidationException::withMessages([
                'report' => 'Laporan pada fasilitas nonaktif tidak dapat diikuti.',
            ]);
        }

        ReportWatcher::firstOrCreate([
            'report_id' => $report->id,
            'user_id' => $user->id,
        ]);

        return back()->with('success', 'Berhasil mengikuti laporan untuk menerima pembaruan.');
    }

    public function destroy(Request $request, Report $report): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User && $user->isActive() && $user->hasRole(UserRole::Pelapor), 403);

        $report->watchers()
            ->where('user_id', $user->id)
            ->delete();

        $previousPath = rtrim((string) parse_url(url()->previous(), PHP_URL_PATH), '/');
        $reportPath = rtrim((string) parse_url(route('reports.show', $report), PHP_URL_PATH), '/');

        if ($previousPath === $reportPath && ! $user->can('view', $report)) {
            return redirect()
                ->route('reports.index', ['tab' => 'watched'])
                ->with('success', 'Berhenti mengikuti laporan ini.');
        }

        return back()->with('success', 'Berhenti mengikuti laporan ini.');
    }
}
