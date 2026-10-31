<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PaymentTransaction;
use App\Models\Plan;
use App\Support\SafePath;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;

class InvoiceController extends Controller
{
    // Factures de l'artisan connecté
    public function mine(Request $request)
    {
        $items = PaymentTransaction::where('user_id', $request->user()->id)->latest()->get()
            ->map(fn ($t) => [
                'id' => $t->id, 'reference' => $t->reference, 'invoice_number' => $t->invoice_number, 'plan' => $t->subscription_plan,
                'amount' => $t->amount, 'status' => $t->status, 'paid_at' => $t->paid_at, 'created_at' => $t->created_at,
            ]);

        return response()->json(['invoices' => $items]);
    }

    public function pdf(Request $request, PaymentTransaction $transaction)
    {
        abort_unless($request->user()->role === 'admin' || $transaction->user_id === $request->user()->id, 403, 'Non autorisé.');
        abort_unless($transaction->status === 'completed' || $transaction->status === 'refunded', 404, "Aucune facture pour une transaction non réglée.");

        $plan = Plan::where('code', $transaction->subscription_plan)->first();

        $filename = SafePath::filename(($transaction->invoice_number ?? 'facture-' . $transaction->id) . '.pdf', 'facture.pdf');

        return Pdf::loadView('reports.invoice', ['t' => $transaction->load('user'), 'plan' => $plan])
            ->setPaper('a4')
            ->download($filename);
    }
}
