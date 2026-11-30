<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $user_id
 * @property string $theme
 * @property string $language
 * @property string $density
 * @property string $editor_font
 * @property bool $reduce_motion
 * @property string $default_mode
 * @property bool $email_digest
 * @property bool $notify_product
 * @property bool $notify_usage
 * @property bool $notify_security
 */
#[Fillable([
    'user_id', 'theme', 'language', 'density', 'editor_font', 'reduce_motion',
    'default_mode', 'email_digest', 'notify_product', 'notify_usage', 'notify_security', 'meta',
])]
class UserPreference extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'reduce_motion' => 'boolean',
            'email_digest' => 'boolean',
            'notify_product' => 'boolean',
            'notify_usage' => 'boolean',
            'notify_security' => 'boolean',
            'meta' => 'array',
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
