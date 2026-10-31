<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

// Prévient tous les utilisateurs (cloche + email) à l'arrêt et à la remise en service de la plateforme
class MaintenanceNotice
{
    /** @return array{recipients:int} */
    public static function broadcast(bool $enabled, ?string $note, ?string $eta): array
    {
        $title = $enabled ? 'Maintenance en cours' : 'Desby est de retour';
        $message = $enabled
            ? trim(($note ?: 'La plateforme est momentanément indisponible.') . ($eta ? " Retour estimé : $eta." : ''))
            : 'La maintenance est terminée. Vous pouvez de nouveau utiliser Desby normalement.';

        $users = User::query()->whereNull('suspended_at')->where('role', '!=', 'admin')->get(['id', 'first_name', 'email']);
        $now = now();

        foreach ($users->chunk(500) as $chunk) {
            DB::table('notifications')->insert($chunk->map(fn ($u) => [
                'id' => (string) Str::uuid(), 'type' => 'maintenance', 'notifiable_type' => User::class, 'notifiable_id' => $u->id,
                'data' => json_encode(['title' => $title, 'message' => $message, 'url' => null], JSON_UNESCAPED_UNICODE),
                'read_at' => null, 'created_at' => $now, 'updated_at' => $now,
            ])->all());
        }

        // Les emails partent après la réponse HTTP pour ne pas bloquer l'administrateur
        dispatch(function () use ($users, $enabled, $note, $eta, $title) {
            $sent = 0;
            foreach ($users as $u) {
                try {
                    Mail::send('emails.maintenance', ['user' => $u, 'enabled' => $enabled, 'note' => $note, 'eta' => $eta], fn ($m) => $m->to($u->email)->subject($title . ' — Desby'));
                    $sent++;
                } catch (\Throwable $e) {
                    Log::warning('Email maintenance non envoyé à ' . $u->email . ' : ' . $e->getMessage());
                }
            }
            Log::info("Maintenance : $sent email(s) envoyé(s) sur " . $users->count());
        })->afterResponse();

        return ['recipients' => $users->count()];
    }
}
