@extends('emails.layout')
@section('content')
<p style="margin:0 0 12px;">Bonjour {{ $user->first_name }},</p>
<p style="margin:0 0 18px;">Voici votre code pour confirmer votre adresse email :</p>
<p style="margin:0 0 18px;text-align:center;"><span style="display:inline-block;background:#E3F2E7;border-radius:12px;padding:14px 26px;font-size:34px;font-weight:800;letter-spacing:8px;color:#6B1D2F;font-family:'Courier New',Courier,monospace;user-select:all;-webkit-user-select:all;">{{ $code }}</span></p>
<p style="margin:-8px 0 18px;text-align:center;font-size:12px;color:#6b7280;">Appuyez longuement ou double-cliquez sur le code pour le copier.</p>
<p style="margin:0 0 8px;">Ce code est valable <strong>{{ $minutes }} minutes</strong>. Ne le communiquez à personne : l'équipe Desby ne vous le demandera jamais.</p>
<p style="margin:0;color:#6b7280;font-size:13px;">Si vous n'êtes pas à l'origine de cette inscription, ignorez simplement cet email.</p>
@endsection
