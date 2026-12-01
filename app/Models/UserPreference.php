<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $user_id
 * @property string $theme
 * @property string $accent
 * @property string $answer_style
 * @property string $temperature
 * @property bool $show_usage
 * @property bool $include_references
 * @property bool $format_output
 * @property bool $high_contrast
 * @property bool $quick_launcher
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
    'user_id', 'theme', 'accent', 'language', 'density', 'editor_font', 'reduce_motion',
    'default_mode', 'email_digest', 'notify_product', 'notify_usage', 'notify_security', 'meta',
    'answer_style', 'temperature', 'show_usage', 'include_references', 'format_output',
    'high_contrast', 'quick_launcher',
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
            'show_usage' => 'boolean',
            'include_references' => 'boolean',
            'format_output' => 'boolean',
            'high_contrast' => 'boolean',
            'quick_launcher' => 'boolean',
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
