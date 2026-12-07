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
 * @property array<int, string>|null $abilities
 * @property Carbon|null $expires_at
 * @property Carbon|null $last_used_at
 * @property Carbon|null $revoked_at
 * @property Carbon|null $created_at
 * @property-read User|null $user
 */
#[Fillable(['user_id', 'name', 'prefix', 'token_hash', 'last_four', 'abilities', 'expires_at', 'last_used_at', 'revoked_at'])]
class ApiToken extends Model
{
    /**
     * Scopes a token may be limited to.
     *
     * @var array<string, string>
     */
    public const ABILITIES = [
        'models' => 'Membaca katalog model (/v1/models)',
        'me' => 'Membaca identitas token (/v1/me)',
        'chat' => 'Mengirim permintaan inferensi chat',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'abilities' => 'array',
            'expires_at' => 'datetime',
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

    public function isExpired(): bool
    {
        return $this->expires_at !== null && $this->expires_at->isPast();
    }

    public function isUsable(): bool
    {
        return ! $this->isRevoked() && ! $this->isExpired();
    }

    public function status(): string
    {
        return match (true) {
            $this->isRevoked() => 'dicabut',
            $this->isExpired() => 'kedaluwarsa',
            default => 'aktif',
        };
    }

    /**
     * A token without explicit scopes keeps full access for backwards compatibility.
     */
    public function allows(string $ability): bool
    {
        $abilities = $this->abilities;

        if ($abilities === null || $abilities === []) {
            return true;
        }

        return in_array('*', $abilities, true) || in_array($ability, $abilities, true);
    }

    /**
     * Issue a new personal API token and return the model with its plain text.
     *
     * @param  array<int, string>  $abilities
     * @return array{token: self, plain: string}
     */
    public static function issue(User $user, string $name, ?\DateTimeInterface $expiresAt = null, array $abilities = ['*']): array
    {
        $random = Str::random(40);
        $plain = 'lum_'.Str::lower(Str::random(6)).'_'.$random;

        $token = self::query()->create([
            'user_id' => $user->id,
            'name' => $name,
            'prefix' => substr($plain, 0, 14),
            'token_hash' => hash('sha256', $plain),
            'last_four' => substr($plain, -4),
            'abilities' => $abilities,
            'expires_at' => $expiresAt,
        ]);

        return ['token' => $token, 'plain' => $plain];
    }

    public static function findValid(string $plain): ?self
    {
        return self::query()
            ->where('token_hash', hash('sha256', $plain))
            ->whereNull('revoked_at')
            ->where(fn ($query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->first();
    }
}
