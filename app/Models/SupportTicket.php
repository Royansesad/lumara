<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string $category
 * @property string $subject
 * @property string $body
 * @property string $status
 * @property-read User|null $user
 */
#[Fillable(['user_id', 'category', 'subject', 'body', 'status', 'closed_at'])]
class SupportTicket extends Model
{
    public const STATUS_OPEN = 'terbuka';

    public const STATUS_IN_PROGRESS = 'diproses';

    public const STATUS_CLOSED = 'selesai';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'closed_at' => 'datetime',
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
