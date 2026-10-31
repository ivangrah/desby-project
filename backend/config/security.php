<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Hôtes autorisés (anti DNS rebinding)
    |--------------------------------------------------------------------------
    |
    | Liste séparée par des virgules des domaines qui peuvent apparaître dans
    | l'en-tête Host. Le domaine de APP_URL est ajouté automatiquement, ainsi
    | que localhost et 127.0.0.1. En production, renseignez le domaine réel de
    | l'API et du site, par exemple : api.desby.ci,desby.ci
    |
    */
    'allowed_hosts' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('APP_ALLOWED_HOSTS', ''))
    ))),

    /*
    |--------------------------------------------------------------------------
    | Permissions des secrets
    |--------------------------------------------------------------------------
    |
    | En production, le fichier .env est ramené automatiquement en 0600 (lisible
    | uniquement par le propriétaire), comme le fait Fabric pour ses clés d'API.
    |
    */
    'auto_harden_permissions' => (bool) env('SECURITY_AUTO_HARDEN_PERMISSIONS', true),

];
