<?php

namespace App\Notifications;

use App\Mail\VerifyEmailMail;
use Illuminate\Auth\Notifications\VerifyEmail as BaseVerifyEmail;
use Illuminate\Contracts\Mail\Mailable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\Config;

class VerifyEmail extends BaseVerifyEmail
{
    /**
     * Build the branded verification email for the given notifiable.
     *
     * @param  mixed  $notifiable
     */
    public function toMail($notifiable): Mailable|MailMessage
    {
        $verificationUrl = $this->verificationUrl($notifiable);

        if (static::$toMailCallback) {
            return call_user_func(static::$toMailCallback, $notifiable, $verificationUrl);
        }

        $recipient = $notifiable->routeNotificationFor('mail', $this)
            ?? $notifiable->getEmailForVerification();

        return (new VerifyEmailMail(
            name: (string) ($notifiable->name ?? 'Kreator'),
            url: $verificationUrl,
            expiresIn: (int) Config::get('auth.verification.expire', 60),
        ))->to($recipient);
    }
}
