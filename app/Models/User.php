<?php

namespace App\Models;

use App\Notifications\VerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string $role
 * @property string|null $headline
 * @property string|null $bio
 * @property string|null $avatar_path
 * @property string $timezone
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $last_seen_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Subscription|null $subscription
 */
#[Fillable(['name', 'email', 'password', 'role', 'headline', 'bio', 'avatar_path', 'timezone', 'last_seen_at', 'is_active', 'workspace_tag'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'last_seen_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return HasMany<AiProvider, $this>
     */
    public function aiProviders(): HasMany
    {
        return $this->hasMany(AiProvider::class);
    }

    /**
     * @return HasMany<Conversation, $this>
     */
    public function conversations(): HasMany
    {
        return $this->hasMany(Conversation::class);
    }

    /**
     * @return HasMany<Project, $this>
     */
    public function projects(): HasMany
    {
        return $this->hasMany(Project::class);
    }

    /**
     * @return HasMany<Generation, $this>
     */
    public function generations(): HasMany
    {
        return $this->hasMany(Generation::class);
    }

    /**
     * @return HasOne<UserPreference, $this>
     */
    public function preference(): HasOne
    {
        return $this->hasOne(UserPreference::class);
    }

    /**
     * @return HasOne<Subscription, $this>
     */
    public function subscription(): HasOne
    {
        return $this->hasOne(Subscription::class)->latestOfMany();
    }

    /**
     * Send the branded Lumara verification email through the configured mailer.
     */
    public function sendEmailVerificationNotification(): void
    {
        $this->notify(new VerifyEmail);
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    /**
     * Roles an administrator may assign from the workspace UI.
     *
     * @return list<string>
     */
    public static function assignableRoles(): array
    {
        return ['user', 'moderator', 'finance', 'admin'];
    }

    /**
     * Resolve a capability (view, edit, delete) from the workspace role matrix.
     */
    public function hasPermission(string $capability = 'view'): bool
    {
        if (! $this->is_active) {
            return false;
        }

        $matrix = self::permissionMatrix();
        $permissions = $matrix[$this->role] ?? null;

        if ($permissions === null) {
            return $this->role === 'admin';
        }

        return (bool) ($permissions['can_'.strtolower($capability)] ?? false);
    }

    /**
     * @return array<string, array{can_view: bool, can_edit: bool, can_delete: bool}>
     */
    private static function permissionMatrix(): array
    {
        RolePermission::ensureDefaults();

        return RolePermission::query()
            ->get(['role', 'can_view', 'can_edit', 'can_delete'])
            ->mapWithKeys(fn (RolePermission $role): array => [
                $role->role => [
                    'can_view' => $role->can_view,
                    'can_edit' => $role->can_edit,
                    'can_delete' => $role->can_delete,
                ],
            ])
            ->all();
    }

    public function isActive(): bool
    {
        return $this->is_active;
    }

    public function firstName(): string
    {
        return str($this->name)->explode(' ')->first() ?? $this->name;
    }
}
