<?php

use App\Mail\Transport\MailjetTransport;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\Mailer\Exception\TransportException;

beforeEach(function () {
    config([
        'mail.mailers.mailjet.transport' => 'mailjet',
        'services.mailjet.key' => 'test-key',
        'services.mailjet.secret' => 'test-secret',
        'services.mailjet.sandbox' => false,
        'services.mailjet.endpoint' => 'https://api.mailjet.com/v3.1/send',
    ]);

    Mail::forgetMailers();
});

test('mailjet transport posts the message to the send api', function () {
    Http::fake([
        'api.mailjet.com/*' => Http::response(['Messages' => [['Status' => 'success']]]),
    ]);

    Mail::mailer('mailjet')->raw('Halo dari Lumara', function ($message): void {
        $message->to('kreator@example.com', 'Kreator')
            ->subject('Verifikasi email Anda');
    });

    Http::assertSent(function ($request): bool {
        return $request->url() === 'https://api.mailjet.com/v3.1/send'
            && $request->hasHeader('Authorization', 'Basic '.base64_encode('test-key:test-secret'))
            && $request['Messages'][0]['Subject'] === 'Verifikasi email Anda'
            && $request['Messages'][0]['To'][0]['Email'] === 'kreator@example.com'
            && $request['Messages'][0]['To'][0]['Name'] === 'Kreator'
            && str_contains($request['Messages'][0]['TextPart'], 'Halo dari Lumara')
            && $request['Messages'][0]['From']['Email'] === config('mail.from.address');
    });
});

test('mailjet transport throws when the api rejects the message', function () {
    Http::fake([
        'api.mailjet.com/*' => Http::response(['ErrorMessage' => 'Invalid API key'], 401),
    ]);

    Mail::mailer('mailjet')->raw('Halo', function ($message): void {
        $message->to('kreator@example.com')->subject('Tes');
    });
})->throws(TransportException::class, 'Mailjet menolak permintaan (401): Invalid API key');

test('mailjet transport reports a per-message failure status', function () {
    Http::fake([
        'api.mailjet.com/*' => Http::response([
            'Messages' => [[
                'Status' => 'error',
                'Errors' => [['ErrorMessage' => 'Sender domain not verified']],
            ]],
        ]),
    ]);

    Mail::mailer('mailjet')->raw('Halo', function ($message): void {
        $message->to('kreator@example.com')->subject('Tes');
    });
})->throws(TransportException::class, 'Sender domain not verified');

test('mailjet transport logs instead of sending without credentials', function () {
    config([
        'services.mailjet.key' => null,
        'services.mailjet.secret' => null,
    ]);

    Mail::forgetMailers();
    Http::fake();

    Mail::mailer('mailjet')->raw('Halo cadangan', function ($message): void {
        $message->to('kreator@example.com')->subject('Tanpa kredensial');
    });

    Http::assertNothingSent();
});

test('mailjet transport is resolvable as a mailer', function () {
    expect(Mail::mailer('mailjet'))->not->toBeNull()
        ->and(Mail::mailer('mailjet')->getSymfonyTransport())->toBeInstanceOf(MailjetTransport::class);
});
