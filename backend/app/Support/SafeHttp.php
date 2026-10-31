<?php

namespace App\Support;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

/**
 * Client HTTP sortant durci, inspiré de NewPublicHTTPClient chez Fabric :
 * URL validée avant l'envoi, redirections limitées à 5, protocoles http(s)
 * uniquement et chaque redirection est revalidée (anti-SSRF).
 */
class SafeHttp
{
    /**
     * Valide l'URL de départ et renvoie un client prêt à envoyer la requête.
     *
     * @param  string[]  $allowedHosts  Hôtes explicitement autorisés (fournisseurs fixes).
     */
    public static function request(string $url, array $allowedHosts = [], bool $resolveDns = true): PendingRequest
    {
        SafeUrl::validate($url, $allowedHosts, $resolveDns);

        return Http::withOptions([
            'timeout' => 15,
            'connect_timeout' => 5,
            'allow_redirects' => [
                'max' => 5,
                'strict' => true,
                'referer' => false,
                'protocols' => ['http', 'https'],
                'on_redirect' => function ($request, $response, $uri) use ($allowedHosts, $resolveDns): void {
                    SafeUrl::validate((string) $uri, $allowedHosts, $resolveDns);
                },
            ],
        ]);
    }
}
