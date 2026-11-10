<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use App\Models\Booking;
use App\Models\Contact;
use App\Services\Notifier;
use App\Services\Entitlements;

class ConversationController extends Controller
{
    // Lister les conversations
    public function index(Request $request)
    {
        $user = $request->user();

        $query = Conversation::query();

        if ($user->role === 'client') {
            $query->where('client_id', $user->id)->with('artisan:id,first_name,last_name,avatar,city,role');
        } elseif ($user->role === 'artisan') {
            $query->where('artisan_id', $user->id)->with('client:id,first_name,last_name,avatar,city,role');
        } else {
            $query->with(['client:id,first_name,last_name,avatar,city,role', 'artisan:id,first_name,last_name,avatar,city,role']);
        }

        $conversations = $query->orderBy('last_message_at', 'desc')->get();

        // Récupérer le dernier message de chaque conversation
        $conversations->each(function ($conv) use ($user) {
            $conv->last_message = Message::where('conversation_id', $conv->id)
                ->orderBy('created_at', 'desc')
                ->first();
            $conv->unread_count = Message::where('conversation_id', $conv->id)
                ->where('sender_id', '!=', $user->id)
                ->whereNull('read_at')
                ->count();
        });

        return response()->json([
            'conversations' => $conversations
        ]);
    }

