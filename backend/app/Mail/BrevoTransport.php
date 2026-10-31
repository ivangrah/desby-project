<?php

namespace App\Mail;

use App\Support\SafeHttp;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mailer\SentMessage;
use Symfony\Component\Mailer\Transport\AbstractTransport;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;
use Symfony\Component\Mime\MessageConverter;

// Envoi via l'API HTTP de Brevo (clé « xkeysib- »), sans passer par le relais SMTP
class BrevoTransport extends AbstractTransport
{
    public function __construct(private string $apiKey)
    {
        parent::__construct();
    }

    protected function doSend(SentMessage $message): void
    {
        /** @var Email $email */
        $email = MessageConverter::toEmail($message->getOriginalMessage());
        $fmt = fn (Address $a) => array_filter(['email' => $a->getAddress(), 'name' => $a->getName() ?: null]);

        $payload = [
            'sender' => $fmt($email->getFrom()[0]),
            'to' => array_map($fmt, $email->getTo()),
            'subject' => $email->getSubject(),
        ];
        if ($email->getHtmlBody()) $payload['htmlContent'] = $email->getHtmlBody();
        if ($email->getTextBody()) $payload['textContent'] = $email->getTextBody();
        if (empty($payload['htmlContent']) && empty($payload['textContent'])) $payload['textContent'] = ' ';
        if ($email->getReplyTo()) $payload['replyTo'] = $fmt($email->getReplyTo()[0]);

        $url = 'https://api.brevo.com/v3/smtp/email';
        $res = SafeHttp::request($url, ['api.brevo.com'])
            ->withHeaders(['api-key' => $this->apiKey, 'accept' => 'application/json'])
            ->timeout(15)->post($url, $payload);

        if (!$res->successful()) {
            throw new TransportException('Brevo : ' . ($res->json('message') ?? $res->status()));
        }
    }

    public function __toString(): string
    {
        return 'brevo';
    }
}
