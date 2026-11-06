<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Message;

class DevisService
{
    // L'offre/devis accepté lié à une réservation (le plus récent en cas de contre-proposition)
    public function findAcceptedForBooking(Booking $booking): ?Message
    {
        return Message::query()
            ->where('booking_id', $booking->id)
            ->whereIn('type', ['offer', 'quote'])
            ->where('offer_status', 'accepted')
            ->orderByDesc('created_at')
            ->first();
    }

    // Lignes d'un devis : détaillées (quote_items) ou simplifiée (offre)
    public function linesFor(Message $message): array
    {
        $lines = [];
        if ($message->type === 'quote' && is_array($message->quote_items) && count($message->quote_items) > 0) {
            foreach ($message->quote_items as $line) {
                $lines[] = [
                    'label' => $line['label'],
                    'qty' => (int) $line['qty'],
                    'unit_price' => (int) $line['unit_price'],
                ];
            }
        } else {
            $categoryName = $message->conversation?->booking?->category?->name;
            $lines[] = [
                'label' => $categoryName ? 'Intervention ' . $categoryName : 'Prestation d\'intervention',
                'qty' => 1,
                'unit_price' => (int) ($message->offer_amount ?? 0),
            ];
        }

        return $lines;
    }

    // Total recalculé côté serveur (jamais la valeur brute du client)
    public function totalFor(Message $message): int
    {
        return (int) collect($this->linesFor($message))->sum(fn ($l) => ((int) $l['qty']) * ((int) $l['unit_price']));
    }
}
