<?php

namespace App\Mail\Transport;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mailer\SentMessage;
use Symfony\Component\Mailer\Transport\AbstractTransport;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;
use Symfony\Component\Mime\Message;
use Symfony\Component\Mime\MessageConverter;
use Throwable;

/**
 * Mailjet v3.1 Send API transport.
 *
 * Uses Mailjet's HTTP API (Basic auth with the API key + secret) so the app does
 * not need an extra mailer dependency. When credentials are missing the message
 * is written to the application log instead of being sent, which keeps the email
 * verification flow testable on a local machine.
 */
class MailjetTransport extends AbstractTransport
{
    public function __construct(
        private readonly ?string $key = null,
        private readonly ?string $secret = null,
        private readonly bool $sandbox = false,
        private readonly string $endpoint = 'https://api.mailjet.com/v3.1/send',
        private readonly int $timeout = 15,
    ) {
        parent::__construct();
    }

    public function __toString(): string
    {
        return 'mailjet';
    }

    protected function doSend(SentMessage $message): void
    {
        $original = $message->getOriginalMessage();

        if (! $original instanceof Message) {
            throw new TransportException('Mailjet hanya mendukung pesan email MIME.');
        }

        $email = MessageConverter::toEmail($original);
        $envelope = $message->getEnvelope();

        $html = $email->getHtmlBody();
        $text = $email->getTextBody();

        if ($html === null && $text === null) {
            throw new TransportException('Email tidak memiliki isi (HTML maupun teks).');
        }

        $to = $this->mapAddresses($email->getTo());

        if ($to === []) {
            $to = $this->mapAddresses($envelope->getRecipients());
        }

        $payload = array_filter([
            'From' => $this->mapAddress($envelope->getSender()),
            'To' => $to,
            'Cc' => $this->mapAddresses($email->getCc()),
            'Bcc' => $this->mapAddresses($email->getBcc()),
            'ReplyTo' => $this->mapAddress($email->getReplyTo()[0] ?? null),
            'Subject' => $email->getSubject() ?? '',
            'TextPart' => $text ?? trim(strip_tags((string) $html)),
            'HTMLPart' => $html,
            'Attachments' => $this->mapAttachments($email),
            'SandboxMode' => $this->sandbox ? true : null,
        ], fn (mixed $value): bool => $value !== null && $value !== [] && $value !== '');

        if (blank($this->key) || blank($this->secret)) {
            Log::warning('Mailjet belum dikonfigurasi: email dicatat ke log, tidak dikirim. Isi MAILJET_API_KEY dan MAILJET_SECRET_KEY.', [
                'to' => array_column($to, 'Email'),
                'subject' => $payload['Subject'] ?? '',
            ]);
            Log::debug('Isi email (Mailjet fallback)', [
                'html' => $html,
                'text' => $payload['TextPart'] ?? null,
            ]);

            return;
        }

        try {
            $response = Http::withBasicAuth((string) $this->key, (string) $this->secret)
                ->timeout($this->timeout)
                ->acceptJson()
                ->post($this->endpoint, ['Messages' => [$payload]]);
        } catch (Throwable $exception) {
            throw new TransportException('Tidak dapat menghubungi Mailjet: '.$exception->getMessage(), 0, $exception);
        }

        if ($response->failed()) {
            throw new TransportException(sprintf(
                'Mailjet menolak permintaan (%d): %s',
                $response->status(),
                $this->errorMessage($response->json()),
            ));
        }

        if ($response->json('Messages.0.Status') !== 'success') {
            throw new TransportException('Mailjet gagal mengirim: '.$this->errorMessage($response->json('Messages.0')));
        }
    }

    /**
     * @param  array<int, Address>  $addresses
     * @return array<int, array{Email: string, Name?: string}>
     */
    private function mapAddresses(array $addresses): array
    {
        $mapped = [];

        foreach ($addresses as $address) {
            if ($address->getAddress() !== '') {
                $mapped[] = $this->mapAddress($address);
            }
        }

        return $mapped;
    }

    /**
     * @return array{Email: string, Name?: string}|null
     */
    private function mapAddress(?Address $address): ?array
    {
        if (! $address instanceof Address || $address->getAddress() === '') {
            return null;
        }

        $mapped = ['Email' => $address->getAddress()];

        if ($address->getName() !== '') {
            $mapped['Name'] = $address->getName();
        }

        return $mapped;
    }

    /**
     * @return array<int, array{ContentType: string, Filename: string, Base64Content: string}>
     */
    private function mapAttachments(Email $email): array
    {
        $attachments = [];

        foreach ($email->getAttachments() as $attachment) {
            $attachments[] = [
                'ContentType' => $attachment->getMediaType().'/'.$attachment->getMediaSubtype(),
                'Filename' => $attachment->getFilename() ?? 'lampiran',
                'Base64Content' => $attachment->bodyToString(),
            ];
        }

        return $attachments;
    }

    private function errorMessage(mixed $body): string
    {
        if (is_string($body) && $body !== '') {
            return $body;
        }

        if (! is_array($body)) {
            return 'Tidak ada detail dari Mailjet.';
        }

        if (is_string($body['ErrorMessage'] ?? null) && $body['ErrorMessage'] !== '') {
            return $body['ErrorMessage'];
        }

        $messages = [];

        foreach ((array) ($body['Errors'] ?? []) as $error) {
            if (is_array($error) && filled($error['ErrorMessage'] ?? null)) {
                $messages[] = (string) $error['ErrorMessage'];
            }
        }

        return $messages === [] ? 'Tidak ada detail dari Mailjet.' : implode('; ', $messages);
    }
}
