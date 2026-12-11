<?php

namespace App\Providers;

use App\Mail\Transport\MailjetTransport;
use App\Services\QueueHealth;
use App\Services\RealtimeAvailability;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\DevCommands;
use Illuminate\Http\Request;
use Illuminate\Queue\Events\JobProcessing;
use Illuminate\Queue\Events\Looping;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureMail();
        $this->configureRateLimiting();
        $this->disableUnreachableRealtime();
        $this->recordQueueHeartbeat();
        $this->registerDevProcesses();
    }

    /**
     * Menyimpan tanda hidup worker antrean agar admin bisa melihat kapan
     * terakhir kali antrean benar-benar diproses.
     */
    protected function recordQueueHeartbeat(): void
    {
        $lastWrite = null;

        Event::listen([JobProcessing::class, Looping::class], function () use (&$lastWrite): void {
            if ($lastWrite !== null && now()->getTimestamp() - $lastWrite < 60) {
                return;
            }

            $lastWrite = now()->getTimestamp();

            Cache::put(QueueHealth::HEARTBEAT_KEY, $lastWrite, now()->addHour());
        });
    }

    /**
     * Perintah terjadwal (reap generasi tertahan dan pembersihan berkala)
     * ikut berjalan di runner dev.
     */
    protected function registerDevProcesses(): void
    {
        // Default framework memakai --tries=1 --timeout=0, sehingga retry job
        // gambar tidak pernah berjalan di lingkungan dev.
        DevCommands::artisan('queue:listen --tries=3 --timeout=300', 'queue');
        DevCommands::artisan('schedule:work', 'schedule');
    }

    /**
     * Reverb yang tidak menerima koneksi tidak boleh membuat antrean menyiarkan
     * event dan mengulanginya terus-menerus.
     */
    protected function disableUnreachableRealtime(): void
    {
        if (config('broadcasting.default') === 'reverb' && ! app(RealtimeAvailability::class)->enabled()) {
            config(['broadcasting.default' => 'null']);
        }
    }

    /**
     * Batasi laju permintaan API per token, bukan per IP.
     */
    protected function configureRateLimiting(): void
    {
        RateLimiter::for('api-token', fn (Request $request): Limit => Limit::perMinute(60)
            ->by((string) (data_get($request->attributes->get('apiToken'), 'id') ?? $request->ip())));
    }

    /**
     * Register the Mailjet transport used for verification and OTP email.
     */
    protected function configureMail(): void
    {
        Mail::extend('mailjet', fn (): MailjetTransport => new MailjetTransport(
            key: config('services.mailjet.key'),
            secret: config('services.mailjet.secret'),
            sandbox: filter_var(config('services.mailjet.sandbox', false), FILTER_VALIDATE_BOOLEAN),
            endpoint: (string) config('services.mailjet.endpoint', 'https://api.mailjet.com/v3.1/send'),
        ));
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
