<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Setting;
use App\Models\User;
use App\Services\Audit;
use App\Services\MaintenanceNotice;
use App\Services\Notifier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

// Pilotage de la plateforme : arrêt d'urgence, annonces, journal d'audit, annulation forcée
class AdminSystemController extends Controller
{
    public function maintenance()
    {
        return response()->json(['maintenance' => Setting::maintenance()]);
    }

    public function setMaintenance(Request $request)
    {
        $data = $request->validate([
            'enabled' => ['required', 'boolean'],
            'message' => ['nullable', 'string', 'max:500'],
            'eta' => ['nullable', 'string', 'max:120'],
            'notify' => ['nullable', 'boolean'],
        ]);

        $was = Setting::maintenance()['enabled'];
        Setting::put('maintenance_enabled', $data['enabled']);
        if (array_key_exists('message', $data) && $data['message'] !== null) Setting::put('maintenance_message', $data['message']);
        if (array_key_exists('eta', $data)) Setting::put('maintenance_eta', $data['eta'] ?? '');

        Audit::log($data['enabled'] ? 'maintenance.on' : 'maintenance.off', 'system', null, ['message' => $data['message'] ?? null]);

        // Changement d'état : tous les utilisateurs sont prévenus par notification et par email (sauf si l'admin décoche)
        $notified = null;
        if ($was !== $data['enabled'] && ($data['notify'] ?? true)) {
            $m = Setting::maintenance();
            $notified = MaintenanceNotice::broadcast($data['enabled'], $m['message'], $m['eta'])['recipients'];
            Audit::log('maintenance.notify', 'system', null, ['recipients' => $notified]);
        }

        return response()->json([
            'notified' => $notified,
            'message' => ($data['enabled'] ? "Plateforme arrêtée : seuls les administrateurs y ont accès." : 'Plateforme remise en service.')
                . ($notified !== null ? " $notified utilisateur(s) prévenu(s) par notification et par email." : ''),
            'maintenance' => Setting::maintenance(),
        ]);
    }

    public function announcements()
    {
        return response()->json(['announcements' => Announcement::with('target')->latest()->paginate(15)]);
    }

    // Envoie un message à tous, à un groupe ou à une seule personne (notification + bandeau + email facultatif)
    public function sendAnnouncement(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'body' => ['required', 'string', 'max:2000'],
            'audience' => ['required', 'in:all,clients,artisans,user'],
            'user_id' => ['required_if:audience,user', 'nullable', 'exists:users,id'],
            'level' => ['required', 'in:info,success,warning'],
            'is_banner' => ['boolean'],
            'send_email' => ['boolean'],
            'expires_in_hours' => ['nullable', 'integer', 'min:1', 'max:720'],
        ]);

        $users = User::query()->whereNull('suspended_at')->where('role', '!=', 'admin');
        match ($data['audience']) {
            'clients' => $users->where('role', 'client'),
            'artisans' => $users->where('role', 'artisan'),
            'user' => $users->where('id', $data['user_id']),
            default => null,
        };

        $recipients = (clone $users)->get(['id', 'first_name', 'email', 'role']);
        $now = now();

        foreach ($recipients->chunk(500) as $chunk) {
            DB::table('notifications')->insert($chunk->map(fn ($u) => [
                'id' => (string) \Illuminate\Support\Str::uuid(), 'type' => 'announcement', 'notifiable_type' => User::class, 'notifiable_id' => $u->id,
                'data' => json_encode(['title' => $data['title'], 'message' => $data['body'], 'url' => null], JSON_UNESCAPED_UNICODE),
                'read_at' => null, 'created_at' => $now, 'updated_at' => $now,
            ])->all());
        }

        $announcement = Announcement::create([
            'admin_id' => $request->user()->id, 'title' => $data['title'], 'body' => $data['body'], 'audience' => $data['audience'],
            'user_id' => $data['audience'] === 'user' ? $data['user_id'] : null, 'level' => $data['level'],
            'is_banner' => $data['is_banner'] ?? false, 'is_active' => true,
            'expires_at' => !empty($data['expires_in_hours']) ? now()->addHours((int) $data['expires_in_hours']) : null,
            'recipients' => $recipients->count(),
        ]);

        $emailed = 0;
        if (!empty($data['send_email'])) {
            foreach ($recipients as $u) {
                try {
                    Mail::raw($data['body'], fn ($m) => $m->to($u->email)->subject($data['title']));
                    $emailed++;
                } catch (\Throwable $e) {
                    \Log::warning('Annonce non envoyée à ' . $u->email . ' : ' . $e->getMessage());
                }
            }
        }

        Audit::log('announcement.send', 'announcement', $announcement->id, ['audience' => $data['audience'], 'recipients' => $recipients->count()]);

        return response()->json([
            'message' => "Message envoyé à {$recipients->count()} utilisateur(s)" . ($emailed ? " dont $emailed par email." : '.'),
            'announcement' => $announcement,
        ], 201);
    }

    public function retractAnnouncement(Announcement $announcement)
    {
        $announcement->update(['is_active' => false]);
        Audit::log('announcement.retract', 'announcement', $announcement->id);

        return response()->json(['message' => 'Bandeau retiré.']);
    }

    public function auditLogs(Request $request)
    {
        $q = AuditLog::with('admin')->latest();
        if ($request->filled('action')) $q->where('action', 'like', addcslashes($request->action, '%_\\') . '%');

        return response()->json(['logs' => $q->paginate(20)]);
    }

    // Annulation forcée d'une réservation (litige, fraude…)
    public function cancelBooking(Request $request, Booking $booking)
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:255']]);
        abort_if(in_array($booking->status, ['terminee', 'annulee']), 422, 'Cette réservation est déjà clôturée.');

        $booking->update(['status' => 'annulee', 'cancellation_reason' => 'Annulée par Desby : ' . $data['reason']]);
        Audit::log('booking.cancel', 'booking', $booking->id, ['reason' => $data['reason']]);
        foreach ([$booking->client, $booking->artisan] as $u) {
            Notifier::send($u, 'booking.status', 'Réservation annulée', "La réservation #{$booking->id} a été annulée par Desby : {$data['reason']}", $u->role === 'artisan' ? '/artisan/dashboard/bookings' : '/dashboard/bookings');
        }

        return response()->json(['message' => 'Réservation annulée.', 'booking' => $booking->load(['client', 'artisan', 'category'])]);
    }
}