    // Lister les messages d'une conversation
    public function showMessages(Conversation $conversation, Request $request)
    {
        $user = $request->user();

        // Sécurité
        if ($conversation->client_id !== $user->id && $conversation->artisan_id !== $user->id && $user->role !== 'admin') {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $messages = Message::with('sender:id,first_name,last_name')
            ->where('conversation_id', $conversation->id)
            ->orderBy('created_at', 'asc')
            ->get();

        // Snapshot du message cité (rendu « En réponse à … »)
        $replyIds = $messages->pluck('reply_to_id')->filter()->unique()->values();
        $replies = $replyIds->isNotEmpty()
            ? Message::with('sender:id,first_name,last_name')->whereIn('id', $replyIds)->get()->keyBy('id')
            : collect();

        $messages = $messages->map(function ($m) use ($replies) {
            $arr = $m->toArray();
            if ($m->reply_to_id && ($r = $replies->get($m->reply_to_id))) {
                $arr['reply_to'] = [
                    'id' => $r->id,
                    'sender_id' => $r->sender_id,
                    'sender_name' => $r->sender ? trim($r->sender->first_name . ' ' . mb_substr((string) $r->sender->last_name, 0, 1) . '.') : '?',
                    'snippet' => \Illuminate\Support\Str::limit((string) preg_replace('/\s+/', ' ', strip_tags((string) $r->content)), 90),
                    'type' => $r->type,
                ];
            }
            return $arr;
        });

        // Marquer comme lus les messages reçus
        Message::where('conversation_id', $conversation->id)
            ->where('sender_id', '!=', $user->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json([
            'messages' => $messages
        ]);
    }

    // Envoyer un message
    public function storeMessage(Request $request)
    {
        $request->validate([
            'artisan_id' => ['required_without:conversation_id', 'exists:users,id'],
            'conversation_id' => ['nullable', 'exists:conversations,id'],
            'content' => ['required_without_all:attachment,offer_amount,quote_items', 'nullable', 'string', 'max:2000'],
            'attachment' => ['nullable', 'file', 'mimetypes:image/jpeg,image/png,image/webp,application/pdf,audio/webm,audio/ogg,audio/mpeg,audio/mp4,audio/wav,audio/x-wav,audio/aac,audio/3gpp', 'max:5120'],
            'booking_id' => ['nullable', 'exists:bookings,id'],
            'reply_to_id' => ['nullable', 'integer', 'exists:messages,id'],
            'offer_amount' => ['nullable', 'integer', 'min:1', 'max:100000000'],
            // Devis détaillé : lignes chiffrées. Le total n'est PAS pris du client,
            // il est recalculé côté serveur à partir de ces lignes.
            'quote_items' => ['nullable', 'array', 'min:1', 'max:30'],
            'quote_items.*.label' => ['required', 'string', 'min:2', 'max:120'],
            'quote_items.*.qty' => ['required', 'integer', 'min:1', 'max:10000'],
            'quote_items.*.unit_price' => ['required', 'integer', 'min:0', 'max:100000000'],
        ], [
            'offer_amount.integer' => 'Le montant doit être un nombre entier en FCFA.',
            'offer_amount.min' => 'Le montant doit être supérieur à 0.',
            'quote_items.max' => 'Un devis ne peut pas dépasser 30 lignes.',
            'quote_items.*.label.max' => 'L\'intitulé d\'une ligne est trop long.',
            'quote_items.*.unit_price.integer' => 'Le prix unitaire doit être un nombre entier en FCFA.',
        ]);

        $user = $request->user();
        $quoteItems = $request->quote_items ?: null;
        $replyToId = $request->reply_to_id;

        // Seul un technicien peut établir un devis
        if ($quoteItems && $user->role !== 'artisan') {
            return response()->json(['message' => 'Seuls les techniciens peuvent établir un devis.'], 403);
        }
        // Un devis est toujours accompagné de son document PDF
        if ($quoteItems && !$request->hasFile('attachment')) {
            return response()->json(['message' => 'Joignez le document PDF du devis.'], 422);
        }
        if ($quoteItems && $request->hasFile('attachment') && $request->file('attachment')->getClientOriginalExtension() !== 'pdf') {
            return response()->json(['message' => 'Un devis doit être joint au format PDF.'], 422);
        }
        $conversationId = $request->conversation_id;

        if ($replyToId) {
            $replyMessage = Message::find($replyToId);
            if (!$replyMessage) {
                return response()->json(['message' => 'Message cité introuvable.'], 422);
            }
            if (!$conversationId && $replyMessage->conversation_id) {
                $replyMessageIn = $replyMessage->conversation_id;
                $conversationId = $replyMessageIn;
            }
            $replyConv = $replyMessage->conversation;
            if ($conversationId && (int) $replyConv?->id !== (int) $conversationId) {
                return response()->json(['message' => 'Impossible de citer un message d\'une autre discussion.'], 422);
            }
        }

        if (!$conversationId) {
            $other = User::findOrFail($request->artisan_id);
            $validPair = ($user->role === 'client' && $other->role === 'artisan')
                || ($user->role === 'artisan' && $other->role === 'client');
            if (!$validPair) {
                return response()->json(['message' => 'Conversation impossible avec cet utilisateur.'], 422);
            }
            // Mêmes règles que l'ouverture d'une conversation : pas de contact avec
            // un technicien non approuvé ni avec un utilisateur suspendu
            if ($other->isSuspended()) {
                return response()->json(['message' => 'Cet utilisateur est suspendu.'], 422);
            }
            if ($other->role === 'artisan' && !($other->artisanProfile?->is_approved)) {
                return response()->json(['message' => 'Ce technicien n\'est pas encore approuvé.'], 422);
            }
            if ($request->booking_id) {
                $ownBooking = Booking::where('id', $request->booking_id)
                    ->where(fn ($q) => $q->where('client_id', $user->id)->orWhere('artisan_id', $user->id))
                    ->exists();
                if (!$ownBooking) {
                    return response()->json(['message' => 'Réservation inconnue.'], 422);
                }
            }
            // Créer ou trouver une conversation existante
            $client_id = $user->role === 'client' ? $user->id : $request->artisan_id; // Si l'artisan envoie le premier message
            $artisan_id = $user->role === 'artisan' ? $user->id : $request->artisan_id;

            // Inverser si nécessaire (le client est celui qui initie normalement)
            if ($user->role === 'artisan') {
                $client_id = $request->artisan_id; // L'autre personne est le client
                $artisan_id = $user->id;
            }

            $conversation = Conversation::firstOrCreate(
                [
                    'client_id' => $client_id,
                    'artisan_id' => $artisan_id,
                ],
                [
                    'booking_id' => $request->booking_id,
                    'last_message_at' => now(),
                ]
            );
            $conversationId = $conversation->id;
        } else {
            $conversation = Conversation::findOrFail($conversationId);
            if ($conversation->client_id !== $user->id && $conversation->artisan_id !== $user->id) {
                return response()->json(['message' => 'Non autorisé.'], 403);
            }
        }

        // Le type et l'URL du fichier ne viennent JAMAIS du client : ils sont déterminés par le serveur à partir du fichier réellement reçu
        $type = 'text';
        $fileUrl = null;

        // Offre de prix ou devis : doit concerner une réservation encore ouverte entre ces deux personnes
        $offerAmount = $request->offer_amount;
        $bookingId = null;
        if ($quoteItems) {
            // Devis : total recalculé par le serveur (jamais accepté tel quel du client)
            $type = 'quote';
            $offerAmount = (int) collect($quoteItems)->sum(fn ($l) => ((int) $l['qty']) * ((int) $l['unit_price']));
            if ($offerAmount < 1 || $offerAmount > 100000000) {
                return response()->json(['message' => 'Le total du devis est hors limites.'], 422);
            }
        }
        if ($offerAmount) {
            if (!$quoteItems) {
                $type = 'offer';
            }
            if ($request->booking_id) {
                $booking = Booking::find($request->booking_id);
                $sameParties = $booking && $booking->client_id === $conversation->client_id && $booking->artisan_id === $conversation->artisan_id;
                if (!$sameParties || !in_array($booking->status, ['en_attente', 'confirmee'])) {
                    return response()->json(['message' => 'Cette réservation ne peut plus faire l\'objet d\'une négociation.'], 422);
                }
                $bookingId = $booking->id;
            }
            // Une nouvelle offre remplace les offres encore en attente (contre-proposition)
            if ($user->role === 'client' && ($msg = Entitlements::blocked($user, 'offers_limit', 'offers', 'offres de prix ce mois-ci'))) {
                return response()->json(['message' => $msg, 'upgrade' => true], 422);
            }
            Message::where('conversation_id', $conversation->id)->whereIn('type', ['offer', 'quote'])->where('offer_status', 'pending')
                ->update(['offer_status' => 'declined']);
        }
        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            // Disque privé : l'accès se fait uniquement par URL signée
            $fileUrl = $file->store('messages', 'local');
            $mime = strtolower((string) $file->getMimeType());
            $type = $quoteItems ? 'quote'
                : (str_starts_with($mime, 'image/') ? 'image'
                    : ((str_starts_with($mime, 'audio/') || $mime === 'application/ogg') ? 'audio' : 'file'));
        }

        $message = Message::create([
            'conversation_id' => $conversationId,
            'sender_id' => $user->id,
            'content' => $request->content,
            'type' => $type,
            'file_url' => $fileUrl,
            'offer_amount' => $offerAmount,
            'offer_status' => $offerAmount ? 'pending' : null,
            'quote_items' => $quoteItems,
            'booking_id' => $bookingId,
            'reply_to_id' => $replyToId,
        ]);

        $recipientId = $conversation->client_id === $user->id ? $conversation->artisan_id : $conversation->client_id;
        Notifier::send(User::find($recipientId), 'message.new',
            ($quoteItems ? 'Devis de ' : ($offerAmount ? 'Offre de prix de ' : 'Nouveau message de ')) . $user->first_name,
            $quoteItems
                ? number_format($offerAmount, 0, ',', ' ') . ' FCFA sur ' . count($quoteItems) . ' ligne' . (count($quoteItems) > 1 ? 's' : '')
                : ($offerAmount ? number_format($offerAmount, 0, ',', ' ') . ' FCFA proposés' . ($request->content ? ' — ' . \Illuminate\Support\Str::limit($request->content, 60) : '') : ($request->content ? \Illuminate\Support\Str::limit($request->content, 80) : 'Pièce jointe envoyée')),
            User::find($recipientId)?->role === 'artisan' ? '/artisan/dashboard/messages' : '/dashboard/messages');

        // Mettre à jour last_message_at
        $conversation->update(['last_message_at' => now()]);

        return response()->json([
            'message' => 'Message envoyé.',
            'data' => $message
        ], 201);
    }

    // ---------------------------------------------------------------------------------------
    // Contacts : personnes avec qui on a déjà un lien (réservation, favori, discussion)
    // ---------------------------------------------------------------------------------------
    public function contacts(Request $request)
    {
        $user = $request->user();
        abort_unless(in_array($user->role, ['client', 'artisan']), 403, 'Réservé aux clients et artisans.');

        $isClient = $user->role === 'client';
        $ownCol = $isClient ? 'client_id' : 'artisan_id';
        $otherCol = $isClient ? 'artisan_id' : 'client_id';

        // Contacts de confiance (marché conclu + avis)
        $trusted = Contact::where('user_id', $user->id)->get()->keyBy('contact_id');

        // Connaissances : réservations en cours, favoris, discussions existantes
        $bookingCounts = Booking::where($ownCol, $user->id)->selectRaw("$otherCol as other, count(*) as total")->groupBy($otherCol)->pluck('total', 'other');
        $convIds = Conversation::where($ownCol, $user->id)->pluck($otherCol)->all();
        $favIds = $isClient ? $user->favoriteArtisans()->pluck('users.id')->all() : [];

        $ids = collect($trusted->keys())->merge($bookingCounts->keys())->merge($convIds)->merge($favIds)->unique()->values();

        $contacts = User::whereIn('id', $ids)->whereNull('suspended_at')
            ->with($isClient ? ['artisanProfile.categories'] : [])->get()
            ->map(function ($u) use ($trusted, $bookingCounts, $convIds, $favIds) {
                $c = $this->contactPayload($u, $bookingCounts[$u->id] ?? 0, in_array($u->id, $convIds), in_array($u->id, $favIds));
                $t = $trusted->get($u->id);
                $c['is_contact'] = (bool) $t;
                $c['deals'] = $t->deals_count ?? 0;
                $c['last_deal_at'] = $t?->last_deal_at;
                $c['rating'] = $u->relationLoaded('artisanProfile') ? $u->artisanProfile?->average_rating : null;
                return $c;
            })
            ->sortByDesc(fn ($c) => [$c['is_contact'] ? 1 : 0, optional($c['last_deal_at'])->timestamp ?? 0, $c['bookings']])->values();

        return response()->json(['contacts' => $contacts]);
    }

    // Retire quelqu'un de ses propres contacts de confiance (l'autre personne garde le sien)
    public function removeContact(Request $request, $contactId)
    {
        Contact::where('user_id', $request->user()->id)->where('contact_id', $contactId)->delete();
        return response()->json(['message' => 'Contact retiré.']);
    }

    // Recherche : un client trouve n'importe quel artisan approuvé ; un artisan retrouve ses clients (déjà en lien avec lui)
    public function searchContacts(Request $request)
    {
        $data = $request->validate(['q' => ['required', 'string', 'min:2', 'max:60']]);
        $user = $request->user();
        $term = '%' . $data['q'] . '%';

        if ($user->role === 'client') {
            $users = User::where('role', 'artisan')->whereNull('suspended_at')
                ->whereHas('artisanProfile', fn ($p) => $p->where('is_approved', true))
                ->where(fn ($q) => $q->where('first_name', 'like', $term)->orWhere('last_name', 'like', $term)->orWhere('city', 'like', $term)
                    ->orWhereHas('artisanProfile.categories', fn ($c) => $c->where('name', 'like', $term)))
                ->with('artisanProfile.categories')->limit(8)->get();
        } elseif ($user->role === 'artisan') {
            $known = Booking::where('artisan_id', $user->id)->pluck('client_id')
                ->merge(Conversation::where('artisan_id', $user->id)->pluck('client_id'))
                ->merge(Contact::where('user_id', $user->id)->pluck('contact_id'))->unique();
            $users = User::whereIn('id', $known)->whereNull('suspended_at')
                ->where(fn ($q) => $q->where('first_name', 'like', $term)->orWhere('last_name', 'like', $term)->orWhere('city', 'like', $term))
                ->limit(8)->get();
        } else {
            abort(403, 'Réservé aux clients et artisans.');
        }

        return response()->json(['results' => $users->map(fn ($u) => $this->contactPayload($u, 0, false, false))->values()]);
    }

    // Ouvre (ou crée) une discussion vide avec quelqu'un, sans devoir écrire de message d'abord
    public function start(Request $request)
    {
        $data = $request->validate(['user_id' => ['required', 'exists:users,id']]);
        $user = $request->user();
        $other = User::findOrFail($data['user_id']);

        // Un artisan ne peut écrire qu'à un client avec qui il a déjà un lien (réservation, discussion ou contact de confiance)
        $artisanKnowsClient = $user->role === 'artisan' && $other->role === 'client' && (
            Booking::where('artisan_id', $user->id)->where('client_id', $other->id)->exists()
            || Conversation::where('artisan_id', $user->id)->where('client_id', $other->id)->exists()
            || Contact::where('user_id', $user->id)->where('contact_id', $other->id)->exists()
        );
        $valid = ($user->role === 'client' && $other->role === 'artisan' && $other->artisanProfile?->is_approved) || $artisanKnowsClient;
        if (!$valid || $other->isSuspended()) {
            return response()->json(['message' => 'Discussion impossible avec cet utilisateur.'], 422);
        }

        $conversation = Conversation::firstOrCreate([
            'client_id' => $user->role === 'client' ? $user->id : $other->id,
            'artisan_id' => $user->role === 'artisan' ? $user->id : $other->id,
        ], ['last_message_at' => now()]);

        $conversation->load(['client:id,first_name,last_name,avatar,city,role', 'artisan:id,first_name,last_name,avatar,city,role']);
        $conversation->unread_count = 0;
        $conversation->last_message = Message::where('conversation_id', $conversation->id)->latest()->first();

        return response()->json(['conversation' => $conversation, 'created' => $conversation->wasRecentlyCreated]);
    }

    // Réservations encore négociables entre les deux personnes de la conversation
    public function negotiableBookings(Request $request, Conversation $conversation)
    {
        $this->authorizeConversation($request, $conversation);

        $bookings = Booking::with('category')
            ->where('client_id', $conversation->client_id)->where('artisan_id', $conversation->artisan_id)
            ->whereIn('status', ['en_attente', 'confirmee'])->orderBy('scheduled_at')->get()
            ->map(fn ($b) => ['id' => $b->id, 'category' => $b->category?->name, 'scheduled_at' => $b->scheduled_at, 'estimated_price' => $b->estimated_price, 'status' => $b->status]);

        return response()->json(['bookings' => $bookings]);
    }

    // Réservations ouvertes entre le client connecté et un artisan (pour proposer un prix depuis son profil)
    public function bookingsWith(Request $request, $userId)
    {
        $user = $request->user();
        abort_unless($user->role === 'client', 403, 'Réservé aux clients.');

        $bookings = Booking::with('category')->where('client_id', $user->id)->where('artisan_id', $userId)
            ->whereIn('status', ['en_attente', 'confirmee'])->orderBy('scheduled_at')->get()
            ->map(fn ($b) => ['id' => $b->id, 'category' => $b->category?->name, 'scheduled_at' => $b->scheduled_at, 'estimated_price' => $b->estimated_price, 'status' => $b->status]);

        return response()->json(['bookings' => $bookings]);
    }

    // Accepter ou refuser une offre de prix reçue
    public function respondOffer(Request $request, Message $message)
    {
        $data = $request->validate(['action' => ['required', 'in:accept,decline']]);
        $user = $request->user();
        $conversation = $message->conversation;
        $this->authorizeConversation($request, $conversation);

        abort_unless(in_array($message->type, ['offer', 'quote']) && $message->offer_status === 'pending', 422, "Cette offre n'est plus en attente.");
        abort_if($message->sender_id === $user->id, 403, 'Vous ne pouvez pas répondre à votre propre offre.');

        $isQuote = $message->type === 'quote';
        $accepted = $data['action'] === 'accept';
        $message->update(['offer_status' => $accepted ? 'accepted' : 'declined']);

        if ($accepted && $message->booking_id) {
            $booking = Booking::find($message->booking_id);
            if ($booking && in_array($booking->status, ['en_attente', 'confirmee'])) {
                $booking->update(['estimated_price' => $message->offer_amount]);
            }
        }

        $amount = number_format($message->offer_amount, 0, ',', ' ') . ' FCFA';
        $sender = User::find($message->sender_id);
        $word = $isQuote ? 'devis' : 'offre';
        Notifier::send($sender, 'message.new',
            $accepted ? ($isQuote ? 'Devis accepté' : 'Offre acceptée') : ($isQuote ? 'Devis refusé' : 'Offre refusée'),
            $user->first_name . ($accepted ? " a accepté votre $word de $amount." : " a refusé votre $word de $amount."),
            $sender?->role === 'artisan' ? '/artisan/dashboard/messages' : '/dashboard/messages');

        return response()->json([
            'message' => $accepted ? ($isQuote ? 'Devis accepté.' : 'Offre acceptée.') : ($isQuote ? 'Devis refusé.' : 'Offre refusée.'),
            'data' => $message->fresh(),
        ]);
    }

    // Appel vidéo (Formule Pro technicien / Premium client) — WebRTC via Jitsi
    public function videoCall(Request $request, Conversation $conversation)
    {
        $user = $request->user();
        $this->authorizeConversation($request, $conversation);

        $otherId = $conversation->client_id === $user->id ? $conversation->artisan_id : $conversation->client_id;
        $other = User::find($otherId);
        if (!$other) {
            return response()->json(['message' => 'Interlocuteur introuvable.'], 404);
        }

        // L'appel est ouvert si au moins l'un des deux participants dispose du droit vidéo
        $plan = \App\Services\Entitlements::plan($user);
        $mine = $plan ? (bool) $plan->video_calls : false;
        $theirs = \App\Services\Entitlements::can($other, 'video_calls');
        if (!$mine && !$theirs) {
            $isClient = $user->role === 'client';
            return response()->json([
                'message' => $isClient
                    ? 'Les appels vidéo sont réservés à la formule Plus (2/mois) et Premium (illimités). Passez en Plus pour débloquer la vidéo.'
                    : 'Les appels vidéo sont réservés à la formule Premium (2/mois) et Pro (illimités). Passez en Pro pour débloquer la vidéo.',
                'upgrade' => true,
            ], 403);
        }

        // Quota du mois (null = illimité si le plan en donne droit)
        if ($mine) {
            $blocked = \App\Services\Entitlements::blocked($user, 'video_calls_limit', 'video', 'appels vidéo ce mois-ci');
            if ($blocked) {
                return response()->json(['message' => $blocked, 'upgrade' => true], 403);
            }
        }

        $room = 'Desby-' . strtolower((string) \Illuminate\Support\Str::uuid());
        $roomUrl = 'https://meet.jit.si/' . $room;

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'sender_id' => $user->id,
            'content' => $roomUrl,
            'type' => 'video',
        ]);

