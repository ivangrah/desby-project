<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ArtisanProfile;
use App\Models\Booking;
use App\Models\Category;
use App\Models\PaymentTransaction;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Services\Audit;
use App\Support\SafePath;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Export PDF des statistiques de la plateforme
class AdminReportController extends Controller
{
    public function export(Request $request)
    {
        $data = $request->validate([
            'type' => ['required', 'in:overview,billing,users,bookings'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);

        $from = Carbon::parse($data['from'] ?? now()->startOfMonth())->startOfDay();
        $to = Carbon::parse($data['to'] ?? now())->endOfDay();
        $type = $data['type'];

        $statusLabels = ['en_attente' => 'En attente', 'confirmee' => 'Confirmée', 'en_cours' => 'En cours', 'terminee' => 'Terminée', 'annulee' => 'Annulée'];

        $bookings = Booking::whereBetween('created_at', [$from, $to]);
        $paid = PaymentTransaction::where('status', 'completed')->whereBetween('created_at', [$from, $to]);

        $report = [
            'type' => $type,
            'from' => $from, 'to' => $to,
            'generated_at' => now(),
            'generated_by' => $request->user()->first_name . ' ' . $request->user()->last_name,
            'kpi' => [
                'users_total' => User::count(),
                'clients' => User::where('role', 'client')->count(),
                'artisans' => User::where('role', 'artisan')->count(),
                'artisans_approved' => ArtisanProfile::where('is_approved', true)->count(),
                'artisans_pending' => ArtisanProfile::where('verification_status', 'pending')->count(),
                'new_users' => User::whereBetween('created_at', [$from, $to])->count(),
                'bookings' => (clone $bookings)->count(),
                'completed' => (clone $bookings)->where('status', 'terminee')->count(),
                'cancelled' => (clone $bookings)->where('status', 'annulee')->count(),
                'revenue' => (int) (clone $paid)->sum('amount'),
                'transactions' => (clone $paid)->count(),
                'active_paid' => Subscription::where('status', 'active')->where('plan', '!=', 'free')->where('expires_at', '>', now())->count(),
            ],
            'status_breakdown' => collect($statusLabels)->map(fn ($label, $key) => ['label' => $label, 'count' => (clone $bookings)->where('status', $key)->count()])->values(),
            'plans' => Plan::orderBy('sort_order')->get()->map(fn ($p) => [
                'name' => $p->name, 'price' => $p->price,
                'subscribers' => Subscription::where('plan', $p->code)->where('status', 'active')->count(),
                'revenue' => (int) PaymentTransaction::where('status', 'completed')->where('subscription_plan', $p->code)->whereBetween('created_at', [$from, $to])->sum('amount'),
            ]),
            'top_categories' => Booking::whereBetween('bookings.created_at', [$from, $to])->join('categories', 'categories.id', '=', 'bookings.category_id')
                ->select('categories.name', DB::raw('count(*) as total'))->groupBy('categories.name')->orderByDesc('total')->limit(6)->get(),
            'top_artisans' => ArtisanProfile::with('user')->where('is_approved', true)->orderByDesc('total_bookings')->orderByDesc('average_rating')->limit(8)->get(),
            'transactions' => in_array($type, ['overview', 'billing']) ? PaymentTransaction::with('user')->whereBetween('created_at', [$from, $to])->latest()->limit(200)->get() : collect(),
            'users' => in_array($type, ['overview', 'users']) ? User::whereBetween('created_at', [$from, $to])->latest()->limit(200)->get() : collect(),
            'bookings_list' => $type === 'bookings' ? Booking::with(['client', 'artisan', 'category'])->whereBetween('created_at', [$from, $to])->latest()->limit(300)->get() : collect(),
            'labels' => $statusLabels,
        ];

        Audit::log('report.export', 'report', null, ['type' => $type, 'from' => $from->toDateString(), 'to' => $to->toDateString()]);

        $names = ['overview' => 'synthese', 'billing' => 'facturation', 'users' => 'utilisateurs', 'bookings' => 'reservations'];
        $filename = SafePath::filename('desby-' . $names[$type] . '-' . $from->format('Ymd') . '-' . $to->format('Ymd') . '.pdf', 'rapport.pdf');

        return Pdf::loadView('reports.admin', $report)->setPaper('a4')
            ->download($filename);
    }
}
