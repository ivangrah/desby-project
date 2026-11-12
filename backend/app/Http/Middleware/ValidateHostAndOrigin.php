<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Garde Host/Origin inspirée de LoopbackSecurityMiddleware chez Fabric.
 *
 * - L'en-tête Host doit appartenir à la liste des domaines connus : empêche
 *   le DNS rebinding (une page malveillante qui résout son nom vers 127.0.0.1).
 * - Une requête qui modifie des données et porte un Origin étranger est
 *   refusée, même sans préflight CORS.
 */
class ValidateHostAndOrigin
{
    private const STATE_CHANGING = ['POST', 'PUT', 'PATCH', 'DELETE'];

    public function handle(Request $request, Closure $next): Response
    {
        $host = strtolower($request->getHost());

        if (! $this->hostAllowed($host)) {
            return response()->json(['message' => 'Hôte non autorisé.'], 400);
        }

        if (in_array($request->method(), self::STATE_CHANGING, true)) {
            $origin = $request->headers->get('Origin');

            if (is_string($origin) && $origin !== '') {
                if (! $this->originAllowed($origin)) {
                    return response()->json(['message' => 'Origine non autorisée.'], 403);
                }
            } elseif ((bool) config('security.require_origin', false)) {
                // Renforcement optionnel : exiger une origine navigateur connue sur les requêtes mutantes
                // (peut être activé en production pour les clients web ; les clients API sans Origin doivent alors être exemptés)
                $referer = $request->headers->get('Referer');
                $refererOrigin = is_string($referer) && $referer !== '' ? (parse_url($referer, PHP_URL_SCHEME).'://'.parse_url($referer, PHP_URL_HOST)) : null;
                if (!$refererOrigin || ! $this->originAllowed($refererOrigin)) {
                    return response()->json(['message' => 'Origine requise.'], 403);
                }
            }
        }

        return $next($request);
    }

    private function hostAllowed(string $host): bool
    {
        if ($host === '') {
            return false;
        }

        if (in_array($host, ['localhost', '127.0.0.1', '::1'], true) || str_ends_with($host, '.localhost')) {
            return true;
        }

        foreach ($this->allowedHosts() as $allowed) {
            if ($host === $allowed || str_ends_with($host, '.'.$allowed)) {
                return true;
            }
        }

        return false;
    }

    /** @return string[] */
    private function allowedHosts(): array
    {
        $configured = config('security.allowed_hosts', []);
        if (is_string($configured)) {
            $configured = explode(',', $configured);
        }

        $hosts = array_filter(array_map(
            fn ($host) => strtolower(trim((string) $host)),
            (array) $configured
        ));

        $appHost = parse_url((string) config('app.url'), PHP_URL_HOST);
        if (is_string($appHost) && $appHost !== '') {
            $hosts[] = strtolower($appHost);
        }

        return array_values(array_unique($hosts));
    }

    private function originAllowed(string $origin): bool
    {
        $scheme = strtolower((string) parse_url($origin, PHP_URL_SCHEME));
        if (! in_array($scheme, ['http', 'https'], true)) {
            return false;
        }

        $normalized = rtrim(strtolower($origin), '/');

        foreach ((array) config('cors.allowed_origins', []) as $allowed) {
            if (rtrim(strtolower((string) $allowed), '/') === $normalized) {
                return true;
            }
        }

        $originHost = parse_url($origin, PHP_URL_HOST);
        if (! is_string($originHost) || $originHost === '') {
            return false;
        }

        return $this->hostAllowed(strtolower($originHost));
    }
}
