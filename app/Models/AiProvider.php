<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string $name
 * @property string $preset
 * @property string $base_url
 * @property string|null $api_key
 * @property bool $is_default
 * @property bool $enabled
 * @property Carbon|null $last_checked_at
 * @property string|null $last_error
 */
#[Fillable(['user_id', 'name', 'preset', 'base_url', 'api_key', 'is_default', 'enabled', 'last_checked_at', 'last_error'])]
#[Hidden(['api_key'])]
class AiProvider extends Model
{
    public const PRESETS = [
        'openai' => 'OpenAI',
        'gemini' => 'Google Gemini',
        'openrouter' => 'OpenRouter',
        'cloudflare' => 'Cloudflare Workers AI',
        'groq' => 'Groq',
        'deepseek' => 'DeepSeek',
        'mistral' => 'Mistral AI',
        'xai' => 'xAI (Grok)',
        'together' => 'Together AI',
        'custom' => 'Custom (OpenAI compatible)',
    ];

    public const GEMINI_NATIVE_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

    /**
     * Model gambar Gemini yang dipakai sebagai fallback saat endpoint belum
     * melaporkan daftar model (mis. gagal sesaat atau kuota penuh).
     *
     * @var array<int, string>
     */
    public const GEMINI_IMAGE_MODELS = [
        'gemini-2.5-flash-image',
        'gemini-3-pro-image-preview',
        'gemini-3.1-flash-image',
    ];

    /**
     * Model gambar fallback per preset provider. Hanya dipakai ketika endpoint
     * provider tidak mengembalikan daftar model gambar; pilihan utama tetap
     * model yang dilaporkan provider. Preset custom kosong karena tidak ada
     * model yang bisa dipastikan tersedia di gateway pihak ketiga.
     *
     * @var array<string, array<int, string>>
     */
    public const IMAGE_MODEL_FALLBACKS = [
        'openai' => ['gpt-image-1', 'dall-e-3'],
        'gemini' => self::GEMINI_IMAGE_MODELS,
        'openrouter' => [
            'google/gemini-2.5-flash-image',
            'google/gemini-3-pro-image-preview',
            'openai/gpt-image-1',
            'black-forest-labs/flux.2-pro',
        ],
        'cloudflare' => ['@cf/black-forest-labs/flux-1-schnell'],
        'groq' => [],
        'deepseek' => [],
        'mistral' => [],
        'xai' => ['grok-2-image'],
        'together' => [],
        'custom' => [],
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'api_key' => 'encrypted',
            'is_default' => 'boolean',
            'enabled' => 'boolean',
            'last_checked_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<AiModel, $this>
     */
    public function models(): HasMany
    {
        return $this->hasMany(AiModel::class);
    }

    public function hasKey(): bool
    {
        return filled($this->api_key);
    }

    public function maskedKey(): string
    {
        $key = (string) $this->api_key;

        if ($key === '') {
            return 'Tidak ada kunci';
        }

        return str($key)->substr(0, 6).'••••'.str($key)->substr(-4);
    }

    public static function defaultBaseUrl(string $preset): string
    {
        return match ($preset) {
            'gemini' => self::GEMINI_NATIVE_BASE_URL.'/openai',
            'openrouter' => 'https://openrouter.ai/api/v1',
            'cloudflare' => 'https://api.cloudflare.com/client/v4/accounts/YOUR_ACCOUNT_ID/ai/v1',
            'groq' => 'https://api.groq.com/openai/v1',
            'deepseek' => 'https://api.deepseek.com/v1',
            'mistral' => 'https://api.mistral.ai/v1',
            'xai' => 'https://api.x.ai/v1',
            'together' => 'https://api.together.xyz/v1',
            'custom' => 'https://api.example.com/v1',
            default => 'https://api.openai.com/v1',
        };
    }

    /**
     * Model gambar fallback untuk sebuah preset provider.
     *
     * @return array<int, string>
     */
    public static function imageModelFallbacks(string $preset): array
    {
        return self::IMAGE_MODEL_FALLBACKS[$preset] ?? [];
    }

    /**
     * Preset efektif setelah mempertimbangkan base URL, bukan hanya kolom preset.
     * Provider custom yang mengarah ke Gemini/OpenRouter/OpenAI tetap terdeteksi.
     */
    public static function effectivePreset(string $preset, ?string $baseUrl = null): string
    {
        $baseUrl = strtolower((string) $baseUrl);

        if (str_contains($baseUrl, 'generativelanguage.googleapis.com')) {
            return 'gemini';
        }

        if (str_contains($baseUrl, 'openrouter.ai')) {
            return 'openrouter';
        }

        if (str_contains($baseUrl, 'api.openai.com')) {
            return 'openai';
        }

        if (str_contains($baseUrl, 'api.cloudflare.com')) {
            return 'cloudflare';
        }

        foreach ([
            'api.groq.com' => 'groq',
            'api.deepseek.com' => 'deepseek',
            'api.mistral.ai' => 'mistral',
            'api.x.ai' => 'xai',
            'api.together.xyz' => 'together',
        ] as $host => $detected) {
            if (str_contains($baseUrl, $host)) {
                return $detected;
            }
        }

        return $preset === '' ? 'custom' : $preset;
    }
}
