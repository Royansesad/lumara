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
        Route::post('model', [OverviewController::class, 'storeModel'])->middleware('permission:edit')->name('models.store');
        Route::post('model/{model}/uji', [OverviewController::class, 'testModel'])->middleware('permission:edit')->name('models.test');
        Route::patch('model/{model}', [OverviewController::class, 'updateModel'])->middleware('permission:edit')->name('models.update');
        Route::get('permintaan', [OverviewController::class, 'requests'])->name('requests');

        Route::get('pengguna', [UserController::class, 'index'])->name('users');
        Route::post('pengguna', [UserController::class, 'store'])->middleware('permission:edit')->name('users.store');
        Route::patch('pengguna/bulk', [UserController::class, 'bulk'])->middleware('permission:edit')->name('users.bulk');
        Route::patch('pengguna/{user}', [UserController::class, 'update'])->middleware('permission:edit')->name('users.update');

        Route::get('penagihan', BillingController::class)->name('billing');

        Route::get('moderasi', [ModerationController::class, 'index'])->name('moderation');
        Route::post('moderasi/bulk', [ModerationController::class, 'bulk'])->middleware('permission:edit')->name('moderation.bulk');
        Route::post('moderasi/{aiRequest}', [ModerationController::class, 'update'])->middleware('permission:edit')->name('moderation.update');
        Route::post('moderasi/{aiRequest}/tugas', [ModerationController::class, 'assign'])->middleware('permission:edit')->name('moderation.assign');

        Route::get('otomasi', [AutomationController::class, 'index'])->name('automation');
        Route::post('otomasi', [AutomationController::class, 'store'])->middleware('permission:edit')->name('automation.store');
        Route::post('otomasi/uji', [AutomationController::class, 'simulate'])->middleware('permission:edit')->name('automation.simulate');
        Route::patch('otomasi/{rule}', [AutomationController::class, 'update'])->middleware('permission:edit')->name('automation.update');
        Route::post('otomasi/{rule}/jalankan', [AutomationController::class, 'run'])->middleware('permission:edit')->name('automation.run');
        Route::delete('otomasi/{rule}', [AutomationController::class, 'destroy'])->middleware('permission:delete')->name('automation.destroy');

        Route::get('api-developer', [ApiTokenController::class, 'index'])->name('api');
        Route::post('api-developer', [ApiTokenController::class, 'store'])->middleware('permission:edit')->name('api.store');
        Route::delete('api-developer/{token}', [ApiTokenController::class, 'destroy'])->middleware('permission:delete')->name('api.destroy');

        Route::get('dokumentasi', [PagesController::class, 'docs'])->name('docs');
        Route::post('dokumentasi/masukan', [PagesController::class, 'docsFeedbackStore'])->middleware('permission:edit')->name('docs.feedback');

        Route::get('bantuan', [SupportController::class, 'index'])->name('help');
        Route::get('bantuan/lampiran/{attachment}', [SupportController::class, 'attachment'])->name('help.attachment');
        Route::post('bantuan', [SupportController::class, 'store'])->middleware('permission:edit')->name('help.store');
        Route::patch('bantuan/{ticket}', [SupportController::class, 'update'])->middleware('permission:edit')->name('help.update');
        Route::post('bantuan/{ticket}/balasan', [SupportController::class, 'reply'])->middleware('permission:edit')->name('help.reply');

        Route::get('pengaturan', [WorkspaceController::class, 'index'])->name('settings');
        Route::get('pengaturan/aktivitas/ekspor', [WorkspaceController::class, 'exportActivity'])->name('settings.activity.export');
        Route::patch('pengaturan/peran/{role}', [WorkspaceController::class, 'updateRole'])->middleware('permission:edit')->name('settings.roles');
        Route::patch('pengaturan/keamanan', [WorkspaceController::class, 'updateSecurity'])->middleware('permission:edit')->name('settings.security');
        Route::post('pengaturan/undang', [WorkspaceController::class, 'invite'])->middleware('permission:edit')->name('settings.invite');
        Route::post('pengaturan/kepemilikan', [WorkspaceController::class, 'transferOwnership'])->middleware('permission:edit')->name('settings.owner');
    });
