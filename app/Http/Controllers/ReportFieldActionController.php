<?php

namespace App\Http\Controllers;

use App\Models\Report;
use App\Models\User;
use App\Services\ReportTransitionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ReportFieldActionController extends Controller
{
    public function start(
        Request $request,
        Report $report,
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        $technician = $request->user();
        abort_unless($technician instanceof User, 403);

        /** @var array{note?: string|null} $validated */
        $validated = $request->validate(
            [
                'note' => ['nullable', 'string', 'max:500'],
            ],
            [
                'note.max' => 'Catatan awal maksimal 500 karakter.',
            ],
            [
                'note' => 'catatan awal',
            ],
        );

        $updatedReport = $transitionService->startWork(
            technician: $technician,
            report: $report,
            note: $validated['note'] ?? null,
        );

        return back()->with('success', "Perbaikan {$updatedReport->code} dimulai.");
    }

    public function pause(
        Request $request,
        Report $report,
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        $technician = $request->user();
        abort_unless($technician instanceof User, 403);

        /** @var array{note: string} $validated */
        $validated = $request->validate(
            [
                'note' => ['required', 'string', 'min:5', 'max:1000'],
            ],
            [
                'note.required' => 'Alasan penundaan wajib diisi.',
                'note.min' => 'Alasan penundaan minimal 5 karakter.',
                'note.max' => 'Alasan penundaan maksimal 1.000 karakter.',
            ],
            [
                'note' => 'alasan penundaan',
            ],
        );

        $updatedReport = $transitionService->pauseWork(
            technician: $technician,
            report: $report,
            note: $validated['note'],
        );

        return back()->with('success', "Laporan {$updatedReport->code} ditandai Tertunda.");
    }

    public function resume(
        Request $request,
        Report $report,
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        $technician = $request->user();
        abort_unless($technician instanceof User, 403);

        /** @var array{note?: string|null} $validated */
        $validated = $request->validate(
            [
                'note' => ['nullable', 'string', 'max:500'],
            ],
            [
                'note.max' => 'Catatan kelanjutan maksimal 500 karakter.',
            ],
            [
                'note' => 'catatan kelanjutan',
            ],
        );

        $updatedReport = $transitionService->resumeWork(
            technician: $technician,
            report: $report,
            note: $validated['note'] ?? null,
        );

        return back()->with('success', "Perbaikan {$updatedReport->code} dilanjutkan.");
    }

    public function flagInvalid(
        Request $request,
        Report $report,
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        $technician = $request->user();
        abort_unless($technician instanceof User, 403);

        /** @var array{note: string} $validated */
        $validated = $request->validate(
            [
                'note' => ['required', 'string', 'min:10', 'max:1000'],
                'photos' => ['nullable', 'array', 'max:3'],
                'photos.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            ],
            [
                'note.required' => 'Alasan temuan laporan tidak valid wajib diisi.',
                'note.min' => 'Alasan temuan tidak valid minimal 10 karakter.',
                'note.max' => 'Alasan temuan tidak valid maksimal 1.000 karakter.',
                'photos.array' => 'Format lampiran foto tidak valid.',
                'photos.max' => 'Maksimal 3 foto inspeksi yang dapat diunggah.',
                'photos.*.image' => 'Setiap berkas inspeksi harus berupa gambar.',
                'photos.*.mimes' => 'Format foto yang didukung: JPG, JPEG, PNG, atau WEBP.',
                'photos.*.max' => 'Ukuran setiap foto maksimal 5 MB.',
            ],
            [
                'note' => 'alasan temuan tidak valid',
                'photos' => 'foto inspeksi',
            ],
        );

        $rawPhotos = $request->file('photos', []);
        $photos = is_array($rawPhotos) ? array_values($rawPhotos) : [];

        $updatedReport = $transitionService->flagInvalid(
            technician: $technician,
            report: $report,
            note: $validated['note'],
            photos: $photos,
        );

        return back()->with('success', "Temuan laporan tidak valid untuk {$updatedReport->code} telah dilaporkan ke Admin.");
    }

    public function submitCompletion(
        Request $request,
        Report $report,
        ReportTransitionService $transitionService,
    ): RedirectResponse {
        $technician = $request->user();
        abort_unless($technician instanceof User, 403);

        /** @var array{resolution_note: string} $validated */
        $validated = $request->validate(
            [
                'resolution_note' => ['required', 'string', 'min:10', 'max:2000'],
                'photos' => ['required', 'array', 'min:1', 'max:3'],
                'photos.*' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            ],
            [
                'resolution_note.required' => 'Catatan penyelesaian perbaikan wajib diisi.',
                'resolution_note.min' => 'Catatan penyelesaian minimal 10 karakter.',
                'resolution_note.max' => 'Catatan penyelesaian maksimal 2.000 karakter.',
                'photos.required' => 'Wajib mengunggah minimal 1 foto bukti penyelesaian perbaikan.',
                'photos.array' => 'Format lampiran foto bukti tidak valid.',
                'photos.min' => 'Wajib mengunggah minimal 1 foto bukti penyelesaian perbaikan.',
                'photos.max' => 'Maksimal 3 foto bukti penyelesaian yang dapat diunggah.',
                'photos.*.required' => 'Berkas foto bukti tidak boleh kosong.',
                'photos.*.image' => 'Setiap foto bukti harus berupa berkas gambar.',
                'photos.*.mimes' => 'Format foto yang didukung: JPG, JPEG, PNG, atau WEBP.',
                'photos.*.max' => 'Ukuran setiap foto maksimal 5 MB.',
            ],
            [
                'resolution_note' => 'catatan penyelesaian',
                'photos' => 'foto bukti penyelesaian',
            ],
        );

        $rawPhotos = $request->file('photos', []);
        $photos = is_array($rawPhotos) ? array_values($rawPhotos) : [];

        $updatedReport = $transitionService->submitCompletion(
            technician: $technician,
            report: $report,
            resolutionNote: $validated['resolution_note'],
            photos: $photos,
        );

        return back()->with('success', "Penyelesaian {$updatedReport->code} telah diajukan untuk verifikasi Admin.");
    }
}
