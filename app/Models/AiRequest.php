<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int|null $user_id
 * @property int|null $ai_provider_id
 * @property string|null $model_slug
 * @property string $preset
 * @property string $kind
 * @property int $tokens_in
 * @property int $tokens_out
 * @property float $cost
 * @property int|null $latency_ms
 * @property string $status
 * @property string|null $error
 * @property-read User|null $user
 */
#[Fillable([
    'user_id', 'ai_provider_id', 'model_slug', 'preset', 'kind', 'tokens_in',
    'tokens_out', 'cost', 'latency_ms', 'status', 'error', 'moderation_status',
    'moderation_reason', 'moderation_reviewed_at', 'moderation_reviewed_by',
])]
class AiRequest extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'cost' => 'float',
            'moderation_reviewed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
