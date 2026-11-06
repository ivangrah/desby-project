<?php

namespace App\Services;

use App\Models\ArtisanProfile;
use App\Models\Conversation;
use App\Models\Message;

class BadgeService
{
    // Calcule la liste des badges dynamiques d'un technicien à partir de ses données réelles
    public function forProfile(ArtisanProfile $profile): array
    {
        $badges = [];

        if ($profile->verification_status === 'verified' || $profile->is_approved) {
            $badges[] = ['code' => 'verified', 'label' => 'Artisan vérifié', 'icon' => 'fa-shield-check', 'color' => 'vert'];
        }

        if ((float) $profile->average_rating >= 4.5 && (int) $profile->total_reviews >= 3) {
            $badges[] = ['code' => 'top_rated', 'label' => 'Top évaluation', 'icon' => 'fa-star', 'color' => 'sun'];
        }

        if ((int) $profile->experience_years >= 5) {
            $badges[] = ['code' => 'experienced', 'label' => 'Expérimenté', 'icon' => 'fa-award', 'color' => 'bordeaux'];
        }

        if ($profile->available_now) {
            $badges[] = ['code' => 'available_now', 'label' => 'Disponible maintenant', 'icon' => 'fa-bolt', 'color' => 'vert'];
        }

        if ((int) $profile->total_bookings >= 10) {
            $badges[] = ['code' => 'popular', 'label' => 'Populaire', 'icon' => 'fa-fire', 'color' => 'bordeaux'];
        }

        if ($profile->created_at && $profile->created_at->greaterThan(now()->subDays(30))) {
            $badges[] = ['code' => 'new', 'label' => 'Nouveau', 'icon' => 'fa-sparkles', 'color' => 'sun'];
        }

        // Réponse rapide : temps moyen de réponse aux messages clients <= 60 min
        if ($this->isFastResponder($profile)) {
            $badges[] = ['code' => 'fast_response', 'label' => 'Réponse < 1h', 'icon' => 'fa-clock', 'color' => 'vert'];
        }

        return $badges;
    }

    // Score numérique pour le tri dans les résultats de recherche
    public function score(ArtisanProfile $profile): int
    {
        return count($this->forProfile($profile));
    }

    // Vérifie si le technicien répond en moyenne en moins d'une heure
    private function isFastResponder(ArtisanProfile $profile): bool
    {
        try {
            $convIds = Conversation::where('artisan_id', $profile->user_id)->pluck('id');
            if ($convIds->isEmpty()) {
                return false;
            }

            $totalMinutes = 0;
            $count = 0;

            foreach ($convIds as $cid) {
                $firstClient = Message::where('conversation_id', $cid)
                    ->where('sender_id', '!=', $profile->user_id)
                    ->orderBy('created_at')
                    ->first();

                if (!$firstClient) {
                    continue;
                }

                $firstReply = Message::where('conversation_id', $cid)
                    ->where('sender_id', $profile->user_id)
                    ->where('created_at', '>', $firstClient->created_at)
                    ->orderBy('created_at')
                    ->first();

                if (!$firstReply) {
                    continue;
                }

                $totalMinutes += $firstClient->created_at->diffInMinutes($firstReply->created_at);
                $count++;
            }

            return $count > 0 && ($totalMinutes / $count) <= 60;
        } catch (\Throwable $e) {
            return false;
        }
    }
}