        $conversation->update(['last_message_at' => now()]);

        \App\Services\Notifier::send($other,
            'video.call',
            'Appel vidéo',
            $user->first_name . ' vous invite à un appel vidéo — rejoignez-le depuis la discussion.',
            $other->role === 'artisan' ? '/artisan/dashboard/messages' : '/dashboard/messages');

        return response()->json([
            'room_url' => $roomUrl,
            'room' => $room,
            'message' => "Lien d'appel créé.",
            'data' => $message,
        ]);
    }

    private function authorizeConversation(Request $request, Conversation $conversation): void
    {
        $id = $request->user()->id;
        abort_unless($conversation->client_id === $id || $conversation->artisan_id === $id, 403, 'Non autorisé.');
    }

    private function contactPayload(User $u, int $bookings, bool $hasConversation, bool $favorite): array
    {
        return [
            'id' => $u->id,
            'first_name' => $u->first_name,
            'last_name' => $u->last_name,
            'avatar' => $u->avatar,
            'city' => $u->city,
            'role' => $u->role,
            'categories' => $u->relationLoaded('artisanProfile') ? $u->artisanProfile?->categories->pluck('name')->all() ?? [] : [],
            'bookings' => $bookings,
            'has_conversation' => $hasConversation,
            'is_favorite' => $favorite,
        ];
    }
}
