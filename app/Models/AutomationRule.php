<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $action
 * @property string $schedule
 * @property string $status
 * @property int $runs
 * @property Carbon|null $last_run_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'action', 'schedule', 'status', 'runs', 'last_run_at'])]
class AutomationRule extends Model
{
    public const STATUS_ACTIVE = 'aktif';

    public const STATUS_PAUSED = 'dijeda';

    /**
     * Whitelisted maintenance actions an automation rule may run.
     *
     * @var array<string, array{label: string, description: string, command: string}>
     */
    public const ACTIONS = [
        'cache-clear' => [
            'label' => 'Bersihkan cache aplikasi',
            'description' => 'Hapus cache konfigurasi, cache model provider, dan cache tampilan.',
            'command' => 'cache:clear',
        ],
        'queue-restart' => [
            'label' => 'Restart worker antrean',
            'description' => 'Minta semua worker queue memuat ulang kode tanpa memutus job yang berjalan.',
            'command' => 'queue:restart',
        ],
        'prune-failed-jobs' => [
            'label' => 'Bersihkan job gagal',
            'description' => 'Hapus riwayat job gagal yang lebih tua dari 7 hari.',
            'command' => 'queue:prune-failed',
        ],
        'prune-batches' => [
            'label' => 'Bersihkan batch selesai',
            'description' => 'Hapus data batch yang selesai lebih dari 7 hari lalu.',
            'command' => 'queue:prune-batches',
        ],
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'runs' => 'integer',
            'last_run_at' => 'datetime',
        ];
    }

    public function isActive(): bool
    {
        return $this->status === self::STATUS_ACTIVE;
    }

    /**
     * @return HasMany<AutomationRun, $this>
     */
    public function history(): HasMany
    {
        return $this->hasMany(AutomationRun::class)->latest();
    }

    public static function actionLabel(string $action): string
    {
        return self::ACTIONS[$action]['label'] ?? $action;
    }
}
