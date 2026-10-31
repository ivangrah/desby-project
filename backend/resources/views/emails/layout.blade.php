<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#F3FAF5;font-family:Arial,Helvetica,sans-serif;color:#0B1A33;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#F3FAF5;padding:28px 12px;"><tr><td align="center">
  <table width="520" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #E3F2E7;">
    @php $base = rtrim((string) config('app.frontend_url', env('FRONTEND_URL')), '/'); $hosted = str_starts_with($base, 'https://'); @endphp
    <tr><td style="background:#6B1D2F;padding:20px 28px;">
      <table cellpadding="0" cellspacing="0"><tr>
        <td style="vertical-align:middle;padding-right:12px;">
          @if($hosted)
            <img src="{{ $base }}/email-logo.png" width="44" height="44" alt="Desby" style="display:block;border-radius:10px;border:0;">
          @else
            <div style="width:44px;height:44px;line-height:44px;border-radius:10px;background:#ffffff;color:#6B1D2F;text-align:center;font-size:26px;font-weight:900;">D</div>
          @endif
        </td>
        <td style="vertical-align:middle;color:#ffffff;font-size:26px;font-weight:800;letter-spacing:-.5px;">Desby<span style="color:#F2A33A;">.</span></td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:28px;font-size:15px;line-height:1.6;">@yield('content')</td></tr>
    <tr><td style="padding:16px 28px 24px;font-size:12px;color:#6b7280;border-top:1px solid #E3F2E7;">Desby — artisans vérifiés en Côte d'Ivoire · Abidjan, Côte d'Ivoire</td></tr>
  </table>
</td></tr></table></body></html>
