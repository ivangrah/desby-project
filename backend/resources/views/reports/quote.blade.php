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
  .doc-type { font-size: 11px; text-transform: uppercase; letter-spacing: 3px; opacity: .85; margin-top: 8px; font-weight: bold; }
  .num { text-align: right; font-size: 11px; }
  .num b { font-size: 16px; display: block; margin-bottom: 4px; }
  .page { padding: 30px 44px; }
  .two { width: 100%; margin-bottom: 26px; } .two td { vertical-align: top; width: 50%; }
  .lab { font-size: 9px; text-transform: uppercase; letter-spacing: 1px; color: #6B1D2F; margin-bottom: 4px; font-weight: bold; }
  table.lines { width: 100%; border-collapse: collapse; }
  table.lines th { background: #6B1D2F; color: #fff; padding: 9px 10px; text-align: left; font-size: 9px; text-transform: uppercase; }
  table.lines td { padding: 12px 10px; border-bottom: 1px solid #E3F2E7; }
  .r { text-align: right; }
  .total { margin-top: 18px; width: 100%; } .total td { padding: 5px 10px; } .total .big { font-size: 16px; font-weight: bold; color: #6B1D2F; }
  .accepted { display: inline-block; border: 2px solid #1F7A4D; color: #1F7A4D; padding: 4px 14px; font-weight: bold; letter-spacing: 2px; margin-top: 20px; }
  .issued { display: inline-block; border: 2px solid #6B1D2F; color: #6B1D2F; padding: 4px 14px; font-weight: bold; letter-spacing: 2px; margin-top: 20px; }
  .foot { position: fixed; bottom: 18px; left: 44px; right: 44px; font-size: 8.5px; color: #8a93a6; border-top: 1px solid #E3F2E7; padding-top: 8px; text-align: center; }
</style>
</head>
<body>
@php
  $fcfa = fn ($n) => number_format((int) $n, 0, ',', ' ') . ' FCFA';
  $artisan = $artisan ?? null;
  $client = $client ?? null;
  $date = $date ?? now();
@endphp
<div class="head"><table><tr>
  <td><div class="brand">DESBY.</div><div style="opacity:.8;margin-top:4px">Plateforme d'artisans · Abidjan, Côte d'Ivoire</div></td>
  <td class="num"><b>{{ strtoupper($kind ?? 'DEVIS') }}</b>{{ $numero }}<br>Émis le {{ $date->translatedFormat('d F Y') }}</td>
</tr></table></div>

<div class="page">
  <table class="two"><tr>
    <td>
      <div class="lab">Devisé par</div>
      <b>{{ $artisan?->first_name }} {{ $artisan?->last_name }}</b><br>
      <span style="color:#6a7388">{{ $artisan?->city ?? 'Abidjan' }}</span>
    </td>
    <td>
      <div class="lab">Client</div>
      <b>{{ $client?->first_name }} {{ $client?->last_name }}</b><br>
      <span style="color:#6a7388">{{ $client?->email }} · {{ $client?->city }}</span>
    </td>
  </tr></table>

  @if ($booking)
  <table class="two"><tr>
    <td><div class="lab">Demande</div>Référence réservation : #{{ $booking->id }}<br>Statut : {{ ucfirst($booking->status) }}</td>
    <td><div class="lab">Intervention</div>{{ $booking->scheduled_at ? $booking->scheduled_at->translatedFormat('d F Y à H:i') : '' }}</td>
  </tr></table>
  @endif

  <table class="lines">
    <tr><th>Désignation</th><th class="r">Qté</th><th class="r">Prix un.</th><th class="r">Total</th></tr>
    @foreach ($lines as $line)
    <tr>
      <td><b>{{ $line['label'] }}</b></td>
      <td class="r">{{ $line['qty'] }}</td>
      <td class="r">{{ $fcfa($line['unit_price']) }}</td>
      <td class="r">{{ $fcfa($line['qty'] * $line['unit_price']) }}</td>
    </tr>
    @endforeach
  </table>

  <table class="total">
    <tr><td></td><td class="r" style="width:30%">Total TTC</td><td class="r big" style="width:30%">{{ $fcfa($total) }}</td></tr>
  </table>

  <div class="accepted">{{ $status }}</div>
</div>
<div class="foot">Desby · {{ $kind === 'facture' ? 'Facture' : 'Devis' }} n° {{ $numero }} · Ce document est généré automatiquement à partir de l'offre acceptée.</div>
</body>
</html>
