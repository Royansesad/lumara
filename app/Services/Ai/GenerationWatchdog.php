<?php

namespace App\Services\Ai;

use App\Models\Generation;

/**
 * Menjaga agar generasi yang tidak pernah disentuh worker antrean tidak
 * berputar selamanya di status queued/processing.
 */
class GenerationWatchdog
{
    public const int TIMEOUT_MINUTES = 10;

    public const string TIMEOUT_MESSAGE = 'Generasi tidak diproses karena worker antrean tidak berjalan. Nyalakan `php artisan queue:work` lalu coba lagi.';

    public function reap(Generation $generation): Generation
    {
        if (! $this->isHung($generation)) {
            return $generation;
        }

        $generation->update([
            'status' => 'failed',
            'error' => self::TIMEOUT_MESSAGE,
        ]);

        return $generation;
    }

    private function isHung(Generation $generation): bool
    {
        if (! in_array($generation->status, ['queued', 'processing'], true)) {
            return false;
        }

        return $generation->updated_at?->lt(now()->subMinutes(self::TIMEOUT_MINUTES)) ?? false;
    }
}
