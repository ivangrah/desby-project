<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\PaymentTransaction;
use App\Models\Plan;
use App\Services\DevisService;
use App\Support\SafePath;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;

class InvoiceController extends Controller
{
    public function __construct(private DevisService $devisService) {}

    // Factures de l'artisan connecté
    public function mine(Request $request)
    {
        $items = PaymentTransaction::where('user_id', $request->user()->id)->latest()->get()
            ->map(fn ($t) => [
                'id' => $t->id, 'reference' => $t->reference, 'invoice_number' => $t->invoice_number, 'plan' => $t->subscription_plan,
                'amount' => $t->amount, 'status' => $t->status, 'paid_at' => $t->paid_at, 'created_at' => $t->created_at,
            ]);

        return response()->json(['invoices' => $items]);
    }

    public function pdf(Request $request, PaymentTransaction $transaction)
    {
        abort_unless($request->user()->role === 'admin' || $transaction->user_id === $request->user()->id, 403, 'Non autorisé.');
        abort_unless($transaction->status === 'completed' || $transaction->status === 'refunded', 404, "Aucune facture pour une transaction non réglée.");

        $plan = Plan::where('code', $transaction->subscription_plan)->first();

        $filename = SafePath::filename(($transaction->invoice_number ?? 'facture-' . $transaction->id) . '.pdf', 'facture.pdf');

        return Pdf::loadView('reports.invoice', ['t' => $transaction->load('user'), 'plan' => $plan])
            ->setPaper('a4')
            ->download($filename);
    }

    // Facture d'une prestation : générée à la clôture (travail terminé) à partir du devis accepté
    public function booking(Request $request, Booking $booking)
    {
        $user = $request->user();
        $isAdmin = $user->role === 'admin';
        $isArtisan = $user->role === 'artisan' && (int) $booking->artisan_id === (int) $user->id;
        $isClient = $user->role === 'client' && (int) $booking->client_id === (int) $user->id;

        abort_unless($isAdmin || $isArtisan || $isClient, 403, 'Non autorisé.');
        abort_unless($booking->status === 'terminee', 404, 'La facture n\'est disponible qu\'après la clôture de la prestation.');

        $message = $this->devisService->findAcceptedForBooking($booking);

        $finalPrice = (float) ($booking->final_price ?? $booking->estimated_price ?? 0);

        if ($message) {
            $lines = $this->devisService->linesFor($message);
            $total = $finalPrice > 0 ? $finalPrice : $this->devisService->totalFor($message);
        } else {
            // Aucun devis accepté lié à cette réservation : on génère la facture
            // à partir du montant de la prestation (filet de sécurité pour ne
            // jamais bloquer la clôture d'un chantier terminé).
            $categoryName = $booking->category?->name;
            $lines = [[
                'label' => $categoryName ? 'Prestation ' . $categoryName : 'Prestation d\'intervention',
                'qty' => 1,
                'unit_price' => (int) ($finalPrice > 0 ? $finalPrice : 0),
            ]];
            $total = $finalPrice > 0 ? $finalPrice : 0;
        }

        return response()->json([
            'invoice' => [
                'id' => $booking->id,
                'number' => 'FACT-' . strtoupper(substr(sha1('desby:facture:' . $booking->id), 0, 8)),
                'booking_id' => $booking->id,
                'final_price' => $finalPrice,
                'total' => $total,
                'lines' => $lines,
                'client' => $booking->client,
                'artisan' => $booking->artisan,
                'status' => 'ÉMISSE',
                'created_at' => $booking->completed_at ?? now(),
            ],
        ]);
    }

    // PDF de la facture d'une prestation terminée (généré à partir du devis accepté)
    public function bookingPdf(Request $request, Booking $booking)
    {
        $user = $request->user();
        $isAdmin = $user->role === 'admin';
        $isArtisan = $user->role === 'artisan' && (int) $booking->artisan_id === (int) $user->id;
        $isClient = $user->role === 'client' && (int) $booking->client_id === (int) $user->id;

        abort_unless($isAdmin || $isArtisan || $isClient, 403, 'Non autorisé.');
        abort_unless($booking->status === 'terminee', 404, 'La facture n\'est disponible qu\'après la clôture de la prestation.');

        $message = $this->devisService->findAcceptedForBooking($booking);

        $finalPrice = (float) ($booking->final_price ?? $booking->estimated_price ?? 0);

        if ($message) {
            $lines = $this->devisService->linesFor($message);
            $total = $finalPrice > 0 ? $finalPrice : $this->devisService->totalFor($message);
        } else {
            $categoryName = $booking->category?->name;
            $lines = [[
                'label' => $categoryName ? 'Prestation ' . $categoryName : 'Prestation d\'intervention',
                'qty' => 1,
                'unit_price' => (int) ($finalPrice > 0 ? $finalPrice : 0),
            ]];
            $total = $finalPrice > 0 ? $finalPrice : 0;
        }

        $numero = 'FACT-' . strtoupper(substr(sha1('desby:facture:' . $booking->id), 0, 8));
        $filename = SafePath::filename($numero . '.pdf', 'facture.pdf');

        return Pdf::loadView('reports.quote', [
            'numero' => $numero,
            'date' => $booking->completed_at ?? now(),
            'lines' => $lines,
            'total' => $total,
            'message' => $message,
            'client' => $booking->client,
            'artisan' => $booking->artisan,
            'booking' => $booking,
            'kind' => 'facture',
            'status' => 'ÉMISSE',
        ])->setPaper('a4')->download($filename);
    }
}
