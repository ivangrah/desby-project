<?php

namespace App\Console\Commands;

use App\Models\Booking;
use Illuminate\Console\Command;

// Active un état de démonstration sur une réservation pour visualiser les
// fonctionnalités récentes (tracking VTC, escrow, garantie) sans attendre
// un vrai paiement ou un vrai démarrage d'intervention.
class DemoFeature extends Command
{
    protected $signature = 'desby:demo
        {feature : tracking | escrow | dispute | reset}
        {--booking= : ID de la réservation à modifier (par défaut : la dernière)}';

    protected $description = 'Mode démo : place une réservation dans un état donné (tracking, escrow, litige).';

    public function handle(): int
    {
        $feature = strtolower((string) $this->argument('feature'));
        $allowed = ['tracking', 'escrow', 'dispute', 'reset'];

        if (!in_array($feature, $allowed, true)) {
            $this->error('Fonctionnalité inconnue. Utilisez : ' . implode(', ', $allowed));
            return self::FAILURE;
        }

        $booking = $this->option('booking')
            ? Booking::find($this->option('booking'))
            : (Booking::where('status', 'confirmee')->latest('id')->first() ?? Booking::latest('id')->first());

        if (!$booking) {
            $this->error('Aucune réservation trouvée. Créez d\'abord une demande depuis l\'application.');
            return self::FAILURE;
        }

        switch ($feature) {
            case 'tracking':
                $booking->update([
                    'status' => 'en_cours',
                    'started_at' => now(),
                    'eta_minutes' => 12,
                    'artisan_latitude' => 5.359952,
                    'artisan_longitude' => -4.008256,
                    'tracking_active' => true,
                ]);
                $this->info("Réservation #{$booking->id} : artisan en route, arrivée estimée dans 12 min.");
                $this->line('→ Le client voit la carte « artisan en route » sur son tableau de bord.');
                break;

            case 'escrow':
                $booking->update([
                    'status' => 'terminee',
                    'completed_at' => $booking->completed_at ?? now(),
                    'final_price' => $booking->final_price ?? $booking->estimated_price,
                    'escrow_status' => 'held',
                    'paid_at' => now(),
                ]);
                $this->info("Réservation #{$booking->id} : paiement bloqué en séquestre (held).");
                $this->line('→ Le client peut « Valider & libérer les fonds » ou « Signaler un défaut ».');
                break;

            case 'dispute':
                $booking->update([
                    'status' => 'terminee',
                    'completed_at' => $booking->completed_at ?? now(),
                    'final_price' => $booking->final_price ?? $booking->estimated_price,
                    'escrow_status' => 'disputed',
                    'guarantee_claimed' => true,
                    'paid_at' => $booking->paid_at ?? now(),
                ]);
                $this->info("Réservation #{$booking->id} : litige ouvert.");
                $this->line('→ Admin → « Litiges & garantie » : remboursement ou reprise possible.');
                break;

            case 'reset':
                $booking->update([
                    'status' => 'confirmee',
                    'escrow_status' => 'none',
                    'paid_at' => null,
                    'released_at' => null,
                    'tracking_active' => false,
                    'eta_minutes' => null,
                    'artisan_latitude' => null,
                    'artisan_longitude' => null,
                    'guarantee_claimed' => false,
                ]);
                $this->info("Réservation #{$booking->id} : remise à l'état « confirmée » sans escrow.");
                break;
        }

        return self::SUCCESS;
    }
}
