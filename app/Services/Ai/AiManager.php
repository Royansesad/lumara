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

    /**
     * Kredensial provider yang disimpan pengguna. `providerId` null memakai
     * provider default/aktif seperti sebelumnya; id eksplisit memilih satu
     * provider tersimpan untuk model custom.
     */
    public function credentialsForProvider(User $user, ?int $providerId = null): ProviderCredentials
    {
        if ($providerId === null) {
            return $this->credentialsFor($user);
        }

        $provider = $user->aiProviders()
            ->where('enabled', true)
            ->whereKey($providerId)
            ->get()
            ->first(fn (AiProvider $candidate): bool => $candidate->hasKey());

        if (! $provider instanceof AiProvider) {
            throw new AiException('Provider AI yang dipilih tidak aktif, bukan milik Anda, atau tidak memiliki kunci API.');
        }

        return new ProviderCredentials(
            providerId: $provider->id,
            name: $provider->name,
            preset: $provider->preset,
            baseUrl: $provider->base_url,
            apiKey: (string) $provider->api_key,
        );
    }

    public function clientFor(User $user): OpenAiCompatibleClient
    {
        return new OpenAiCompatibleClient($this->credentialsFor($user));
    }

    public function clientForProvider(User $user, ?int $providerId = null): OpenAiCompatibleClient
    {
        return new OpenAiCompatibleClient($this->credentialsForProvider($user, $providerId));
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

    /**
     * Model gambar aktif: pilih model gambar yang dilaporkan provider lebih
     * dulu, lalu model gambar ter-seed untuk preset, lalu fallback per preset.
     * Tidak mengasumsikan Gemini atau gpt-image-1.
     */
    public function imageModel(User $user, ?int $providerId = null): string
    {
        $credentials = null;

        try {
            $credentials = $this->credentialsForProvider($user, $providerId);

            foreach ($this->modelsFor($credentials) as $model) {
                if ($model->kind === 'image') {
                    return $model->id;
                }
            }
        } catch (AiException) {
            // Fall through to seeded/fallback image models.
        }

        $preset = $credentials !== null ? $credentials->effectivePreset() : 'platform';

        $seeded = AiModel::query()
            ->where('is_active', true)
            ->where('kind', 'image')
            ->whereIn('provider_preset', [$preset, 'platform'])
            ->orderByDesc('is_default')
            ->orderBy('sort')
            ->value('slug');

        if (is_string($seeded) && $seeded !== '') {
            return $seeded;
        }

        $fallbacks = AiProvider::imageModelFallbacks($preset);

        return $fallbacks[0] ?? '';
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
