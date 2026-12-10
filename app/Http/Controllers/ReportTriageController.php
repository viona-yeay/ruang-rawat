<?php

namespace App\Http\Controllers;

use App\Enums\ReportPriority;
use App\Models\Report;
use App\Models\User;
use App\Services\ReportTransitionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ReportTriageController extends Controller
{
    public function assign(
        Request $request,
        Report $report,
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        $admin = $request->user();
        abort_unless($admin instanceof User, 403);

        /** @var array{technician_id: int|string, priority?: string|null, note?: string|null} $validated */
        $validated = $request->validate(
            [
                'technician_id' => ['required', 'integer', 'exists:users,id'],
                'priority' => [
                    'nullable',
                    'string',
                    Rule::in(array_map(static fn (ReportPriority $p): string => $p->value, ReportPriority::cases())),
                ],
                'note' => ['nullable', 'string', 'max:500'],
            ],
            [
                'technician_id.required' => 'Pilih teknisi yang akan ditugaskan.',
                'technician_id.integer' => 'Teknisi tidak valid.',
                'technician_id.exists' => 'Teknisi yang dipilih tidak ditemukan.',
                'priority.in' => 'Prioritas yang dipilih tidak valid.',
                'note.max' => 'Catatan penugasan maksimal 500 karakter.',
            ],
            [
                'technician_id' => 'teknisi',
                'priority' => 'prioritas',
                'note' => 'catatan penugasan',
            ],
        );

        $technician = User::query()->findOrFail((int) $validated['technician_id']);
        $priority = isset($validated['priority']) && $validated['priority'] !== ''
            ? ReportPriority::from($validated['priority'])
            : null;
        $wasAssigned = $report->assigned_technician_id !== null;

        $updatedReport = $transitionService->assign(
            admin: $admin,
            report: $report,
            technician: $technician,
            priority: $priority,
            note: $validated['note'] ?? null,
        );

        $verb = $wasAssigned ? 'dialihkan ke' : 'ditugaskan kepada';

        return back()->with('success', "Laporan {$updatedReport->code} berhasil {$verb} {$technician->name}.");
    }

    public function updatePriority(
        Request $request,
        Report $report,
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        $admin = $request->user();
        abort_unless($admin instanceof User, 403);

        /** @var array{priority: string, note?: string|null} $validated */
        $validated = $request->validate(
            [
                'priority' => [
                    'required',
                    'string',
                    Rule::in(array_map(static fn (ReportPriority $p): string => $p->value, ReportPriority::cases())),
                ],
                'note' => ['nullable', 'string', 'max:500'],
            ],
            [
                'priority.required' => 'Pilih prioritas baru laporan.',
                'priority.in' => 'Prioritas yang dipilih tidak valid.',
                'note.max' => 'Catatan perubahan prioritas maksimal 500 karakter.',
            ],
            [
                'priority' => 'prioritas',
                'note' => 'catatan',
            ],
        );

        $priority = ReportPriority::from($validated['priority']);
        $updatedReport = $transitionService->updatePriority(
            admin: $admin,
            report: $report,
            priority: $priority,
            note: $validated['note'] ?? null,
        );

        return back()->with('success', "Prioritas laporan {$updatedReport->code} diubah menjadi {$priority->label()}.");
    }

    public function reject(
        Request $request,
        Report $report,
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        $admin = $request->user();
        abort_unless($admin instanceof User, 403);

        /** @var array{reason: string} $validated */
        $validated = $request->validate(
            [
                'reason' => ['required', 'string', 'min:10', 'max:1000'],
            ],
            [
                'reason.required' => 'Alasan penolakan wajib diisi.',
                'reason.min' => 'Alasan penolakan minimal 10 karakter.',
                'reason.max' => 'Alasan penolakan maksimal 1.000 karakter.',
            ],
            [
                'reason' => 'alasan penolakan',
            ],
        );

        $updatedReport = $transitionService->reject(
            admin: $admin,
            report: $report,
            reason: $validated['reason'],
        );

        return back()->with('success', "Laporan {$updatedReport->code} berhasil ditolak.");
    }

    public function dismissInvalidFlag(
        Request $request,
        Report $report,
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        $admin = $request->user();
        abort_unless($admin instanceof User, 403);

        /** @var array{note?: string|null} $validated */
        $validated = $request->validate(
            [
                'note' => ['nullable', 'string', 'max:500'],
            ],
            [
                'note.max' => 'Catatan instruksi lanjutan maksimal 500 karakter.',
            ],
            [
                'note' => 'catatan',
            ],
        );

        $updatedReport = $transitionService->dismissInvalidFlag(
            admin: $admin,
            report: $report,
            note: $validated['note'] ?? null,
        );

        return back()->with('success', "Temuan tidak valid pada {$updatedReport->code} diabaikan; teknisi dapat melanjutkan pekerjaan.");
    }

    public function confirm(
        Request $request,
        Report $report,
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        $admin = $request->user();
        abort_unless($admin instanceof User, 403);

        /** @var array{note?: string|null} $validated */
        $validated = $request->validate(
            [
                'note' => ['nullable', 'string', 'max:500'],
            ],
            [
                'note.max' => 'Catatan konfirmasi maksimal 500 karakter.',
            ],
            [
                'note' => 'catatan konfirmasi',
            ],
        );

        $updatedReport = $transitionService->confirmCompletion(
            admin: $admin,
            report: $report,
            note: $validated['note'] ?? null,
        );

        return back()->with('success', "Laporan {$updatedReport->code} berhasil dikonfirmasi Selesai.");
    }

    public function requestRevision(
        Request $request,
        Report $report,
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        $admin = $request->user();
        abort_unless($admin instanceof User, 403);

        /** @var array{note: string} $validated */
        $validated = $request->validate(
            [
                'note' => ['required', 'string', 'min:10', 'max:1000'],
            ],
            [
                'note.required' => 'Catatan perbaikan ulang wajib diisi.',
                'note.min' => 'Catatan perbaikan ulang minimal 10 karakter.',
                'note.max' => 'Catatan perbaikan ulang maksimal 1.000 karakter.',
            ],
            [
                'note' => 'catatan perbaikan ulang',
            ],
        );

        $updatedReport = $transitionService->requestRevision(
            admin: $admin,
            report: $report,
            note: $validated['note'],
        );

        return back()->with('success', "Permintaan perbaikan ulang untuk {$updatedReport->code} telah dikirim ke teknisi.");
    }
}
