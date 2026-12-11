<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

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
 * @property string|null $prompt_excerpt
 * @property string|null $guardrail_signal
 * @property string|null $risk_level
 * @property string|null $risk_signal
 * @property string|null $moderation_status
 * @property string|null $moderation_reason
 * @property Carbon|null $moderation_reviewed_at
 * @property int|null $moderation_reviewed_by
 * @property int|null $moderation_assigned_to
 * @property int|null $api_token_id
 * @property-read User|null $user
 * @property-read User|null $assignedModerator
 * @property-read User|null $reviewedBy
 * @property-read ApiToken|null $apiToken
 */
#[Fillable([
    'user_id', 'ai_provider_id', 'model_slug', 'preset', 'kind', 'tokens_in',
    'tokens_out', 'cost', 'latency_ms', 'status', 'error', 'moderation_status',
    'moderation_reason', 'moderation_reviewed_at', 'moderation_reviewed_by',
    'prompt_excerpt', 'guardrail_signal', 'risk_level', 'risk_signal',
    'moderation_assigned_to', 'api_token_id',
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

    /**
     * @return BelongsTo<User, $this>
     */
    public function assignedModerator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'moderation_assigned_to');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'moderation_reviewed_by');
    }

    /**
     * @return BelongsTo<ApiToken, $this>
     */
    public function apiToken(): BelongsTo
    {
        return $this->belongsTo(ApiToken::class);
    }
}
