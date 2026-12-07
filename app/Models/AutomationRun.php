<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $automation_rule_id
 * @property int|null $user_id
 * @property string $status
 * @property string|null $output
 * @property int|null $duration_ms
 * @property Carbon|null $created_at
 * @property-read User|null $user
 */
#[Fillable(['automation_rule_id', 'user_id', 'status', 'output', 'duration_ms'])]
class AutomationRun extends Model
{
    public const STATUS_SUCCEEDED = 'selesai';

    public const STATUS_FAILED = 'gagal';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'duration_ms' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<AutomationRule, $this>
     */
    public function rule(): BelongsTo
    {
        return $this->belongsTo(AutomationRule::class, 'automation_rule_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
