@extends('emails.layout')
@section('content')
<p style="margin:0 0 12px;">Bonjour {{ $user->first_name }},</p>
<p style="margin:0 0 8px;">Votre technicien Desby est sur le point de démarrer l'intervention <strong>#{{ $bookingId }}</strong>. Pour confirmer sa présence, communiquez-lui ce code :</p>
<p style="margin:0 0 18px;text-align:center;"><span style="display:inline-block;background:#E3F2E7;border-radius:12px;padding:14px 26px;font-size:34px;font-weight:800;letter-spacing:8px;color:#6B1D2F;font-family:'Courier New',Courier,monospace;user-select:all;-webkit-user-select:all;">{{ $code }}</span></p>
<p style="margin:-8px 0 18px;text-align:center;font-size:12px;color:#6b7280;">Code valable {{ $minutes }} minutes — partagez-le uniquement avec le technicien présent.</p>
<p style="margin:0 0 8px;">Sans ce code, le technicien ne peut pas déclarer le démarrage de l'intervention dans l'application.</p>
<p style="margin:0;color:#6b7280;font-size:13px;">Si vous n'avez pas demandé ce code, votre technicien l'a généré pour démarrer l'intervention : partagez-le uniquement si ce dernier est bien sur place.</p>
@endsection
