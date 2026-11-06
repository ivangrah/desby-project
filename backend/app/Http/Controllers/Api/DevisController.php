<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Message;
use App\Services\DevisService;
use App\Support\SafePath;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;

class DevisController extends Controller
{
    public function __construct(private DevisService $devisService) {}

    // Devis générés par l'artisan connecté : offres/devis acceptées reçues de clients
    public function index(Request $request)
    {
        $user = $request->user();

        $items = Message::query()
            ->where('sender_id', $user->id)
            ->whereIn('type', ['offer', 'quote'])
            ->where('offer_status', 'accepted')
            ->with(['conversation.client:id,first_name,last_name,avatar,city,role', 'conversation.artisan:id,first_name,last_name,avatar,city,role', 'conversation.booking'])
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Message $m) => [
                'id' => $m->id,
                'type' => $m->type,
                'offer_amount' => $m->offer_amount,
                'quote_items' => $m->quote_items,
                'content' => $m->content,
                'created_at' => $m->created_at,
                'booking_id' => $m->conversation?->booking_id ?? $m->booking_id,
                'client' => $m->conversation?->client ? [
                    'id' => $m->conversation->client->id,
                    'first_name' => $m->conversation->client->first_name,
                    'last_name' => $m->conversation->client->last_name,
                    'avatar' => $m->conversation->client->avatar,
                    'city' => $m->conversation->client->city,
                ] : null,
            ]);

        return response()->json(['deviss' => $items]);
    }

    // Génération du PDF d'un devis (offre ou devis accepté) via DomPDF
    public function pdf(Request $request, Message $message)
    {
        $user = $request->user();
        $isAdmin = $user->role === 'admin';
        $isSenderArtisan = $user->role === 'artisan' && (int) $message->sender_id === (int) $user->id;

        abort_unless($isAdmin || $isSenderArtisan, 403, 'Non autorisé.');
        abort_unless(in_array($message->type, ['offer', 'quote']) && $message->offer_status === 'accepted', 404, "Ce devis n'est pas accepté.");

        return $this->renderDevis($message);
    }

    // Génération du PDF d'un devis depuis une réservation confirmée (offre acceptée liée)
    public function pdfForBooking(Request $request, Booking $booking)
    {
        $user = $request->user();
        $isAdmin = $user->role === 'admin';
        $isArtisanOwner = $user->role === 'artisan' && (int) $booking->artisan_id === (int) $user->id;

        abort_unless($isAdmin || $isArtisanOwner, 403, 'Non autorisé.');
        abort_unless(in_array($booking->status, ['confirmee', 'en_cours', 'terminee']), 404, "Une réservation confirmée est requise pour générer un devis.");

        $message = $this->devisService->findAcceptedForBooking($booking);
        abort_unless($message, 404, "Aucun devis accepté trouvé pour cette réservation.");
        abort_unless((int) $message->sender_id === (int) $booking->artisan_id, 403, 'Non autorisé.');

        return $this->renderDevis($message);
    }

    // Rendu DomPDF d'un devis accepté
    private function renderDevis(Message $message)
    {
        $conversation = $message->conversation()->with(['client:id,first_name,last_name,avatar,city,role', 'artisan:id,first_name,last_name,avatar,city,role', 'booking.category'])->first();
        $client = $conversation?->client;
        $artisan = $conversation?->artisan;
        $booking = $conversation?->booking;

        $lines = $this->devisService->linesFor($message);
        $total = $this->devisService->totalFor($message);

        $numero = 'DEV-' . strtoupper(substr(sha1('desby:quote:' . $message->id), 0, 8));
        $date = $message->created_at;

        $filename = SafePath::filename($numero . '.pdf', 'devis.pdf');

        return Pdf::loadView('reports.quote', [
            'numero' => $numero,
            'date' => $date,
            'lines' => $lines,
            'total' => $total,
            'message' => $message,
            'client' => $client,
            'artisan' => $artisan,
            'booking' => $booking,
            'kind' => 'devis',
            'status' => 'ACCEPTÉ',
        ])->setPaper('a4')->download($filename);
    }
}
