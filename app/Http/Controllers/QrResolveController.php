<?php

namespace App\Http\Controllers;

use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Models\Facility;
use App\Models\Report;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class QrResolveController extends Controller
{
    /**
     * @var list<string>
     */
    private const ACTIVE_STATUSES = [
        ReportStatus::Menunggu->value,
        ReportStatus::Ditugaskan->value,
        ReportStatus::DalamPerbaikan->value,
        ReportStatus::Tertunda->value,
        ReportStatus::MenungguKonfirmasi->value,
    ];

    public function __invoke(Request $request, string $qrToken): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User && $user->isActive(), 403);

        $trimmedToken = trim($qrToken);
        $lookupToken = Str::isUuid($trimmedToken) ? Str::lower($trimmedToken) : $trimmedToken;

        $facility = Facility::query()
            ->where('qr_token', $lookupToken)
            ->where('is_active', true)
            ->first();

        abort_if($facility === null, 404);

        if ($user->hasRole(UserRole::Pelapor)) {
            return redirect()->route('reports.create', ['facility' => $facility->id]);
        }

        if ($user->hasRole(UserRole::Teknisi)) {
            $activeAssigned = $facility->reports()
                ->where('assigned_technician_id', $user->id)
                ->whereIn('status', self::ACTIVE_STATUSES)
                ->limit(2)
                ->get(['id']);

            if ($activeAssigned->count() === 1) {
                $report = $activeAssigned->first();

                if ($report instanceof Report) {
                    return redirect()->route('reports.show', $report);
                }
            }

            return redirect()->route('facilities.show', $facility);
        }

        return redirect()->route('facilities.show', $facility);
    }
}
