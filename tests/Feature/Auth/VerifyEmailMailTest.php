<?php

use App\Mail\VerifyEmailMail;
use App\Models\User;
use App\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Notification;

test('verification email uses the branded mailable', function () {
    Notification::fake();

    $user = User::factory()->unverified()->create();

    $user->sendEmailVerificationNotification();

    Notification::assertSentTo($user, VerifyEmail::class, function (VerifyEmail $notification, array $channels, User $notifiable): bool {
        $mail = $notification->toMail($notifiable);

        return $mail instanceof VerifyEmailMail
            && $channels === ['mail']
            && $mail->hasTo($notifiable->email)
            && $mail->hasSubject('Verifikasi email Anda · Lumara AI')
            && str_contains($mail->url, '/email/verify/');
    });
});

test('verification email renders proper html and text parts', function () {
    $mail = new VerifyEmailMail('Rian Pratama', 'https://lumara.test/email/verify/1/abc?signature=xyz', 60);

    expect($mail->render())
        ->toContain('Rian Pratama')
        ->toContain('https://lumara.test/email/verify/1/abc?signature=xyz')
        ->toContain('60 menit');

    expect(view('mail.verify-email-text', [
        'name' => 'Rian Pratama',
        'url' => 'https://lumara.test/email/verify/1/abc?signature=xyz',
        'expiresIn' => 60,
    ])->render())->toContain('https://lumara.test/email/verify/1/abc?signature=xyz');
});

test('resending verification works after the notification is overridden', function () {
    Notification::fake();

    $user = User::factory()->unverified()->create();

    $this->actingAs($user)
        ->post(route('verification.send'))
        ->assertRedirect(route('home'));

    Notification::assertSentTo($user, VerifyEmail::class);
});
