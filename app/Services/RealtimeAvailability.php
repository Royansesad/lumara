<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;

class RealtimeAvailability
{
    /**
     * Realtime hanya aktif bila Reverb dikonfigurasi dan port-nya benar-benar
     * menerima koneksi, supaya browser tidak terus mencoba websocket yang mati.
     */
    public function enabled(): bool
    {
        if (config('broadcasting.default') !== 'reverb') {
            return false;
        }

        $key = (string) config('broadcasting.connections.reverb.key', '');
        $host = (string) config('broadcasting.connections.reverb.options.host', '127.0.0.1');
        $port = (int) config('broadcasting.connections.reverb.options.port', 8080);

        if ($key === '') {
            return false;
        }

        return Cache::remember(
            'reverb:reachable:'.md5($host.'|'.$port),
            now()->addSeconds(30),
            fn (): bool => $this->acceptsConnections($host, $port),
        );
    }

    private function acceptsConnections(string $host, int $port): bool
    {
        $errorCode = 0;
        $errorMessage = '';
        $socket = @fsockopen('tcp://'.$host, $port, $errorCode, $errorMessage, 0.25);

        if ($socket === false) {
            return false;
        }

        fclose($socket);

        return true;
    }
}
