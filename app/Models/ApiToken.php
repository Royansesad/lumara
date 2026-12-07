<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string $prefix
 * @property string $token_hash
 * @property string $last_four
 * @property Carbon|null $last_used_at
 * @property Carbon|null $revoked_at
 * @property Carbon|null $created_at
 * @property-read User|null $user
 */
#[Fillable(['user_id', 'name', 'prefix', 'token_hash', 'last_four', 'last_used_at', 'revoked_at'])]
class ApiToken extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'last_used_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isRevoked(): bool
    {
        return $this->revoked_at !== null;
    }

    /**
     * Issue a new personal API token and return the model with its plain text.
     *
     * @return array{token: self, plain: string}
     */
    public static function issue(User $user, string $name): array
    {
        $random = Str::random(40);
        $plain = 'lum_'.Str::lower(Str::random(6)).'_'.$random;

        $token = self::query()->create([
            'user_id' => $user->id,
            'name' => $name,
            'prefix' => substr($plain, 0, 14),
            'token_hash' => hash('sha256', $plain),
            'last_four' => substr($plain, -4),
        ]);

        return ['token' => $token, 'plain' => $plain];
    }

    public static function findValid(string $plain): ?self
    {
        return self::query()
            ->where('token_hash', hash('sha256', $plain))
            ->whereNull('revoked_at')
            ->first();
    }
}
