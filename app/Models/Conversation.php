<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $uuid
 * @property int $user_id
 * @property int|null $project_id
 * @property int|null $ai_provider_id
 * @property string $title
 * @property string $mode
 * @property string $status
 * @property string|null $share_token
 * @property string|null $model_slug
 * @property int $tokens_in
 * @property int $tokens_out
 * @property bool $is_favorite
 * @property bool $is_pinned
 * @property Carbon|null $last_message_at
 * @property array<string, mixed>|null $meta
 */
#[Fillable([
    'uuid', 'user_id', 'project_id', 'ai_provider_id', 'title', 'mode', 'status', 'share_token',
    'model_slug', 'tokens_in', 'tokens_out', 'is_favorite', 'is_pinned', 'last_message_at', 'meta',
])]
class Conversation extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_favorite' => 'boolean',
            'is_pinned' => 'boolean',
            'last_message_at' => 'datetime',
            'meta' => 'array',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Conversation $conversation): void {
            $conversation->uuid ??= (string) Str::uuid();
        });
    }

    public function getRouteKeyName(): string
    {
        return 'uuid';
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

    /**
     * @return HasMany<Message, $this>
     */
    public function messages(): HasMany
    {
        return $this->hasMany(Message::class);
    }
}
