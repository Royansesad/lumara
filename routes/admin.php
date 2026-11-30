<?php

use App\Http\Controllers\Admin\AutomationController;
use App\Http\Controllers\Admin\BillingController;
use App\Http\Controllers\Admin\OverviewController;
use App\Http\Controllers\Admin\PagesController;
use App\Http\Controllers\Admin\UserController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'admin'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function (): void {
        Route::get('/', [OverviewController::class, 'dashboard'])->name('dashboard');
        Route::get('model', [OverviewController::class, 'models'])->name('models');
        Route::get('model/tersedia', [OverviewController::class, 'availableModels'])->name('models.available');
        Route::post('model', [OverviewController::class, 'storeModel'])->name('models.store');
        Route::post('model/{model}/uji', [OverviewController::class, 'testModel'])->name('models.test');
        Route::patch('model/{model}', [OverviewController::class, 'updateModel'])->name('models.update');
        Route::get('permintaan', [OverviewController::class, 'requests'])->name('requests');
        Route::get('pengguna', [UserController::class, 'index'])->name('users');
        Route::patch('pengguna/{user}', [UserController::class, 'update'])->name('users.update');
        Route::get('penagihan', BillingController::class)->name('billing');
        Route::get('moderasi', [PagesController::class, 'moderation'])->name('moderation');
        Route::get('otomasi', [AutomationController::class, 'index'])->name('automation');
        Route::post('otomasi', [AutomationController::class, 'store'])->name('automation.store');
        Route::post('otomasi/uji', [AutomationController::class, 'simulate'])->name('automation.simulate');
        Route::patch('otomasi/{rule}', [AutomationController::class, 'update'])->name('automation.update');
        Route::post('otomasi/{rule}/jalankan', [AutomationController::class, 'run'])->name('automation.run');
        Route::delete('otomasi/{rule}', [AutomationController::class, 'destroy'])->name('automation.destroy');
        Route::get('api-developer', [PagesController::class, 'api'])->name('api');
        Route::get('dokumentasi', [PagesController::class, 'docs'])->name('docs');
        Route::get('bantuan', [PagesController::class, 'help'])->name('help');
        Route::get('pengaturan', [PagesController::class, 'settings'])->name('settings');
    });
