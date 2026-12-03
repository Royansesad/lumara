<?php

namespace App\Services;

use App\Models\Generation;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class QueueHealth
{
    public const int STALE_MINUTES = 5;

    public const int WARNING_MINUTES = 5;

    public const string HEARTBEAT_KEY = 'queue:heartbeat';

    /**
     * Memeriksa apakah job di antrean benar-benar diproses, bukan sekadar
     * membaca driver dari konfigurasi.
     *
     * @return array{ready: bool, detail: string}
     */
    public function readiness(): array
    {
        $driver = (string) config('queue.default');

        if ($driver === 'sync') {
            return ['ready' => false, 'detail' => 'driver: sync — tidak ada worker antrean terpisah'];
        }

        if ($driver !== 'database') {
            return ['ready' => true, 'detail' => 'driver: '.$driver.' — status worker tidak dapat dipantau dari aplikasi'];
        }

        $staleBefore = now()->subMinutes(self::STALE_MINUTES)->getTimestamp();
        $jobs = $this->jobsTable();
        $pending = (clone $jobs)->whereNull('reserved_at')->count();
        $stale = (clone $jobs)
            ->whereNull('reserved_at')
            ->where('available_at', '<=', $staleBefore)
            ->count();

        if ($stale > 0) {
            return [
                'ready' => false,
                'detail' => $stale.' job menunggu lebih dari '.self::STALE_MINUTES.' menit — worker antrean tidak berjalan',
            ];
        }

        return [
            'ready' => true,
            'detail' => ($pending === 0
                ? 'driver: database · antrean kosong'
                : 'driver: database · '.$pending.' job menunggu').$this->lastActivity(),
        ];
    }

    public function failedJobs(): int
    {
        if (config('queue.default') !== 'database') {
            return 0;
        }

        return $this->table((string) config('queue.failed.table', 'failed_jobs'))->count();
    }

    public function stalledGenerations(): int
    {
        return Generation::query()
            ->whereIn('status', ['queued', 'processing'])
            ->where('updated_at', '<=', now()->subMinutes(self::WARNING_MINUTES))
            ->count();
    }

    private function lastActivity(): string
    {
        $heartbeat = Cache::get(self::HEARTBEAT_KEY);

        if (! is_numeric($heartbeat)) {
            return ' · belum ada aktivitas worker terpantau';
        }

        return ' · worker terakhir aktif '.Carbon::createFromTimestamp((int) $heartbeat)->diffForHumans();
    }

    private function jobsTable(): Builder
    {
        return $this->table((string) config('queue.connections.database.table', 'jobs'));
    }

    private function table(string $table): Builder
    {
        return DB::connection(config('queue.connections.database.connection') ?: config('database.default'))->table($table);
    }
}
