<?php

namespace App\Providers;

use App\Mail\Transport\MailjetTransport;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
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
