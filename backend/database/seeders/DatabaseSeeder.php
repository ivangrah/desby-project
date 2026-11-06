<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Category;
use App\Models\ArtisanProfile;
use App\Models\Availability;
use App\Models\Booking;
use App\Models\Review;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\Portfolio;
use App\Models\Subscription;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Carbon\Carbon;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Création des catégories
        $categoriesData = [
            [
                'name' => 'Plomberie',
                'slug' => 'plomberie',
                'icon' => 'fa-solid fa-wrench',
                'description' => 'Dépannage de fuites, robinetterie, tuyauterie et chauffe-eau.'
            ],
            [
                'name' => 'Électricité',
                'slug' => 'electricite',
                'icon' => 'fa-solid fa-bolt',
                'description' => 'Installation électrique, dépannage, tableaux électriques.'
            ],
            [
                'name' => 'Menuiserie',
                'slug' => 'menuiserie',
                'icon' => 'fa-solid fa-hammer',
                'description' => 'Fabrication et réparation de meubles, portes et fenêtres.'
            ],
            [
                'name' => 'Maçonnerie',
                'slug' => 'maconnerie',
                'icon' => 'fa-solid fa-trowel-bricks',
                'description' => 'Travaux de maçonnerie générale, chape, pose de briques.'
            ],
            [
                'name' => 'Peinture',
                'slug' => 'peinture',
                'icon' => 'fa-solid fa-paint-roller',
                'description' => 'Peinture intérieure, extérieure et revêtements muraux.'
            ],
            [
                'name' => 'Climatisation',
                'slug' => 'climatisation',
                'icon' => 'fa-solid fa-snowflake',
                'description' => 'Installation, nettoyage et recharge de climatiseurs.'
            ],
            [
                'name' => 'Serrurerie',
                'slug' => 'serrurerie',
                'icon' => 'fa-solid fa-key',
                'description' => 'Ouverture de portes, blindage et remplacement de serrures.'
            ],
            [
                'name' => 'Jardinage',
                'slug' => 'jardinage',
                'icon' => 'fa-solid fa-seedling',
                'description' => 'Tonte de pelouse, aménagement paysager, taille de haies.'
            ],
        ];

        $categories = [];
        foreach ($categoriesData as $cat) {
            $categories[] = Category::create($cat);
        }

        // 2. Création de l'Administrateur
        $admin = User::forceCreate([
            'first_name' => 'Admin',
            'last_name' => 'Desby',
            'email' => 'admin@desby.ci',
            'phone' => '+2250102030405',
            'password' => Hash::make('password123'),
            'role' => 'admin',
            'city' => 'Abidjan',
            'is_verified' => true,
            'email_verified_at' => now(),
        ]);

        // 3. Création des Clients
        $client = User::forceCreate([
            'first_name' => 'Aminata',
            'last_name' => 'Kone',
            'email' => 'client@desby.ci',
            'phone' => '+2250707070707',
            'password' => Hash::make('password123'),
            'role' => 'client',
            'city' => 'Abidjan',
            'is_verified' => true,
            'email_verified_at' => now(),
        ]);

        $clients = [$client];
        $clientNames = [
            ['Jean', 'Kouassi', 'jean.kouassi@desby.ci', '+2250505050505', 'Bouaké'],
            ['Mariam', 'Diarrassouba', 'mariam.d@desby.ci', '+2250606060606', 'Yamoussoukro'],
            ['Koffi', 'N\'guessan', 'koffi.n@desby.ci', '+2250808080808', 'Abidjan'],
        ];

        foreach ($clientNames as $cData) {
            $clients[] = User::forceCreate([
                'first_name' => $cData[0],
                'last_name' => $cData[1],
                'email' => $cData[2],
                'phone' => $cData[3],
                'password' => Hash::make('password123'),
                'role' => 'client',
                'city' => $cData[4],
                'is_verified' => true,
                'email_verified_at' => now(),
            ]);
        }

        // 4. Création des Artisans
        $artisan1 = User::forceCreate([
            'first_name' => 'Kouame',
            'last_name' => 'Jean-Baptiste',
            'email' => 'artisan@desby.ci',
            'phone' => '+2250909090909',
            'password' => Hash::make('password123'),
            'role' => 'artisan',
            'city' => 'Abidjan',
            'is_verified' => true,
            'email_verified_at' => now(),
        ]);

        $artisanProfiles = [];
        
        // Profil Artisan 1 (Plombier)
        $profile1 = ArtisanProfile::forceCreate([
            'user_id' => $artisan1->id,
            'bio' => 'Plombier professionnel avec plus de 12 ans d\'expérience. Spécialisé en recherche de fuites, dépannage express et pose de sanitaires. Travail rapide et propre sur tout Abidjan.',
            'experience_years' => 12,
            'intervention_zones' => ['Cocody', 'Yopougon', 'Marcory', 'Plateau'],
            'pricing' => [
                'min' => 15000,
                'max' => 75000,
                'type' => 'intervention'
            ],
            'is_approved' => true,
            'average_rating' => 4.9,
            'total_reviews' => 12,
            'total_bookings' => 15,
            'verification_status' => 'verified',
            'approved_at' => now(),
        ]);
        $profile1->categories()->attach($categories[0]->id); // Plomberie
        $artisanProfiles[] = $profile1;

        // Créer abonnement Premium simulé pour Artisan 1
        Subscription::create([
            'user_id' => $artisan1->id,
            'plan' => 'premium',
            'status' => 'active',
            'started_at' => now()->subDays(10),
            'expires_at' => now()->addDays(20),
            'features' => ['badge' => true, 'portfolio_limit' => 10, 'search_boost' => true],
        ]);

        // Portfolios Artisan 1
        Portfolio::create([
            'artisan_profile_id' => $profile1->id,
            'title' => 'Rénovation complète salle de bain',
            'description' => 'Changement de la tuyauterie en cuivre et pose d\'une douche italienne.',
            'images' => ['https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=500'],
            'category_id' => $categories[0]->id,
        ]);

        // Horaires de dispo Artisan 1
        for ($day = 1; $day <= 6; $day++) {
            Availability::create([
                'artisan_profile_id' => $profile1->id,
                'day_of_week' => $day,
                'start_time' => '08:00:00',
                'end_time' => '18:00:00',
                'is_available' => true,
            ]);
        }

        // Autres Artisans
        $artisanData = [
            ['Issa', 'Sangare', 'issa.s@desby.ci', '+2250101010101', 'Abidjan', 1, 'Électricien qualifié résolvant tous vos problèmes de court-circuit, installation de compteurs et éclairages.', 8, ['Cocody', 'Plateau', 'Marcory'], 10000, 50000, 'pro'],
            ['Michel', 'Koffi', 'michel.k@desby.ci', '+2250202020202', 'Bouaké', 2, 'Menuisier de père en fils. Conception de portes blindées, placards sur mesure et mobilier en teck.', 15, ['Bouaké Ville'], 25000, 150000, 'free'],
            ['Awa', 'Coulibaly', 'awa.c@desby.ci', '+2250303030303', 'Yamoussoukro', 4, 'Peintre en bâtiment. Finitions parfaites, application d\'enduits et conseils déco personnalisés.', 5, ['Yamoussoukro'], 5000, 20000, 'premium'],
        ];

        foreach ($artisanData as $aData) {
            $artisan = User::forceCreate([
                'first_name' => $aData[0],
                'last_name' => $aData[1],
                'email' => $aData[2],
                'phone' => $aData[3],
                'password' => Hash::make('password123'),
                'role' => 'artisan',
                'city' => $aData[4],
                'is_verified' => true,
                'email_verified_at' => now(),
            ]);

            $profile = ArtisanProfile::forceCreate([
                'user_id' => $artisan->id,
                'bio' => $aData[6],
                'experience_years' => $aData[7],
                'intervention_zones' => $aData[8],
                'pricing' => [
                    'min' => $aData[9],
                    'max' => $aData[10],
                    'type' => 'intervention'
                ],
                'is_approved' => true,
                'average_rating' => 4.7,
                'total_reviews' => 4,
                'total_bookings' => 5,
                'verification_status' => 'verified',
                'approved_at' => now(),
            ]);
            $profile->categories()->attach($categories[$aData[5]]->id);
            $artisanProfiles[] = $profile;

            // Abonnement
            Subscription::create([
                'user_id' => $artisan->id,
                'plan' => $aData[11],
                'status' => 'active',
                'started_at' => now()->subDays(5),
                'expires_at' => now()->addDays(25),
                'features' => ['badge' => ($aData[11] !== 'free')],
            ]);

            // Availabilities
            for ($day = 1; $day <= 5; $day++) {
                Availability::create([
                    'artisan_profile_id' => $profile->id,
                    'day_of_week' => $day,
                    'start_time' => '08:00:00',
                    'end_time' => '17:00:00',
                    'is_available' => true,
                ]);
            }
        }

        // 5. Création des Réservations, Avis et Messages
        // Réservation 1 : Terminée avec Avis
        $booking1 = Booking::create([
            'client_id' => $client->id,
            'artisan_id' => $artisan1->id,
            'category_id' => $categories[0]->id, // Plomberie
            'status' => 'terminee',
            'description' => 'Fuite d\'eau sous l\'évier de la cuisine.',
            'address' => 'Cocody, Angré, Cité Star 5',
            'scheduled_at' => Carbon::now()->subDays(3)->setHour(10)->setMinute(0),
            'started_at' => Carbon::now()->subDays(3)->setHour(10)->setMinute(15),
            'completed_at' => Carbon::now()->subDays(3)->setHour(11)->setMinute(45),
            'estimated_price' => 15000.00,
            'final_price' => 15000.00,
        ]);

        Review::create([
            'booking_id' => $booking1->id,
            'client_id' => $client->id,
            'artisan_id' => $artisan1->id,
            'rating' => 5,
            'punctuality_rating' => 5,
            'quality_rating' => 5,
            'value_rating' => 5,
            'communication_rating' => 5,
            'comment' => 'Très professionnel, est venu à l\'heure et a résolu la fuite rapidement. Je recommande vivement Jean-Baptiste !',
            'artisan_reply' => 'Merci Aminata pour votre confiance. C\'était un plaisir de vous aider.',
        ]);

        // Réservation 2 : Confirmée (Futur)
        Booking::create([
            'client_id' => $client->id,
            'artisan_id' => $artisan1->id,
            'category_id' => $categories[0]->id,
            'status' => 'confirmee',
            'description' => 'Remplacement du mitigeur de la douche.',
            'address' => 'Cocody, Angré, Cité Star 5',
            'scheduled_at' => Carbon::now()->addDays(2)->setHour(14)->setMinute(0),
            'estimated_price' => 20000.00,
        ]);

        // Réservation 3 : En attente
        Booking::create([
            'client_id' => $clients[1]->id,
            'artisan_id' => $artisan1->id,
            'category_id' => $categories[0]->id,
            'status' => 'en_attente',
            'description' => 'Installation d\'un nouveau chauffe-eau électrique.',
            'address' => 'Yamoussoukro, Quartier 220 logements',
            'scheduled_at' => Carbon::now()->addDays(5)->setHour(9)->setMinute(30),
            'estimated_price' => 35000.00,
        ]);

        // 6. Messagerie
        $conversation = Conversation::create([
            'client_id' => $client->id,
            'artisan_id' => $artisan1->id,
            'booking_id' => $booking1->id,
            'last_message_at' => now(),
        ]);

        Message::create([
            'conversation_id' => $conversation->id,
            'sender_id' => $client->id,
            'content' => 'Bonjour, j\'ai une fuite sous mon évier. Seriez-vous disponible ce matin ?',
            'type' => 'text',
            'created_at' => now()->subDays(3)->subHours(2),
        ]);

        Message::create([
            'conversation_id' => $conversation->id,
            'sender_id' => $artisan1->id,
            'content' => 'Bonjour. Oui, je peux passer vers 10h. Est-ce que cela vous convient ?',
            'type' => 'text',
            'created_at' => now()->subDays(3)->subHours(1)->subMinutes(45),
        ]);

        Message::create([
            'conversation_id' => $conversation->id,
            'sender_id' => $client->id,
            'content' => 'C\'est parfait. Voici mon adresse : Cocody Angré, Cité Star 5.',
            'type' => 'text',
            'created_at' => now()->subDays(3)->subHours(1)->subMinutes(30),
            'read_at' => now()->subDays(3)->subHours(1)->subMinutes(25),
        ]);
    }
}
