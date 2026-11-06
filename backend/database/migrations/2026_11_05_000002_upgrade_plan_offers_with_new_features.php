<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Nouvelle proposition d'offres : intégration des fonctionnalités récentes
// (paiement sécurisé / escrow, suivi VTC, garantie Satisfait ou Refait 30 jours,
// devis & factures PDF, estimateur, programme de fidélité).
return new class extends Migration
{
    public function up(): void
    {
        $now = now();

        $plans = [
            'free' => [
                'description' => 'Pour démarrer et recevoir vos premières demandes.',
                'perks' => [
                    ['text' => 'Profil public standard (3 réalisations)', 'included' => true],
                    ['text' => 'Réception des demandes de réservation', 'included' => true],
                    ['text' => 'Paiement sécurisé : fonds bloqués jusqu\'à validation du client', 'included' => true],
                    ['text' => 'Devis et factures PDF', 'included' => true],
                    ['text' => 'Suivi d\'intervention en direct (position et heure d\'arrivée)', 'included' => true],
                    ['text' => 'Badges de confiance (avis, réactivité, expérience)', 'included' => true],
                    ['text' => 'Badge Premium et mise en avant dans la recherche', 'included' => false],
                    ['text' => 'Garantie Satisfait ou Refait 30 jours', 'included' => false],
                    ['text' => 'Statistiques détaillées', 'included' => false],
                ],
            ],
            'premium' => [
                'description' => 'La formule recommandée : plus de visibilité et la garantie 30 jours.',
                'perks' => [
                    ['text' => 'Profil enrichi (10 réalisations)', 'included' => true],
                    ['text' => 'Réception des demandes de réservation', 'included' => true],
                    ['text' => 'Paiement sécurisé, devis et factures PDF', 'included' => true],
                    ['text' => 'Suivi d\'intervention en direct (position et heure d\'arrivée)', 'included' => true],
                    ['text' => 'Badge Premium sur le profil', 'included' => true],
                    ['text' => 'Mise en avant dans la recherche + 1 boost par mois', 'included' => true],
                    ['text' => 'Garantie Satisfait ou Refait 30 jours, affichée sur vos annonces', 'included' => true],
                    ['text' => 'Statistiques détaillées', 'included' => false],
                    ['text' => 'Support prioritaire', 'included' => false],
                ],
                'flags' => ['guarantee' => true],
            ],
            'pro' => [
                'description' => 'Visibilité maximale, statistiques avancées et support prioritaire.',
                'perks' => [
                    ['text' => 'Profil complet (100 réalisations)', 'included' => true],
                    ['text' => 'Réception des demandes de réservation', 'included' => true],
                    ['text' => 'Paiement sécurisé, devis et factures PDF', 'included' => true],
                    ['text' => 'Suivi d\'intervention en direct (position et heure d\'arrivée)', 'included' => true],
                    ['text' => 'Badge Pro sur le profil', 'included' => true],
                    ['text' => 'Mise en avant dans la recherche + 5 boosts par mois', 'included' => true],
                    ['text' => 'Garantie Satisfait ou Refait 30 jours, affichée sur vos annonces', 'included' => true],
                    ['text' => 'Statistiques détaillées : revenus, conversion, suivi des interventions', 'included' => true],
                    ['text' => 'Support prioritaire', 'included' => true],
                ],
                'flags' => ['guarantee' => true],
            ],
            'client_free' => [
                'description' => 'Réservez et suivez vos interventions en toute sécurité.',
                'perks' => [
                    ['text' => 'Recherche et réservation illimitées', 'included' => true],
                    ['text' => 'Estimateur de prix instantané', 'included' => true],
                    ['text' => 'Paiement sécurisé : fonds libérés après votre validation', 'included' => true],
                    ['text' => 'Suivi en direct de l\'artisan (position et heure d\'arrivée)', 'included' => true],
                    ['text' => 'Garantie Satisfait ou Refait 30 jours', 'included' => true],
                    ['text' => 'Jusqu\'à 5 artisans en favoris', 'included' => true],
                    ['text' => '2 demandes ouvertes et 3 offres de prix par mois', 'included' => true],
                    ['text' => 'Badge « Client Premium » : réponse prioritaire', 'included' => false],
                    ['text' => 'Support prioritaire', 'included' => false],
                ],
            ],
            'client_plus' => [
                'description' => 'Plus de favoris, plus d\'offres et la priorité de réponse.',
                'perks' => [
                    ['text' => 'Tout l\'Essentiel inclus', 'included' => true],
                    ['text' => 'Jusqu\'à 25 artisans en favoris', 'included' => true],
                    ['text' => '5 demandes ouvertes en même temps', 'included' => true],
                    ['text' => '15 offres de prix par mois', 'included' => true],
                    ['text' => 'Badge « Client Premium » : les artisans vous répondent en priorité', 'included' => true],
                    ['text' => 'Remise fidélité -5 % dès 3 interventions terminées', 'included' => true],
                    ['text' => 'Suivi en direct et garantie Satisfait ou Refait 30 jours', 'included' => true],
                    ['text' => 'Support prioritaire', 'included' => false],
                ],
            ],
            'client_premium' => [
                'description' => 'Tout illimité, support prioritaire et remise fidélité maximale.',
                'perks' => [
                    ['text' => 'Tout l\'Essentiel inclus', 'included' => true],
                    ['text' => 'Favoris, demandes ouvertes et offres de prix illimités', 'included' => true],
                    ['text' => 'Badge « Client Premium » : les artisans vous répondent en priorité', 'included' => true],
                    ['text' => 'Support prioritaire', 'included' => true],
                    ['text' => 'Remise fidélité jusqu\'à -10 % (Client VIP)', 'included' => true],
                    ['text' => 'Suivi en direct et garantie Satisfait ou Refait 30 jours', 'included' => true],
                ],
            ],
        ];

        foreach ($plans as $code => $plan) {
            $data = [
                'description' => $plan['description'],
                'perks' => json_encode($plan['perks'], JSON_UNESCAPED_UNICODE),
                'updated_at' => $now,
            ];

            foreach ($plan['flags'] ?? [] as $column => $value) {
                $data[$column] = $value;
            }

            DB::table('plans')->where('code', $code)->update($data);
        }
    }

    public function down(): void
    {
        // Pas de retour arrière : les libellés précédents n'ont pas d'intérêt métier.
    }
};
