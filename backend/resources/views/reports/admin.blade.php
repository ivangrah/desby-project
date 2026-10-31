<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<style>
  @page { margin: 0; }
  * { font-family: 'DejaVu Sans', sans-serif; }
  body { margin: 0; color: #0B1A33; font-size: 10px; }
  .cover { background: #6B1D2F; color: #fff; padding: 34px 40px 30px; }
  .cover h1 { margin: 0 0 4px; font-size: 24px; }
  .cover .sub { font-size: 11px; opacity: .8; }
  .brand { font-size: 13px; font-weight: bold; letter-spacing: 1px; margin-bottom: 18px; }
  .page { padding: 24px 40px 40px; }
  h2 { font-size: 13px; margin: 22px 0 8px; color: #6B1D2F; border-bottom: 2px solid #E3F2E7; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #E3F2E7; text-align: left; padding: 6px 8px; font-size: 9px; text-transform: uppercase; }
  td { padding: 6px 8px; border-bottom: 1px solid #E3F2E7; }
  .kpis td.k { width: 25%; padding: 0 6px 10px 0; border: 0; }
  .kpi { background: #F3FAF5; border-radius: 6px; padding: 10px 12px; }
  .kpi .v { font-size: 18px; font-weight: bold; color: #6B1D2F; }
  .kpi .l { font-size: 8.5px; color: #55607a; margin-top: 2px; }
  .r { text-align: right; } .muted { color: #6a7388; }
  .bar { background: #E3F2E7; height: 8px; border-radius: 4px; } .bar i { display: block; height: 8px; border-radius: 4px; background: #6B1D2F; }
  .foot { position: fixed; bottom: 14px; left: 40px; right: 40px; font-size: 8px; color: #8a93a6; border-top: 1px solid #E3F2E7; padding-top: 6px; }
</style>
</head>
<body>
@php
  $fcfa = fn ($n) => number_format((int) $n, 0, ',', ' ') . ' FCFA';
  $titles = ['overview' => 'Synthèse de la plateforme', 'billing' => 'Rapport de facturation', 'users' => 'Rapport utilisateurs', 'bookings' => 'Rapport des réservations'];
  $k = $kpi;
@endphp
<div class="cover">
  <div class="brand">DESBY.</div>
  <h1>{{ $titles[$type] }}</h1>
  <div class="sub">Période du {{ $from->translatedFormat('d F Y') }} au {{ $to->translatedFormat('d F Y') }}</div>
</div>

<div class="page">
  <h2>Indicateurs clés</h2>
  <table class="kpis"><tr>
    <td class="k"><div class="kpi"><div class="v">{{ $k['new_users'] }}</div><div class="l">Nouveaux inscrits</div></div></td>
    <td class="k"><div class="kpi"><div class="v">{{ $k['bookings'] }}</div><div class="l">Réservations créées</div></div></td>
    <td class="k"><div class="kpi"><div class="v">{{ $k['completed'] }}</div><div class="l">Interventions terminées</div></div></td>
    <td class="k"><div class="kpi"><div class="v">{{ $fcfa($k['revenue']) }}</div><div class="l">Revenus d'abonnements</div></div></td>
  </tr><tr>
    <td class="k"><div class="kpi"><div class="v">{{ $k['clients'] }}</div><div class="l">Clients (total)</div></div></td>
    <td class="k"><div class="kpi"><div class="v">{{ $k['artisans_approved'] }}/{{ $k['artisans'] }}</div><div class="l">Artisans approuvés / total</div></div></td>
    <td class="k"><div class="kpi"><div class="v">{{ $k['artisans_pending'] }}</div><div class="l">Dossiers en attente</div></div></td>
    <td class="k"><div class="kpi"><div class="v">{{ $k['active_paid'] }}</div><div class="l">Abonnés payants actifs</div></div></td>
  </tr></table>

  @if (in_array($type, ['overview', 'bookings']))
  <h2>Réservations par statut</h2>
  @php $max = max(1, $status_breakdown->max('count')); @endphp
  <table>
    @foreach ($status_breakdown as $s)
      <tr><td style="width:22%">{{ $s['label'] }}</td><td><div class="bar"><i style="width: {{ ($s['count'] / $max) * 100 }}%"></i></div></td><td class="r" style="width:10%"><b>{{ $s['count'] }}</b></td></tr>
    @endforeach
  </table>
  @if ($top_categories->count())
  <h2>Métiers les plus demandés</h2>
  <table><tr><th>Métier</th><th class="r">Réservations</th></tr>
    @foreach ($top_categories as $c)<tr><td>{{ $c->name }}</td><td class="r">{{ $c->total }}</td></tr>@endforeach
  </table>
  @endif
  @endif

  @if ($type === 'overview')
  <h2>Meilleurs artisans</h2>
  <table><tr><th>Artisan</th><th>Ville</th><th class="r">Interventions</th><th class="r">Note</th></tr>
    @foreach ($top_artisans as $a)
      <tr><td>{{ $a->user->first_name }} {{ $a->user->last_name }}</td><td>{{ $a->user->city ?? '—' }}</td><td class="r">{{ $a->total_bookings }}</td><td class="r">{{ number_format($a->average_rating, 1) }} / 5 ({{ $a->total_reviews }})</td></tr>
    @endforeach
  </table>
  @endif

  @if (in_array($type, ['overview', 'billing']))
  <h2>Offres d'abonnement</h2>
  <table><tr><th>Offre</th><th class="r">Prix</th><th class="r">Abonnés actifs</th><th class="r">Revenus (période)</th></tr>
    @foreach ($plans as $p)<tr><td>{{ $p['name'] }}</td><td class="r">{{ $fcfa($p['price']) }}</td><td class="r">{{ $p['subscribers'] }}</td><td class="r">{{ $fcfa($p['revenue']) }}</td></tr>@endforeach
    <tr><td colspan="3"><b>Total encaissé</b></td><td class="r"><b>{{ $fcfa($k['revenue']) }}</b></td></tr>
  </table>
  @if ($transactions->count())
  <h2>Transactions de la période ({{ $transactions->count() }})</h2>
  <table><tr><th>Date</th><th>Facture</th><th>Artisan</th><th>Offre</th><th>Statut</th><th class="r">Montant</th></tr>
    @foreach ($transactions as $t)
      <tr><td>{{ $t->created_at->format('d/m/Y') }}</td><td>{{ $t->invoice_number ?? '—' }}</td><td>{{ $t->user->first_name ?? '' }} {{ $t->user->last_name ?? '' }}</td><td>{{ ucfirst($t->subscription_plan) }}</td><td>{{ $t->status }}</td><td class="r">{{ $fcfa($t->amount) }}</td></tr>
    @endforeach
  </table>
  @endif
  @endif

  @if (in_array($type, ['overview', 'users']) && $users->count())
  <h2>Inscriptions de la période ({{ $users->count() }})</h2>
  <table><tr><th>Date</th><th>Nom</th><th>Rôle</th><th>Ville</th><th>Email</th></tr>
    @foreach ($users as $u)<tr><td>{{ $u->created_at->format('d/m/Y') }}</td><td>{{ $u->first_name }} {{ $u->last_name }}</td><td>{{ $u->role }}</td><td>{{ $u->city ?? '—' }}</td><td>{{ $u->email }}</td></tr>@endforeach
  </table>
  @endif

  @if ($type === 'bookings' && $bookings_list->count())
  <h2>Détail des réservations ({{ $bookings_list->count() }})</h2>
  <table><tr><th>#</th><th>Date</th><th>Client</th><th>Artisan</th><th>Métier</th><th>Statut</th><th class="r">Prix</th></tr>
    @foreach ($bookings_list as $b)
      <tr><td>{{ $b->id }}</td><td>{{ $b->scheduled_at->format('d/m/Y H:i') }}</td><td>{{ $b->client->first_name }} {{ $b->client->last_name }}</td><td>{{ $b->artisan->first_name }} {{ $b->artisan->last_name }}</td><td>{{ $b->category->name ?? '—' }}</td><td>{{ $labels[$b->status] ?? $b->status }}</td><td class="r">{{ $b->final_price ?? $b->estimated_price ? $fcfa($b->final_price ?? $b->estimated_price) : '—' }}</td></tr>
    @endforeach
  </table>
  @endif
</div>
<div class="foot">Desby · Document généré le {{ $generated_at->format('d/m/Y à H:i') }} par {{ $generated_by }} · Confidentiel</div>
</body>
</html>
