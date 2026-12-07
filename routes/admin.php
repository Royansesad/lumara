<?php

use App\Http\Controllers\Admin\ApiTokenController;
use App\Http\Controllers\Admin\AutomationController;
use App\Http\Controllers\Admin\BillingController;
use App\Http\Controllers\Admin\ModerationController;
use App\Http\Controllers\Admin\OverviewController;
use App\Http\Controllers\Admin\PagesController;
use App\Http\Controllers\Admin\SupportController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\WorkspaceController;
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
        Route::post('pengguna', [UserController::class, 'store'])->name('users.store');
        Route::patch('pengguna/bulk', [UserController::class, 'bulk'])->name('users.bulk');
        Route::patch('pengguna/{user}', [UserController::class, 'update'])->name('users.update');

        Route::get('penagihan', BillingController::class)->name('billing');

        Route::get('moderasi', [ModerationController::class, 'index'])->name('moderation');
        Route::post('moderasi/{aiRequest}', [ModerationController::class, 'update'])->name('moderation.update');

        Route::get('otomasi', [AutomationController::class, 'index'])->name('automation');
        Route::post('otomasi', [AutomationController::class, 'store'])->name('automation.store');
        Route::post('otomasi/uji', [AutomationController::class, 'simulate'])->name('automation.simulate');
        Route::patch('otomasi/{rule}', [AutomationController::class, 'update'])->name('automation.update');
        Route::post('otomasi/{rule}/jalankan', [AutomationController::class, 'run'])->name('automation.run');
        Route::delete('otomasi/{rule}', [AutomationController::class, 'destroy'])->name('automation.destroy');

        Route::get('api-developer', [ApiTokenController::class, 'index'])->name('api');
        Route::post('api-developer', [ApiTokenController::class, 'store'])->name('api.store');
        Route::delete('api-developer/{token}', [ApiTokenController::class, 'destroy'])->name('api.destroy');

        Route::get('dokumentasi', [PagesController::class, 'docs'])->name('docs');
        Route::post('dokumentasi/masukan', [PagesController::class, 'docsFeedbackStore'])->name('docs.feedback');

        Route::get('bantuan', [SupportController::class, 'index'])->name('help');
        Route::post('bantuan', [SupportController::class, 'store'])->name('help.store');
        Route::patch('bantuan/{ticket}', [SupportController::class, 'update'])->name('help.update');

        Route::get('pengaturan', [WorkspaceController::class, 'index'])->name('settings');
        Route::patch('pengaturan/peran/{role}', [WorkspaceController::class, 'updateRole'])->name('settings.roles');
        Route::patch('pengaturan/keamanan', [WorkspaceController::class, 'updateSecurity'])->name('settings.security');
        Route::post('pengaturan/undang', [WorkspaceController::class, 'invite'])->name('settings.invite');
        Route::post('pengaturan/kepemilikan', [WorkspaceController::class, 'transferOwnership'])->name('settings.owner');
    });
