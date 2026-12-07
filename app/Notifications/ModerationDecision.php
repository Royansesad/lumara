<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ModerationDecision extends Notification
{
    use Queueable;

    public function __construct(
        public readonly int $requestId,
        public readonly string $decision,
        public readonly ?string $reason = null,
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $message = (new MailMessage)
            ->subject('Keputusan moderasi untuk permintaan #'.$this->requestId)
            ->greeting('Halo '.($notifiable->name ?? 'Kreator').',');

        if ($this->decision === 'ditolak') {
            $message->line('Permintaan inferensi Anda ditolak setelah tinjauan moderasi.')
                ->line('Alasan: '.($this->reason ?? 'Tidak disebutkan.'));
        } elseif ($this->decision === 'perlu_tinjau') {
            $message->line('Permintaan inferensi Anda ditandai untuk tinjauan lanjutan oleh tim moderasi.');
        } else {
            $message->line('Permintaan inferensi Anda telah disetujui setelah tinjauan moderasi.');
        }

        return $message->action('Buka Lumara', url('/dashboard'));
    }
}
