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
  .num { text-align: right; font-size: 11px; } .num b { font-size: 15px; display: block; margin-bottom: 4px; }
  .page { padding: 30px 44px; }
  .two { width: 100%; margin-bottom: 24px; } .two td { vertical-align: top; width: 50%; }
  .lab { font-size: 9px; text-transform: uppercase; letter-spacing: 1px; color: #6B1D2F; margin-bottom: 4px; font-weight: bold; }
  table.lines { width: 100%; border-collapse: collapse; }
  table.lines th { background: #E3F2E7; padding: 9px 10px; text-align: left; font-size: 9px; text-transform: uppercase; }
  table.lines td { padding: 12px 10px; border-bottom: 1px solid #E3F2E7; }
  .r { text-align: right; }
  .lab2 { font-size: 10px; color: #6b7280; }
  .sig { margin-top: 44px; width: 100%; } .sig td { width: 50%; padding: 0 14px; }
  .sig-box { border: 1px dashed #94a3b8; height: 80px; border-radius: 6px; }
  .foot { position: fixed; bottom: 18px; left: 44px; right: 44px; font-size: 8.5px; color: #8a93a6; border-top: 1px solid #E3F2E7; padding-top: 8px; text-align: center; }
</style>
</head>
<body>
@php
  $fcfa = fn ($n) => number_format((int) ($n ?? 0), 0, ',', ' ') . ' FCFA';
  $clientName = trim(($b->client->first_name ?? '') . ' ' . ($b->client->last_name ?? ''));
  $artisanName = trim(($b->artisan->first_name ?? '') . ' ' . ($b->artisan->last_name ?? ''));
@endphp
<div class="head"><table><tr>
  <td><div class="brand">DESBY.</div><div style="opacity:.8;margin-top:4px">Plateforme d'artisans · Abidjan, Côte d'Ivoire</div></td>
  <td class="num"><b>RAPPORT D'INTERVENTION</b>N° RAP-{{ $b->id }}<br>Émis le {{ now()->translatedFormat('d F Y') }}</td>
</tr></table></div>

<div class="page">
  <table class="two"><tr>
    <td><div class="lab">Client</div><b>{{ $clientName }}</b><br>{{ $b->address }}<br><span class="lab2">Ville : {{ $b->category?->name ?: 'Intervention' }}</span></td>
    <td><div class="lab">Technicien</div><b>{{ $artisanName }}</b><br>{{ $b->category?->name }}<br><span class="lab2">Intervention Desby #{{ $b->id }}</span></td>
  </tr></table>

  <table class="two"><tr>
    <td><div class="lab">Date d'intervention</div><b>{{ ($b->started_at ?? $b->scheduled_at)->format('d/m/Y') }}</b><br>Démarrée à {{ $b->started_at ? $b->started_at->format('H:i') : '—' }}</td>
    <td><div class="lab">Clôture</div><b>{{ $b->completed_at ? $b->completed_at->format('d/m/Y H:i') : '—' }}</b><br>Devis accepté : {{ number_format((int) ($b->estimated_price ?? 0), 0, ',', ' ') }} FCFA</td>
  </tr></table>

  <div class="lab">Travaux réalisés</div>
  <div class="lab2" style="margin-bottom: 12px; line-height: 1.5;">{{ $b->description }}</div>

  <table class="lines">
    <tr><th>Désignation</th><th class="r">Qté</th><th class="r">Montant</th></tr>
    <tr>
      <td><b>{{ $b->category?->name ?: 'Prestation' }}</b><br><span class="lab2">Selon description ci-dessus</span></td>
      <td class="r">1</td>
      <td class="r">{{ $fcfa($b->final_price ?? $b->estimated_price ?? 0) }}</td>
    </tr>
  </table>

  <table class="total" style="margin-top:14px;"><tr>
    <td style="width:60%"></td><td class="r" style="width:20%"><b>Total final</b></td><td class="r big" style="width:20%">{{ $fcfa($b->final_price ?? $b->estimated_price ?? 0) }}</td>
  </tr></table>

  <div class="lab2" style="margin-top:10px">Acompte versé : <b>{{ $fcfa($b->deposit_amount ?? 0) }}</b> — solde : <b>{{ $fcfa(max(0, ($b->final_price ?? $b->estimated_price ?? 0) - ($b->deposit_amount ?? 0))) }}</b></div>

  <table class="sig"><tr>
    <td><div class="lab">Signature du client</div><div class="sig-box"></div></td>
    <td><div class="lab">Signature du technicien</div><div class="sig-box"></div></td>
  </tr></table>
</div>
<div class="foot">Desby · Rapport généré automatiquement après clôture des travaux · Il atteste de la réalisation et du montant convenu, sans préjuger de la qualité des travaux (garantie « Satisfait ou Refait » 30 jours, conditions Générales d'Utilisation).</div>
</body>
</html>
