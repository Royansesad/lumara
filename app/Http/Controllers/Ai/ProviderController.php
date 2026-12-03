<?php

namespace App\Http\Controllers\Ai;

use App\Http\Controllers\Controller;
use App\Models\AiProvider;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use App\Services\Ai\Dto\ProviderCredentials;
use App\Services\Ai\OpenAiCompatibleClient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProviderController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('settings/providers', [
            'providers' => $request->user()->aiProviders()->orderByDesc('is_default')->orderBy('id')->get()->map(fn (AiProvider $provider): array => [
                'id' => $provider->id,
                'name' => $provider->name,
                'preset' => $provider->preset,
                'base_url' => $provider->base_url,
                'masked_key' => $provider->maskedKey(),
                'has_key' => $provider->hasKey(),
                'is_default' => $provider->is_default,
                'enabled' => $provider->enabled,
                'last_checked_at' => $provider->last_checked_at?->toIso8601String(),
                'last_error' => $provider->last_error,
            ])->all(),
            'presets' => collect(AiProvider::PRESETS)->map(fn (string $label, string $value): array => [
                'value' => $value,
                'label' => $label,
                'base_url' => AiProvider::defaultBaseUrl($value),
            ])->values()->all(),
            'platformReady' => filled(config('services.openai.key')),
        ]);
    }

    public function store(Request $request, AiManager $ai): JsonResponse
    {
        $data = $this->validated($request);
        $preset = $data['preset'];

        $isDefault = $request->boolean('is_default')
            || ! $request->user()->aiProviders()->where('is_default', true)->exists();

        $provider = $request->user()->aiProviders()->create([
            'name' => $data['name'],
            'preset' => $preset,
            'base_url' => ($data['base_url'] ?? null) ?: AiProvider::defaultBaseUrl($preset),
            'api_key' => $data['api_key'],
            'is_default' => $isDefault,
            'enabled' => true,
        ]);

        $this->ensureSingleDefault($request, $provider);
        $ai->forgetModelsFor($this->credentialsFor($provider));

        return response()->json(['provider' => ['id' => $provider->id, 'name' => $provider->name]]);
    }

    public function update(Request $request, AiProvider $provider, AiManager $ai): JsonResponse
    {
        abort_unless($provider->user_id === $request->user()->id, 403);

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:80'],
            'preset' => ['sometimes', 'string', 'in:'.implode(',', array_keys(AiProvider::PRESETS))],
            'base_url' => ['sometimes', 'nullable', 'url', 'max:200'],
            'api_key' => ['sometimes', 'nullable', 'string', 'max:400'],
            'is_default' => ['sometimes', 'boolean'],
            'enabled' => ['sometimes', 'boolean'],
        ]);

        if (array_key_exists('api_key', $data) && blank($data['api_key'])) {
            unset($data['api_key']);
        }

        $provider->update($data);

        if ($provider->is_default) {
            $this->ensureSingleDefault($request, $provider);
        }

        $ai->forgetModelsFor($this->credentialsFor($provider));

        return response()->json(['ok' => true]);
    }

    public function destroy(Request $request, AiProvider $provider, AiManager $ai): JsonResponse
    {
        abort_unless($provider->user_id === $request->user()->id, 403);

        $ai->forgetModelsFor($this->credentialsFor($provider));
        $provider->delete();

        return response()->json(['deleted' => true]);
    }

    public function models(Request $request, ?AiProvider $provider = null): JsonResponse
    {
        $data = $request->validate([
            'preset' => ['nullable', 'string', 'in:'.implode(',', array_keys(AiProvider::PRESETS))],
            'base_url' => ['nullable', 'url', 'max:200'],
            'api_key' => ['nullable', 'string', 'max:400'],
        ]);

        if ($provider instanceof AiProvider) {
            abort_unless($provider->user_id === $request->user()->id, 403);

            $credentials = new ProviderCredentials(
                providerId: $provider->id,
                name: $provider->name,
                preset: $provider->preset,
                baseUrl: $provider->base_url,
                apiKey: (string) $provider->api_key,
            );
        } else {
            $preset = $data['preset'] ?? 'openai';
            $credentials = new ProviderCredentials(
                providerId: null,
                name: 'Uji koneksi',
                preset: $preset,
                baseUrl: ($data['base_url'] ?? null) ?: AiProvider::defaultBaseUrl($preset),
                apiKey: (string) ($data['api_key'] ?? config('services.openai.key')),
            );
        }

        try {
            $models = (new OpenAiCompatibleClient($credentials))->listModels();

            if ($provider instanceof AiProvider) {
                $provider->update(['last_checked_at' => now(), 'last_error' => null]);
            }

            return response()->json([
                'count' => count($models),
                'models' => array_map(fn ($model): array => [
                    'id' => $model->id,
                    'label' => $model->label,
                    'kind' => $model->kind,
                ], array_slice($models, 0, 60)),
            ]);
        } catch (AiException $exception) {
            if ($provider instanceof AiProvider) {
                $provider->update(['last_checked_at' => now(), 'last_error' => $exception->getMessage()]);
            }

            return response()->json(['message' => $exception->getMessage()], 422);
        }
    }

    /**
     * @return array{name: string, preset: string, base_url: string|null, api_key: string}
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'preset' => ['required', 'string', 'in:'.implode(',', array_keys(AiProvider::PRESETS))],
            'base_url' => ['nullable', 'url', 'max:200'],
            'api_key' => ['required', 'string', 'max:400'],
            'is_default' => ['nullable', 'boolean'],
        ]);
    }

    private function credentialsFor(AiProvider $provider): ProviderCredentials
    {
        return new ProviderCredentials(
            providerId: $provider->id,
            name: $provider->name,
            preset: $provider->preset,
            baseUrl: $provider->base_url,
            apiKey: (string) $provider->api_key,
        );
    }

    private function ensureSingleDefault(Request $request, AiProvider $provider): void
    {
        if (! $provider->is_default) {
            return;
        }

        $request->user()->aiProviders()
            ->whereKeyNot($provider->id)
            ->update(['is_default' => false]);
    }
}
