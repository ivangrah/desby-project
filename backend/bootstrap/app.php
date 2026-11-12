<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'role' => \App\Http\Middleware\CheckRole::class,
            'not.suspended' => \App\Http\Middleware\EnsureNotSuspended::class,
            'verified.email' => \App\Http\Middleware\EnsureEmailVerified::class,
            'kyc.verified' => \App\Http\Middleware\EnsureKycVerified::class,
        ]);

        $middleware->api(prepend: [
            \App\Http\Middleware\ValidateHostAndOrigin::class,
            \App\Http\Middleware\CheckMaintenance::class,
        ]);
        $middleware->append(\App\Http\Middleware\SecurityHeaders::class);

        $middleware->throttleApi('60,1');

        // SPA sans route web nommée « login » : les non-authentifiés reçoivent
        // 401 JSON (et non une redirection vers une route inexistante)
        $middleware->redirectGuestsTo(fn () => null);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Filtre les marqueurs techniques (chemins, classes PHP, traces) d'un message
        // d'erreur : ceux-ci ne doivent jamais atteindre l'utilisateur final.
        $scrub = function (string $message): string {
            $patterns = [
                '/\b[A-Za-z]:\\\\[^\s"\']+/',            // chemin Windows C:\...
                '/\/(?:home|var|usr|etc|opt|srv)\/[^\s"\']+/', // chemin Unix
                '/\b[\w\\\\]+\\\\[\w\\\\]+::\w+/',        // Namespace\Class::method
                '/Argument #\d+/',                        // Argument #3 ($value)
                '/\b\w+Exception\b/',                    // RuntimeException…
                '/\bon line \d+/',                        // on line 400
                '/\bin \/[^\s]+ on line \d+/',            // in /path on line N
                '/SQLSTATE\[[^\]]+\]/',                   // SQLSTATE[42S02]
                '/\[[A-Za-z0-9\\._\-]+\]/',               // [App\Models\X] — FQCN entre crochets
                '/\bapp\\[a-z0-9\\._\-]*/i',              // app\Models\X (slash Espaces dans sourced)
                '/\bUser\\[A-Za-z_]/',                     // FQCN sans namespace
                '/\bSymfony\\[A-Za-z_]/',
                '/\bIlluminate\\[A-Za-z_]/',
            ];
            foreach ($patterns as $pattern) {
                $message = preg_replace($pattern, '…', $message) ?? $message;
            }
            return $message;
        };

        // En production, ou dès que le débogage est désactivé : une réponse JSON
        // parle français et n'expose aucun détail technique à l'utilisateur.
        $exceptions->respond(function ($response, \Throwable $e, Request $request) use ($scrub) {
            $wantsJson = $request->is('api/*') || $request->expectsJson();
            $hideDetails = app()->isProduction() || !config('app.debug');
            $status = $response->getStatusCode();
            $contentType = (string) $response->headers->get('Content-Type');
            $isJson = str_contains($contentType, 'json');

            // Messages français normalisés par code HTTP — plus aucun détail technique côté plateforme
            if ($wantsJson && $hideDetails && $isJson && $status >= 400) {
                $friendly = match (true) {
                    $status === 400 => 'Requête invalide.',
                    $status === 401 => 'Non authentifié. Reconnectez-vous.',
                    $status === 403 => 'Cette action est interdite.',
                    $status === 404 => 'Élément introuvable ou plus disponible.',
                    $status === 405 => 'Cette action n’est pas autorisée.',
                    $status === 409 => 'Conflit avec l’état actuel. Rechargez la page.',
                    $status === 419 => 'Votre session a expiré. Rechargez la page.',
                    $status === 429 => 'Trop de requêtes. Patientez un instant.',
                    $status === 422 => 'Les informations envoyées sont invalides. Vérifiez les champs.',
                    $status >= 500 => 'Une erreur interne est survenue. Réessayez dans un instant ou contactez le support.',
                    default => null,
                };
                if ($friendly !== null) {
                    // Les erreurs de validation peuvent conserver le détail des champs, mais jamais de trace technique
                    if ($status === 422) {
                        $data = json_decode((string) $response->getContent(), true);
                        if (is_array($data) && isset($data['errors']) && is_array($data['errors'])) {
                            $errors = [];
                            foreach ($data['errors'] as $field => $messages) {
                                $cleaned = array_map(fn ($m) => $scrub((string) $m), (array) $messages);
                                $errors[$field] = $cleaned;
                            }
                            $response->setContent(json_encode(['message' => $friendly, 'errors' => $errors], JSON_UNESCAPED_UNICODE));
                            return $response;
                        }
                    }
                    $response->setContent(json_encode(['message' => $friendly], JSON_UNESCAPED_UNICODE));
                    return $response;
                }
            }


            // Filet de sécurité : même en debug local, aucun message 4xx/5xx ne
            // contient de marqueur technique (chemin, classe, trace SQL…)
            // (JsonResponse n'a pas de isJson() — on teste l'en-tête Content-Type)
            if ($wantsJson && $hideDetails
                && str_contains((string) $response->headers->get('Content-Type'), 'json')) {
                $data = json_decode((string) $response->getContent(), true);
                if (is_array($data) && isset($data['message']) && is_string($data['message'])) {
                    $scrubbed = $scrub($data['message']);
                    if ($scrubbed !== $data['message']) {
                        $data['message'] = $scrubbed;
                        $response->setContent(json_encode($data, JSON_UNESCAPED_UNICODE));
                    }
                }
            }

            return $response;
        });
    })->create();
