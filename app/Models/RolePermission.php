<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $role
 * @property string $label
 * @property string|null $description
 * @property bool $can_view
 * @property bool $can_edit
 * @property bool $can_delete
 * @property bool $is_locked
 * @property int $sort
 */
#[Fillable(['role', 'label', 'description', 'can_view', 'can_edit', 'can_delete', 'is_locked', 'sort'])]
class RolePermission extends Model
{
    public function getRouteKeyName(): string
    {
        return 'role';
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'can_view' => 'boolean',
            'can_edit' => 'boolean',
            'can_delete' => 'boolean',
            'is_locked' => 'boolean',
        ];
    }

    /**
     * Seed the default role matrix when it has not been configured yet.
     */
    public static function ensureDefaults(): void
    {
        if (self::query()->exists()) {
            return;
        }

        $defaults = [
            ['role' => 'owner', 'label' => 'Pemilik (Owner)', 'description' => 'Kontrol penuh seluruh ekosistem, penagihan, dan kuota', 'can_view' => true, 'can_edit' => true, 'can_delete' => true, 'is_locked' => true, 'sort' => 1],
            ['role' => 'admin', 'label' => 'Admin', 'description' => 'Pengelolaan model, otomasi, dan konfigurasi API', 'can_view' => true, 'can_edit' => true, 'can_delete' => true, 'is_locked' => false, 'sort' => 2],
            ['role' => 'moderator', 'label' => 'Moderator', 'description' => 'Pemeriksaan prompt, penegakan guardrail, dan log audit', 'can_view' => true, 'can_edit' => true, 'can_delete' => false, 'is_locked' => false, 'sort' => 3],
            ['role' => 'finance', 'label' => 'Finance', 'description' => 'Akses laporan finansial, faktur, dan manajemen paket', 'can_view' => true, 'can_edit' => false, 'can_delete' => false, 'is_locked' => false, 'sort' => 4],
        ];

        foreach ($defaults as $role) {
            self::query()->updateOrCreate(['role' => $role['role']], $role);
        }
    }
}
