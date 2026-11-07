<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// En-têtes de sécurité : empêche le « sniffing » de type, l'inclusion dans un cadre (clickjacking) et le script injecté dans les réponses
class SecurityHeaders
{
    // Marqueurs techniques qui ne doivent jamais atteindre l'utilisateur final :
    // chemins de fichiers, classes PHP, traces SQL, arguments internes…
    private const TECHNICAL_PATTERNS = [
        '/\b[A-Za-z]:\\\\[^\s"\']+/',                       // chemin Windows C:\...
        '/\/(?:home|var|usr|etc|opt|srv)\/[^\s"\']+/',       // chemin Unix
        '/\b[\w\\\\]+\\\\[\w\\\\]+::\w+/',                   // Namespace\Class::method
        '/Argument #\d+/',                                   // Argument #3 ($value)
        '/\b\w+Exception\b/',                               // RuntimeException…
        '/\bon line \d+/',                                   // on line 400
        '/\bin \/[^\s]+ on line \d+/',                       // in /path on line N
        '/SQLSTATE\[[^\]]+\]/',                              // SQLSTATE[42S02]
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(self), geolocation=(self)');
        $response->headers->set('Cross-Origin-Resource-Policy', 'cross-origin'); // les images (/storage) sont affichées par le site
        if ($request->is('api/*')) {
            $response->headers->set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
            $response->headers->set('Cache-Control', 'no-store');
            $this->scrubTechnicalDetails($response);
        }
        if ($request->isSecure()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        return $response;
    }

    // Retire les marqueurs techniques d'un message d'erreur JSON (défense en
    // profondeur : s'applique à toute réponse API, exception ou non)
    private function scrubTechnicalDetails(Response $response): void
    {
        if (config('app.debug')) {
            return; // en debug local, les détails aident au développement
        }
        if (!str_contains((string) $response->headers->get('Content-Type'), 'json')
            || $response instanceof \Symfony\Component\HttpFoundation\BinaryFileResponse
            || $response instanceof \Symfony\Component\HttpFoundation\StreamedResponse) {
            return;
        }

        $data = json_decode($response->getContent(), true);
        if (!is_array($data) || !isset($data['message']) || !is_string($data['message'])) {
            return;
        }

        $message = $data['message'];
        foreach (self::TECHNICAL_PATTERNS as $pattern) {
            $message = preg_replace($pattern, '…', $message) ?? $message;
        }

        if ($message !== $data['message']) {
            $data['message'] = $message;
            $response->setContent(json_encode($data, JSON_UNESCAPED_UNICODE));
        }
    }
}
