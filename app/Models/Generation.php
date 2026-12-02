<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $uuid
 * @property int $user_id
 * @property int|null $project_id
 * @property int|null $ai_provider_id
 * @property string $prompt
 * @property string|null $negative_prompt
 * @property string|null $style
 * @property string $aspect_ratio
 * @property string $kind
 * @property int $count
 * @property string|null $model_slug
 * @property string $status
 * @property array<int, string>|null $paths
 * @property int|null $latency_ms
 * @property string|null $source_path
 * @property string|null $error
 * @property string $cost
 * @property bool $is_favorite
 */
#[Fillable([
    'uuid', 'user_id', 'project_id', 'ai_provider_id', 'prompt', 'negative_prompt', 'style',
    'aspect_ratio', 'kind', 'count', 'model_slug', 'status', 'paths', 'latency_ms', 'source_path',
    'error', 'cost', 'is_favorite',
])]
class Generation extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'paths' => 'array',
            'is_favorite' => 'boolean',
            'cost' => 'float',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Generation $generation): void {
            $generation->uuid ??= (string) Str::uuid();
        });
    }

    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    /**
     * URL tiap gambar hasil. Untuk disk lokal URL dibuat relatif terhadap host yang sedang
     * dipakai, jadi gambar tetap tampil walau APP_URL berbeda dari alamat akses
     * (mis. APP_URL=localhost:8000 tetapi aplikasi dibuka lewat lumara.test).
     *
     * @return array<int, string>
     */
    public function imageUrls(): array
    {
        return collect($this->paths ?? [])
            ->map(function (string $path): string {
                if (str_starts_with($path, 'http')) {
                    return $path;
                }

                $url = Storage::disk('public')->url($path);

                if (config('filesystems.disks.public.driver') !== 'local') {
                    return $url;
                }

                $relative = parse_url($url, PHP_URL_PATH);

                return is_string($relative) && $relative !== '' ? $relative : $url;
            })
            ->all();
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
