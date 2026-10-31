@extends('emails.layout')
@section('content')
@php $base = rtrim((string) config('app.frontend_url', env('FRONTEND_URL')), '/'); $isArtisan = $user->role === 'artisan'; @endphp
<p style="margin:0 0 6px;font-size:22px;font-weight:800;color:#6B1D2F;">Bienvenue sur Desby, {{ $user->first_name }} 🎉</p>
<p style="margin:0 0 18px;">Félicitations, votre adresse email est confirmée et votre compte {{ $isArtisan ? 'artisan' : 'client' }} est prêt.</p>

<table width="100%" cellpadding="0" cellspacing="0" style="background:#E3F2E7;border-radius:12px;margin:0 0 20px;"><tr><td style="padding:16px 18px;font-size:14px;">
  <div style="font-size:11px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;color:#6b7280;margin-bottom:8px;">Vos accès de connexion</div>
  <div style="margin-bottom:4px;"><span style="color:#6b7280;">Identifiant :</span> <strong style="user-select:all;-webkit-user-select:all;">{{ $user->email }}</strong></div>
  <div style="margin-bottom:4px;"><span style="color:#6b7280;">Mot de passe :</span> celui que vous avez choisi à l'inscription</div>
  <div><span style="color:#6b7280;">Type de compte :</span> {{ $isArtisan ? 'Artisan' : 'Client' }}</div>
</td></tr></table>

<p style="margin:0 0 10px;font-weight:700;">Pour bien démarrer :</p>
@if($isArtisan)
<ol style="margin:0 0 20px;padding-left:20px;">
  <li style="margin-bottom:6px;">Complétez votre profil : présentation, métiers, zones d'intervention et photos de vos réalisations.</li>
  <li style="margin-bottom:6px;">Notre équipe vérifie votre profil : vous serez averti(e) dès son approbation.</li>
  <li>Recevez des demandes de réservation et développez votre clientèle.</li>
</ol>
@else
<ol style="margin:0 0 20px;padding-left:20px;">
  <li style="margin-bottom:6px;">Recherchez un artisan par métier, ville et note.</li>
  <li style="margin-bottom:6px;">Comparez les profils vérifiés, discutez et négociez le prix en messagerie.</li>
  <li>Réservez, puis laissez un avis après l'intervention.</li>
</ol>
@endif

<p style="margin:0 0 20px;text-align:center;"><a href="{{ $base }}/login" style="display:inline-block;background:#0B1A33;color:#ffffff;text-decoration:none;font-weight:700;padding:13px 30px;border-radius:999px;">Accéder à mon espace</a></p>
<p style="margin:0;color:#6b7280;font-size:13px;">Besoin d'aide ? Consultez le <a href="{{ $base }}/guide" style="color:#6B1D2F;">guide d'utilisation</a>. Pour votre sécurité, nous ne vous demanderons jamais votre mot de passe par email.</p>
@endsection
