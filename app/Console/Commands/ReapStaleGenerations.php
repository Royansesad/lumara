<?php

namespace App\Console\Commands;

use App\Models\Generation;
use App\Services\Ai\GenerationWatchdog;
use Illuminate\Console\Command;

class ReapStaleGenerations extends Command
{
    protected $signature = 'generations:reap-stale';

    protected $description = 'Tandai generasi yang tertahan di antrean sebagai gagal';

    public function handle(GenerationWatchdog $watchdog): int
    {
        $stale = Generation::query()
            ->whereIn('status', ['queued', 'processing'])
            ->where('updated_at', '<=', now()->subMinutes(GenerationWatchdog::TIMEOUT_MINUTES))
            ->get();

        $stale->each(fn (Generation $generation): Generation => $watchdog->reap($generation));

        $this->components->info($stale->count().' generasi tertahan ditandai gagal.');

        return self::SUCCESS;
    }
}
