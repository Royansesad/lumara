<?php

namespace App\Services\Ai;

use App\Models\AiModel;
use App\Models\AiProvider;
use App\Models\User;
use App\Services\Ai\Dto\ModelInfo;
use App\Services\Ai\Dto\ProviderCredentials;
use App\Services\Ai\Dto\Usage;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;

class AiManager
{
    public function credentialsFor(User $user): ProviderCredentials
    {
        $provider = $user->aiProviders()
            ->where('enabled', true)
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->get()
            ->first(fn (AiProvider $candidate): bool => $candidate->hasKey());

        if ($provider instanceof AiProvider) {
            return new ProviderCredentials(
                providerId: $provider->id,
                name: $provider->name,
                preset: $provider->preset,
                baseUrl: $provider->base_url,
                apiKey: (string) $provider->api_key,
            );
        }

        $platformKey = (string) config('services.openai.key');

        if ($platformKey !== '') {
            return new ProviderCredentials(
                providerId: null,
                name: 'Lumara Platform',
                preset: 'openai',
                baseUrl: (string) config('services.openai.base_url'),
                apiKey: $platformKey,
                isPlatform: true,
            );
        }

        throw new AiException(
            'Belum ada provider AI aktif. Buka Pengaturan → Provider AI, lalu tambahkan kunci OpenAI, OpenRouter, atau endpoint custom.'
        );
    }

    public function clientFor(User $user): OpenAiCompatibleClient
    {
        return new OpenAiCompatibleClient($this->credentialsFor($user));
    }

    public function hasProvider(User $user): bool
    {
        try {
            $this->credentialsFor($user);

            return true;
        } catch (AiException) {
            return false;
        }
    }

    /**
     * Models exposed by the provider endpoint, cached so page renders stay fast.
     *
     * @return array<int, ModelInfo>
     */
    public function modelsFor(ProviderCredentials $credentials): array
    {
        $key = $this->modelsCacheKey($credentials);

        try {
            /** @var array<int, array<string, mixed>> $rows */
            $rows = Cache::remember(
                $key,
                now()->addMinutes(10),
                fn (): array => array_map(
                    fn (ModelInfo $model): array => $model->toArray(),
                    (new OpenAiCompatibleClient($credentials))->listModels(),
                ),
            );
        } catch (AiException|ConnectionException) {
            Cache::put($key, [], now()->addMinutes(2));

            return [];
        }

        return array_values(array_map(
            fn (array $row): ModelInfo => ModelInfo::fromArray($row),
            array_filter($rows, 'is_array'),
        ));
    }

    /**
     * Hapus cache daftar model setelah kredensial provider berubah.
     */
    public function forgetModelsFor(ProviderCredentials $credentials): void
    {
        Cache::forget($this->modelsCacheKey($credentials));
    }

    private function modelsCacheKey(ProviderCredentials $credentials): string
    {
        return 'provider-models:v2:'.md5($credentials->preset.'|'.$credentials->baseUrl.'|'.substr($credentials->apiKey, -8));
    }

    public function defaultModel(User $user): string
    {
        $credentials = $this->credentialsFor($user);

        $chatModels = array_values(array_filter(
            $this->modelsFor($credentials),
            fn (ModelInfo $model): bool => $model->kind === 'chat',
        ));

        $preferred = $credentials->preset === 'gemini'
            ? (string) config('services.gemini.model', 'gemini-2.5-flash')
            : (string) config('services.openai.model', 'gpt-4o-mini');

        foreach ([$preferred, 'openai/'.$preferred] as $candidate) {
            foreach ($chatModels as $model) {
                if ($model->id === $candidate) {
                    return $model->id;
                }
            }
        }

        if ($chatModels !== []) {
            return $chatModels[0]->id;
        }

        $model = AiModel::query()
            ->where('is_active', true)
            ->whereIn('provider_preset', [$credentials->preset, 'platform'])
            ->orderByDesc('is_default')
            ->orderBy('sort')
            ->value('slug');

        return $model ?: $preferred;
    }

    public function imageModel(User $user): string
    {
        $fallback = 'gpt-image-1';

        try {
            $credentials = $this->credentialsFor($user);

            if ($credentials->preset === 'gemini') {
                $fallback = AiProvider::GEMINI_IMAGE_MODELS[0];
            }

            foreach ($this->modelsFor($credentials) as $model) {
                if ($model->kind === 'image') {
                    return $model->id;
                }
            }
        } catch (AiException) {
            // Fall through to the default image model.
        }

        return $fallback;
    }

    /**
     * @return array<int, array{id: string, label: string, kind: string, pricing: float, context: int|null}>
     */
    public function catalog(User $user): array
    {
        try {
            $credentials = $this->credentialsFor($user);
        } catch (AiException) {
            // Tanpa provider pun katalog tetap menampilkan model preset yang terdaftar
            // agar pemilih model tidak kosong saat onboarding.
            return $this->seededCatalog(['platform', ...array_keys(AiProvider::PRESETS)]);
        }

        $models = $this->modelsFor($credentials);

        if ($models !== []) {
            return array_map(fn (ModelInfo $model): array => [
                'id' => $model->id,
                'label' => $model->label,
                'kind' => $model->kind,
                'pricing' => 0.0,
                'context' => $model->contextWindow,
            ], $models);
        }

        return $this->seededCatalog([$credentials->preset, 'platform']);
    }

    /**
     * @param  array<int, string>  $presets
     * @return array<int, array{id: string, label: string, kind: string, pricing: float, context: int|null}>
     */
    private function seededCatalog(array $presets): array
    {
        return AiModel::query()
            ->where('is_active', true)
            ->whereIn('provider_preset', $presets)
            ->orderByDesc('is_default')
            ->orderBy('sort')
            ->get()
            ->map(fn (AiModel $model): array => [
                'id' => $model->slug,
                'label' => $model->label,
                'kind' => $model->kind,
                'pricing' => (float) $model->input_cost_per_1k,
                'context' => $model->context_window,
            ])
            ->values()
            ->all();
    }

    public function costFor(string $modelSlug, Usage $usage): float
    {
        $model = AiModel::query()->where('slug', $modelSlug)->orderByDesc('is_default')->first();

        if (! $model instanceof AiModel) {
            return 0.0;
        }

        return round(
            ($usage->promptTokens / 1000) * (float) $model->input_cost_per_1k
            + ($usage->completionTokens / 1000) * (float) $model->output_cost_per_1k,
            4,
        );
    }
}
