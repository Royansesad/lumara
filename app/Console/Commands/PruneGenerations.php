<?php

namespace App\Console\Commands;

use App\Models\Generation;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class PruneGenerations extends Command
{
    protected $signature = 'generations:prune {--days=30 : Umur minimal generasi yang dihapus}';

    protected $description = 'Hapus generasi lama beserta berkas gambarnya';

    public function handle(): int
    {
        $cutoff = now()->subDays((int) $this->option('days'));
        $deleted = 0;

        Generation::query()
            ->whereIn('status', ['completed', 'failed'])
            ->where('is_favorite', false)
            ->where('created_at', '<=', $cutoff)
            ->lazyById(100)
            ->each(function (Generation $generation) use (&$deleted): void {
                $paths = array_filter([
                    ...($generation->paths ?? []),
                    $generation->source_path,
                ], fn (?string $path): bool => is_string($path) && ! str_starts_with($path, 'http'));

                Storage::disk('public')->delete($paths);

                $generation->delete();
                $deleted++;
            });

        $this->components->info($deleted.' generasi lama dihapus.');

        return self::SUCCESS;
    }
}
