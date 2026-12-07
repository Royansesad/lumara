<?php

use App\Models\AiRequest;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('generations:reap-stale')->everyFiveMinutes();
Schedule::command('generations:prune')->dailyAt('03:00');

Schedule::call(function (): void {
    AiRequest::query()
        ->whereNotNull('prompt_excerpt')
        ->where('created_at', '<', now()->subDays((int) config('moderation.preflight.retention_days', 90)))
        ->update(['prompt_excerpt' => null]);
})->dailyAt('03:15')->description('Purge prompt excerpts outside the moderation retention window');
