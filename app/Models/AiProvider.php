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
            'custom' => 'https://api.example.com/v1',
            default => 'https://api.openai.com/v1',
        };
    }
}
