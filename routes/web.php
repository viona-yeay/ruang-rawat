<?php

use App\Http\Controllers\Admin\BuildingController;
use App\Http\Controllers\Admin\DamageCategoryController;
use App\Http\Controllers\Admin\FacilityController;
use App\Http\Controllers\Admin\RoomController;
use App\Http\Controllers\Admin\TechnicianController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FacilityDirectoryController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\QrResolveController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\ReportWatcherController;
use App\Models\Report;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;

Route::get('/', function (Request $request) {
    $user = $request->user();

    if ($user instanceof User && $user->isActive()) {
        return redirect()->route('dashboard');
    }

    return redirect()->route('login');
})->name('home');

Route::middleware(['auth', 'active'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::get('/qr/{qr_token}', QrResolveController::class)->name('qr.resolve');
    Route::get('/facilities', [FacilityDirectoryController::class, 'index'])->name('facilities.index');
    Route::get('/facilities/{facility}/active-reports', [ReportController::class, 'activeDuplicates'])
        ->name('facilities.active-reports');
    Route::get('/facilities/{facility}', [FacilityDirectoryController::class, 'show'])->name('facilities.show');

    Route::middleware('role:pelapor,admin')->group(function () {
        Route::get('/reports/create', [ReportController::class, 'create'])->name('reports.create');
        Route::post('/reports', [ReportController::class, 'store'])->name('reports.store');
    });

    Route::post('/reports/{report}/watch', [ReportWatcherController::class, 'store'])
        ->name('reports.watch.store');
    Route::delete('/reports/{report}/watch', [ReportWatcherController::class, 'destroy'])
        ->name('reports.watch.destroy');

    // TODO(Task 6): replace placeholder with ReportController
    Route::get('/reports/{report}', function (Report $report) {
        Gate::authorize('view', $report);

        return response("Detail laporan {$report->code} segera hadir.", 200);
    })->name('reports.show');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile/avatar', [ProfileController::class, 'destroyAvatar'])->name('profile.avatar.destroy');
    Route::put('/profile/password', [ProfileController::class, 'updatePassword'])
        ->middleware('throttle:6,1')
        ->name('profile.password.update');

    Route::middleware('role:admin')
        ->prefix('admin')
        ->name('admin.')
        ->group(function () {
            Route::get('buildings', [BuildingController::class, 'index'])->name('buildings.index');
            Route::post('buildings', [BuildingController::class, 'store'])->name('buildings.store');
            Route::patch('buildings/{building}', [BuildingController::class, 'update'])->name('buildings.update');
            Route::delete('buildings/{building}', [BuildingController::class, 'destroy'])->name('buildings.destroy');

            Route::get('rooms', [RoomController::class, 'index'])->name('rooms.index');
            Route::post('rooms', [RoomController::class, 'store'])->name('rooms.store');
            Route::patch('rooms/{room}', [RoomController::class, 'update'])->name('rooms.update');
            Route::delete('rooms/{room}', [RoomController::class, 'destroy'])->name('rooms.destroy');

            Route::get('categories', [DamageCategoryController::class, 'index'])->name('categories.index');
            Route::post('categories', [DamageCategoryController::class, 'store'])->name('categories.store');
            Route::patch('categories/{category}', [DamageCategoryController::class, 'update'])->name('categories.update');
            Route::delete('categories/{category}', [DamageCategoryController::class, 'destroy'])->name('categories.destroy');

            Route::get('facilities/qr-print', [FacilityController::class, 'qrPrint'])->name('facilities.qr-print');
            Route::get('facilities', [FacilityController::class, 'index'])->name('facilities.index');
            Route::post('facilities', [FacilityController::class, 'store'])->name('facilities.store');
            Route::patch('facilities/{facility}', [FacilityController::class, 'update'])->name('facilities.update');
            Route::delete('facilities/{facility}', [FacilityController::class, 'destroy'])->name('facilities.destroy');

            Route::get('technicians', [TechnicianController::class, 'index'])->name('technicians.index');
            Route::post('technicians', [TechnicianController::class, 'store'])->name('technicians.store');
            Route::patch('technicians/{user}', [TechnicianController::class, 'update'])->name('technicians.update');

            Route::get('users', [UserController::class, 'index'])->name('users.index');
            Route::post('users', [UserController::class, 'store'])->name('users.store');
            Route::patch('users/{user}', [UserController::class, 'update'])->name('users.update');
        });
});
