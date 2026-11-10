<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Category;
use App\Models\QuoteRequest;
use App\Models\QuoteResponse;
use Illuminate\Http\Request;

// « Demande de devis » publique : le client publie son besoin, les techniciens concernés répondent avec un prix,
// le client accepte un devis → la réservation est créée automatiquement.
class QuoteRequestController extends Controller
{
    // ---- Client : publier un besoin
    public function store(Request $request)
    {
        $user = $request->user();
        if ($user->role !== 'client') {
            return response()->json(['message' => 'Seuls les clients peuvent publier une demande de devis.'], 403);
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'min:4', 'max:200'],
            'description' => ['required', 'string', 'min:10', 'max:2000'],
            'city' => ['required', 'string', 'min:2', 'max:100'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'budget' => ['nullable', 'numeric', 'min:0', 'max:1000000000'],
            'desired_date' => ['nullable', 'date', 'after_or_equal:today'],
        ]);

        $category = Category::where('id', $data['category_id'])->where('is_active', true)->first();
        if (!$category) {
            return response()->json(['message' => "Cette catégorie n'est plus disponible."], 422);
        }

        $quote = QuoteRequest::create(array_merge($data, ['user_id' => $user->id]));

        return response()->json(['message' => 'Votre demande est publiée. Les techniciens concernés vont y répondre.', 'request' => $quote->load('category')], 201);
    }

    // ---- Client : mes demandes avec les devis reçus
    public function mine(Request $request)
    {
        $quotes = QuoteRequest::where('user_id', $request->user()->id)
            ->with(['category:id,name', 'responses' => function ($q) {
                $q->with('artisan:id,first_name,last_name,avatar,city')->latest();
            }])
            ->latest()
            ->limit(30)
            ->get();

        return response()->json(['requests' => $quotes]);
    }

    // ---- Client : annuler sa demande (tant qu'aucune offre n'est acceptée)
    public function cancel(Request $request, QuoteRequest $quoteRequest)
    {
        if ((int) $quoteRequest->user_id !== (int) $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }
        if ($quoteRequest->status !== 'open') {
            return response()->json(['message' => "Cette demande n'est plus modifiable."], 422);
        }
        $quoteRequest->update(['status' => 'cancelled']);

        return response()->json(['message' => 'Demande annulée.']);
    }

    // ---- Technicien : demandes ouvertes dans MES catégories (les miennes)
    public function open(Request $request)
    {
        $user = $request->user();

        if ($user->role !== 'artisan') {
            return response()->json(['message' => 'Réservé aux techniciens.'], 403);
        }

        $profile = $user->artisanProfile;
        if (!$this->artisanValidated($user)) {
            return response()->json(['message' => 'Votre profil doit être validé pour voir les demandes de devis.'], 403);
        }

        $categoryIds = $profile->categories()->pluck('categories.id');

        $quotes = QuoteRequest::where('status', 'open')
            ->whereIn('category_id', $categoryIds)
            ->with('category:id,name')
            ->withCount('responses')
            ->latest()
            ->limit(30)
            ->get();

        // Ma réponse éventuelle (pour ne pas me permettre de répondre deux fois)
        $mine = QuoteResponse::whereIn('quote_request_id', $quotes->pluck('id'))
            ->where('artisan_id', $user->id)
            ->get()
            ->keyBy('quote_request_id');

        return response()->json([
            'requests' => $quotes->map(fn ($q) => array_merge($q->toArray(), [
                'my_response' => $mine->get($q->id)?->only(['amount', 'message', 'status']),
            ])),
        ]);
    }

    // ---- Technicien : répondre (KYC vérifié obligatoire — anti-spam)
    public function respond(Request $request, QuoteRequest $quoteRequest)
    {
        $user = $request->user();

        if ($user->role !== 'artisan') {
            return response()->json(['message' => 'Réservé aux techniciens.'], 403);
        }

        if (!$this->artisanValidated($user)) {
            return response()->json(['message' => 'Votre profil doit être validé pour répondre.'], 403);
        }

        $data = $request->validate([
            'amount' => ['nullable', 'numeric', 'min:100', 'max:1000000000'],
            'message' => ['required', 'string', 'min:10', 'max:2000'],
            'attachment' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:10240'],
        ]);

        if ($quoteRequest->status !== 'open') {
            return response()->json(['message' => 'Cette demande n\'est plus ouverte.'], 422);
        }

        // Nouveau devis éventuel : remplace l'ancien (cas du technicien qui corrige son prix)
        $old = QuoteResponse::where('quote_request_id', $quoteRequest->id)->where('artisan_id', $user->id)->first();

        $payload = ['amount' => $data['amount'] ?? null, 'message' => $data['message'], 'status' => 'pending'];

        // Pièce jointe (photo de la pièce, devis PDF) stockée sur disque privé ;
        // servi ensuite par URL signée /files/quote/{id}
        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $path = $file->store('quotes/' . $user->id, 'local');
            $payload['attachment_path'] = $path;
            $payload['attachment_name'] = $file->getClientOriginalName();
            $payload['attachment_mime'] = strtolower((string) $file->getMimeType());
        } else {
            // Pas de fichier joint : on conserve la pièce précédente éventuelle (technicien qui met juste à jour son prix)
            if ($old?->attachment_path) {
                $payload['attachment_path'] = $old->attachment_path;
                $payload['attachment_name'] = $old->attachment_name;
                $payload['attachment_mime'] = $old->attachment_mime;
            }
        }

        $response = QuoteResponse::updateOrCreate(
            ['quote_request_id' => $quoteRequest->id, 'artisan_id' => $user->id],
            $payload
        );

        $withFile = $response->attachmentUrl() ? ' (avec pièce jointe)' : '';

        \App\Services\Notifier::send($quoteRequest->user, 'quote.response', 'Vous avez un devis',
            $user->first_name . ' a répondu à votre demande « ' . $quoteRequest->title . ' »' . $withFile . '.',
            '/dashboard/demandes');

        return response()->json([
            'message' => 'Votre devis est envoyé' . ($response->attachment_name ? ' avec pièce jointe.' : '.'),
            'response_id' => $response->id,
            'attachment_url' => $response->attachmentUrl(),
        ], 201);
    }

    // ---- Client : accepter un devis → réservation créée automatiquement
    public function accept(Request $request, QuoteRequest $quoteRequest, QuoteResponse $response)
    {
        $user = $request->user();

        if ((int) $quoteRequest->user_id !== (int) $user->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }
        if ((int) $response->quote_request_id !== (int) $quoteRequest->id) {
            return response()->json(['message' => 'Ce devis ne correspond pas à cette demande.'], 422);
        }
        if ($response->status !== 'pending' || $quoteRequest->status !== 'open') {
            return response()->json(['message' => 'Ce devis n\'est plus disponible.'], 422);
        }

        $booking = null;
        \DB::transaction(function () use ($quoteRequest, $response, $user, &$booking) {
            $scheduledAt = $quoteRequest->desired_date
                ? $quoteRequest->desired_date->copy()->setTime(10, 0)
                : now()->addDays(7)->setTime(10, 0);

            $booking = Booking::create([
                'client_id' => $user->id,
                'artisan_id' => $response->artisan_id,
                'category_id' => $quoteRequest->category_id,
                'description' => $quoteRequest->title . ' — ' . $quoteRequest->description,
                'address' => $quoteRequest->city . ' (adresse complète à transmettre au technicien)',
                'scheduled_at' => $scheduledAt,
                'estimated_price' => $response->amount,
            ]);

            $response->update(['status' => 'accepted', 'booking_id' => $booking->id]);
            QuoteResponse::where('quote_request_id', $quoteRequest->id)->where('id', '!=', $response->id)->update(['status' => 'rejected']);
            $quoteRequest->update(['status' => 'closed']);
        });

        \App\Services\Notifier::send($response->artisan, 'booking.new', 'Devis accepté — réservation créée',
            $user->first_name . ' a accepté votre devis pour « ' . $quoteRequest->title . ' ». Réservation #' . $booking->id . '.',
            '/artisan/dashboard/bookings');
        \App\Services\Notifier::send($user, 'booking.new', 'Réservation créée',
            'Votre réservation avec ' . $response->artisan?->first_name . ' a été créée (#' . $booking->id . ').',
            '/dashboard/bookings');

        return response()->json(['message' => 'Devis accepté — la réservation est créée.', 'booking' => $booking->load(['artisan:id,first_name,last_name,avatar,city', 'category'])], 201);
    }
}
