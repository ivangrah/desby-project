@extends('emails.layout')
@section('content')
<p style="margin:0 0 12px;">Bonjour {{ $user->first_name }},</p>
@if($enabled)
<p style="margin:0 0 14px;font-size:18px;font-weight:800;color:#6B1D2F;">Desby est momentanément en maintenance</p>
<p style="margin:0 0 14px;">{{ $note ?: "Nous effectuons une intervention technique pour améliorer la plateforme." }}</p>
@if($eta)<p style="margin:0 0 14px;background:#E3F2E7;border-radius:10px;padding:12px 16px;"><strong>Retour estimé :</strong> {{ $eta }}</p>@endif
<p style="margin:0;color:#6b7280;">Vos données et vos réservations sont en sécurité. Vous serez prévenu(e) dès le retour du service. Merci de votre patience.</p>
@else
<p style="margin:0 0 14px;font-size:18px;font-weight:800;color:#1F7A4D;">Desby est de retour 🎉</p>
<p style="margin:0 0 18px;">La maintenance est terminée : vous pouvez de nouveau vous connecter, consulter vos réservations et vos messages.</p>
<p style="margin:0;"><a href="{{ config('app.frontend_url', env('FRONTEND_URL')) }}/login" style="display:inline-block;background:#0B1A33;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 26px;border-radius:999px;">Retourner sur Desby</a></p>
@endif
@endsection
