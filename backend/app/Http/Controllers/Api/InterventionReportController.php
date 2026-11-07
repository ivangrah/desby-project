<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;

// Rapport d'intervention PDF automatique après clôture du chantier
class InterventionReportController extends Controller
{
    public function show(Request $request, Booking $booking)
    {
        $user = $request->user();
        $isAdmin = $user->role === 'admin';
        $isArtisan = $user->role === 'artisan' && (int) $booking->artisan_id === (int) $user->id;
        $isClient = $user->role === 'client' && (int) $booking->client_id === (int) $user->id;

        abort_unless($isAdmin || $isArtisan || $isClient, 403, 'Non autorisé.');
        abort_unless($booking->status === 'terminee', 404, "Le rapport n'est disponible qu'après la clôture de l'intervention.");

        $booking->load(['client:id,first_name,last_name,avatar,city', 'artisan:id,first_name,last_name,avatar,city', 'category']);

        $filename = \App\Support\SafePath::filename('desby-intervention-' . $booking->id . '.pdf', 'intervention.pdf');

        return Pdf::loadView('reports.intervention', ['b' => $booking])
            ->setPaper('a4')
            ->download($filename);
    }
}
