<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

/**
 * Contrôle de durcissement inspiré des bonnes pratiques de Fabric :
 * permissions des secrets, mode debug, secret de webhook, CORS et hôtes.
 */
class SecurityCheck extends Command
{
    protected $signature = 'security:check {--fix : Corrige automatiquement les permissions du fichier .env}';

    protected $description = 'Vérifie la configuration de sécurité de l\'application (secrets, debug, CORS, hôtes)';

    private int $issues = 0;

    public function handle(): int
    {
        $this->checkEnvPermissions();
        $this->checkDebug();
        $this->checkAppKey();
        $this->checkWebhookSecret();
        $this->checkCors();
        $this->checkAllowedHosts();

        if ($this->issues > 0) {
            $this->newLine();
            $this->error($this->issues.' point(s) de sécurité à corriger.');

            return self::FAILURE;
        }

        $this->newLine();
        $this->info('Aucun problème de sécurité détecté.');

        return self::SUCCESS;
    }

    private function checkEnvPermissions(): void
    {
        $env = base_path('.env');

        if (! is_file($env)) {
            $this->warn('• Fichier .env absent (configuration par variables d\'environnement).');

            return;
        }

        $perms = @fileperms($env);
        if ($perms === false) {
            $this->warn('• Impossible de lire les permissions de .env.');

            return;
        }

        $perms &= 0777;
        if (($perms & 0077) === 0) {
            $this->ok('.env est lisible uniquement par son propriétaire (0'.decoct($perms).').');

            return;
        }

        if ($this->option('fix') && @chmod($env, 0600)) {
            $this->ok('.env ramené en 0600.');

            return;
        }

        $this->issue('.env est accessible au groupe ou aux autres (0'.decoct($perms).'). Lancez avec --fix.');
    }

    private function checkDebug(): void
    {
        if (app()->isProduction() && config('app.debug')) {
            $this->issue('APP_DEBUG est actif en production : les traces techniques seraient publiques.');

            return;
        }

        $this->ok('Mode debug cohérent avec l\'environnement.');
    }

    private function checkAppKey(): void
    {
        if (empty(config('app.key'))) {
            $this->issue('APP_KEY est vide : chiffrement et sessions non sécurisés.');

            return;
        }

        $this->ok('APP_KEY est défini.');
    }

    private function checkWebhookSecret(): void
    {
        $secret = (string) config('services.geniuspay.webhook_secret', '');

        if (app()->isProduction() && $secret === '') {
            $this->issue('GENIUS_PAY_WEBHOOK_SECRET est vide : un faux paiement pourrait activer un abonnement.');

            return;
        }

        $this->ok('Secret de webhook Genius Pay configuré (ou environnement non production).');
    }

    private function checkCors(): void
    {
        $origins = (array) config('cors.allowed_origins', []);

        if ($origins === [] || in_array('*', $origins, true)) {
            $this->issue('CORS autorise toutes les origines : renseignez CORS_ALLOWED_ORIGINS.');

            return;
        }

        $this->ok('CORS limité à '.count($origins).' origine(s).');
    }

    private function checkAllowedHosts(): void
    {
        if (! app()->isProduction()) {
            $this->ok('Liste des hôtes autorisés : contrôle actif, environnement non production.');

            return;
        }

        $hosts = (array) config('security.allowed_hosts', []);
        if ($hosts === []) {
            $this->warn('• APP_ALLOWED_HOSTS est vide : seul le domaine de APP_URL est accepté (ajoutez le domaine de l\'API).');

            return;
        }

        $this->ok('Hôtes autorisés : '.implode(', ', $hosts).'.');
    }

    private function ok(string $message): void
    {
        $this->line('<fg=green>✓</> '.$message);
    }

    private function issue(string $message): void
    {
        $this->issues++;
        $this->line('<fg=red>✗</> '.$message);
    }
}
