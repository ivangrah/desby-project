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
        ]);

        $middleware->api(prepend: [
            \App\Http\Middleware\ValidateHostAndOrigin::class,
            \App\Http\Middleware\CheckMaintenance::class,
        ]);
        $middleware->append(\App\Http\Middleware\SecurityHeaders::class);

        $middleware->throttleApi('60,1');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // En production, une erreur serveur ne montre jamais de détail technique (SQL, chemin, trace) : message générique, détail dans les logs
        $exceptions->respond(function ($response, \Throwable $e, Request $request) {
            if (app()->isProduction() && $response->getStatusCode() >= 500 && ($request->is('api/*') || $request->expectsJson())) {
                return response()->json(['message' => 'Une erreur est survenue. Réessayez dans un instant.'], $response->getStatusCode());
            }
            return $response;
        });
    })->create();
