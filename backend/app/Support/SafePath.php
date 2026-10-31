<?php

namespace App\Support;

use InvalidArgumentException;

/**
 * Garde anti path-traversal inspirée de Fabric (internal/domain/file_manager.go).
 *
 * Normalise un chemin relatif, refuse « .. », les fichiers cachés dangereux
 * (.git), les caractères de contrôle, puis vérifie qu'un chemin réel reste
 * bien à l'intérieur du dossier attendu (protection contre les liens symboliques).
 */
class SafePath
{
    /**
     * Normalise un chemin relatif et refuse toute tentative de remontée.
     *
     * @throws InvalidArgumentException
     */
    public static function relative(string $path): string
    {
        if (str_contains($path, "\0") || preg_match('/[\x00-\x1F\x7F]/', $path)) {
            throw new InvalidArgumentException('Chemin invalide : caractères de contrôle.');
        }

        $path = str_replace('\\', '/', $path);
        $path = ltrim($path, '/');
        $segments = explode('/', $path);
        $safe = [];

        foreach ($segments as $segment) {
            if ($segment === '' || $segment === '.') {
                continue;
            }

            if ($segment === '..') {
                throw new InvalidArgumentException('Chemin invalide : remontée de dossier interdite.');
            }

            if (strcasecmp($segment, '.git') === 0) {
                throw new InvalidArgumentException('Chemin invalide : dossier .git interdit.');
            }

            $safe[] = $segment;
        }

        return implode('/', $safe);
    }

    /**
     * Extrait un chemin relatif du disque public depuis une URL « /storage/... ».
     * Retourne null si l'URL ne désigne pas un fichier du disque public.
     */
    public static function storagePathFromUrl(string $url, string $prefix = 'storage/'): ?string
    {
        $path = parse_url($url, PHP_URL_PATH);
        if (! is_string($path)) {
            return null;
        }

        $path = ltrim(str_replace('\\', '/', $path), '/');
        if (! str_starts_with($path, $prefix)) {
            return null;
        }

        return self::relative(substr($path, strlen($prefix)));
    }

    /**
     * Vérifie qu'un chemin relatif reste bien sous $root, en suivant les liens
     * symboliques. Retourne le chemin réel absolu.
     *
     * @throws InvalidArgumentException
     */
    public static function assertWithin(string $root, string $relative): string
    {
        $relative = self::relative($relative);
        $rootReal = realpath($root);

        if ($rootReal === false) {
            throw new InvalidArgumentException('Dossier racine introuvable.');
        }

        $target = $rootReal.DIRECTORY_SEPARATOR.$relative;
        $targetReal = realpath($target);

        if ($targetReal === false || ! str_starts_with($targetReal, $rootReal.DIRECTORY_SEPARATOR)) {
            throw new InvalidArgumentException('Chemin hors du dossier autorisé.');
        }

        return $targetReal;
    }

    /**
     * Nettoie un nom de fichier destiné à un en-tête Content-Disposition :
     * supprime les caractères de contrôle, les séparateurs de chemin et les
     * guillemets, puis limite la longueur.
     */
    public static function filename(string $name, string $fallback = 'fichier'): string
    {
        $name = basename(str_replace('\\', '/', $name));
        $name = preg_replace('/[\x00-\x1F\x7F"\\\\\/:*?<>|]+/', '', $name) ?? '';
        $name = trim($name, " .\t\n\r");

        if ($name === '') {
            $name = $fallback;
        }

        if (strlen($name) > 150) {
            $extension = pathinfo($name, PATHINFO_EXTENSION);
            $suffix = $extension !== '' ? '.'.$extension : '';
            $name = substr($name, 0, 150 - strlen($suffix)).$suffix;
        }

        return $name;
    }

    /**
     * Supprime les séquences d'échappement ANSI et les caractères de contrôle
     * d'un texte avant de l'écrire dans un journal (équivalent de
     * SanitizeTerminalOutput chez Fabric).
     */
    public static function sanitizeLogText(string $text, int $maxLength = 2000): string
    {
        $text = preg_replace('/\x1B\[[0-9;?]*[ -\/]*[@-~]/', '', $text) ?? '';
        $text = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $text) ?? '';

        return strlen($text) > $maxLength ? substr($text, 0, $maxLength).'…' : $text;
    }
}
