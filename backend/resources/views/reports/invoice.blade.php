<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<style>
  @page { margin: 0; }
  * { font-family: 'DejaVu Sans', sans-serif; }
  body { margin: 0; color: #0B1A33; font-size: 11px; }
  .head { background: #6B1D2F; color: #fff; padding: 34px 44px; }
  .head table { width: 100%; } .head td { vertical-align: top; }
  .brand { font-size: 22px; font-weight: bold; }
  .num { text-align: right; font-size: 11px; } .num b { font-size: 16px; display: block; margin-bottom: 4px; }
  .page { padding: 30px 44px; }
  .two { width: 100%; margin-bottom: 26px; } .two td { vertical-align: top; width: 50%; }
  .lab { font-size: 9px; text-transform: uppercase; letter-spacing: 1px; color: #6B1D2F; margin-bottom: 4px; font-weight: bold; }
  table.lines { width: 100%; border-collapse: collapse; }
  table.lines th { background: #E3F2E7; padding: 9px 10px; text-align: left; font-size: 9px; text-transform: uppercase; }
  table.lines td { padding: 12px 10px; border-bottom: 1px solid #E3F2E7; }
  .r { text-align: right; }
  .total { margin-top: 18px; width: 100%; } .total td { padding: 5px 10px; } .total .big { font-size: 16px; font-weight: bold; color: #6B1D2F; }
  .paid { display: inline-block; border: 2px solid #1F7A4D; color: #1F7A4D; padding: 4px 14px; font-weight: bold; letter-spacing: 2px; margin-top: 20px; }
  .refunded { border-color: #b3261e; color: #b3261e; }
  .foot { position: fixed; bottom: 18px; left: 44px; right: 44px; font-size: 8.5px; color: #8a93a6; border-top: 1px solid #E3F2E7; padding-top: 8px; text-align: center; }
</style>
</head>
<body>
@php $fcfa = fn ($n) => number_format((int) $n, 0, ',', ' ') . ' FCFA'; $date = $t->paid_at ?? $t->created_at; @endphp
<div class="head"><table><tr>
  <td><div class="brand">DESBY.</div><div style="opacity:.8;margin-top:4px">Plateforme d'artisans · Abidjan, Côte d'Ivoire</div></td>
  <td class="num"><b>FACTURE</b>{{ $t->invoice_number ?? '—' }}<br>Émise le {{ $date->translatedFormat('d F Y') }}</td>
</tr></table></div>

<div class="page">
  <table class="two"><tr>
    <td><div class="lab">Facturé à</div><b>{{ $t->user->first_name }} {{ $t->user->last_name }}</b><br>{{ $t->user->email }}<br>{{ $t->user->phone }}<br>{{ $t->user->city }}</td>
    <td><div class="lab">Paiement</div>Référence : {{ $t->reference }}<br>Moyen : {{ $t->method ?? 'Mobile Money' }}<br>Date : {{ $date->format('d/m/Y H:i') }}</td>
  </tr></table>

  <table class="lines">
    <tr><th>Désignation</th><th class="r">Durée</th><th class="r">Montant</th></tr>
    <tr>
      <td><b>Abonnement Desby {{ $plan->name ?? ucfirst($t->subscription_plan) }}</b><br><span style="color:#6a7388">Visibilité et outils artisan</span></td>
      <td class="r">{{ $plan->duration_days ?? 30 }} jours</td>
      <td class="r">{{ $fcfa($t->amount) }}</td>
    </tr>
  </table>

  <table class="total">
    <tr><td></td><td class="r" style="width:30%">Total TTC</td><td class="r big" style="width:30%">{{ $fcfa($t->amount) }}</td></tr>
  </table>

  <div class="paid {{ $t->status === 'refunded' ? 'refunded' : '' }}">{{ $t->status === 'refunded' ? 'REMBOURSÉE' : 'PAYÉE' }}</div>
</div>
<div class="foot">Desby · Merci pour votre confiance · Cette facture est générée automatiquement et fait foi de paiement.</div>
</body>
</html>
