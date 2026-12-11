<?php

use App\Http\Middleware\AuthenticateApiToken;
use App\Models\AiModel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::middleware([AuthenticateApiToken::class.':models', 'throttle:api-token'])->group(function (): void {
        Route::get('models', function (): array {
            return [
                'data' => AiModel::query()
                    ->where('is_active', true)
                    ->orderBy('sort')
                    ->get(['slug', 'label', 'family', 'kind', 'context_window', 'input_cost_per_1k', 'output_cost_per_1k'])
                    ->all(),
            ];
        })->name('api.models');
    });

    Route::middleware([AuthenticateApiToken::class.':me', 'throttle:api-token'])->group(function (): void {
        Route::get('me', function (Request $request): array {
            $token = $request->attributes->get('apiToken');

            return [
                'data' => [
                    'name' => $token->user?->name,
                    'email' => $token->user?->email,
                    'token' => $token->name,
                    'abilities' => $token->abilities ?? ['*'],
                    'expires_at' => $token->expires_at?->toIso8601String(),
                    'last_used_at' => $token->last_used_at?->toIso8601String(),
                ],
            ];
        })->name('api.me');
    });
});
