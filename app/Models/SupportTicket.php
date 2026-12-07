<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string $category
 * @property string $subject
 * @property string $body
 * @property string $status
 * @property string $priority
 * @property-read User|null $user
 */
#[Fillable(['user_id', 'category', 'subject', 'body', 'status', 'priority', 'closed_at'])]
class SupportTicket extends Model
{
    public const STATUS_OPEN = 'terbuka';

    public const STATUS_IN_PROGRESS = 'diproses';

    public const STATUS_CLOSED = 'selesai';

    public const PRIORITIES = ['rendah', 'normal', 'tinggi', 'kritis'];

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

    /**
     * @return HasMany<SupportTicketReply, $this>
     */
    public function replies(): HasMany
    {
        return $this->hasMany(SupportTicketReply::class)->oldest();
    }

    /**
     * @return HasMany<SupportTicketAttachment, $this>
     */
    public function attachments(): HasMany
    {
        return $this->hasMany(SupportTicketAttachment::class);
    }
}
