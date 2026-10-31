<?php

namespace App\Support;

use InvalidArgumentException;

/**
 * Garde anti-SSRF inspirée de Fabric (internal/util/httpclient.go).
 *
 * Refuse les URL qui ne sont pas http(s), qui contiennent des identifiants,
 * ou dont l'hôte pointe vers une adresse non publique (loopback, privée,
 * link-local, multicast, réservée, métadonnées cloud, etc.).
 */
class SafeUrl
{
    /** Plages IPv4 non publiques que filter_var ne couvre pas toujours. */
    private const BLOCKED_V4 = [
        '0.0.0.0/8',
        '10.0.0.0/8',
        '100.64.0.0/10',
        '127.0.0.0/8',
        '169.254.0.0/16',
        '172.16.0.0/12',
        '192.0.0.0/24',
        '192.0.2.0/24',
        '192.168.0.0/16',
        '198.18.0.0/15',
        '198.51.100.0/24',
        '203.0.113.0/24',
        '224.0.0.0/4',
        '240.0.0.0/4',
    ];

    /** Plages IPv6 non publiques (après déballage des IPv4 mappées). */
    private const BLOCKED_V6 = [
        '::/128',
        '::1/128',
        '64:ff9b::/96',
        '100::/64',
        '2001::/32',
        '2001:db8::/32',
        '2002::/16',
        'fc00::/7',
        'fe80::/10',
        'fec0::/10',
        'ff00::/8',
    ];

    /**
     * Valide une URL avant tout appel sortant.
     *
     * @param  string[]  $allowedHosts  Si fourni, seuls ces hôtes (ou leurs sous-domaines) sont acceptés.
     * @param  bool  $resolveDns  Résout le nom et vérifie toutes les IP (sinon, refuse).
     *
     * @throws InvalidArgumentException
     */
    public static function validate(string $url, array $allowedHosts = [], bool $resolveDns = true): void
    {
        if ($url === '' || strlen($url) > 2048) {
            throw new InvalidArgumentException('URL invalide.');
        }

        if (preg_match('/[\x00-\x1F\x7F]/', $url)) {
            throw new InvalidArgumentException('URL invalide : caractères de contrôle.');
        }

        $parts = @parse_url($url);
        if (! is_array($parts)) {
            throw new InvalidArgumentException('URL invalide.');
        }

        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        if (! in_array($scheme, ['http', 'https'], true)) {
            throw new InvalidArgumentException('Seuls les schémas http et https sont autorisés.');
        }

        if (isset($parts['user']) || isset($parts['pass'])) {
            throw new InvalidArgumentException('URL invalide : identifiants interdits.');
        }

        $host = self::normalizeHost((string) ($parts['host'] ?? ''));
        if ($host === '') {
            throw new InvalidArgumentException('URL invalide : hôte manquant.');
        }

        // Liste blanche explicite : l'hôte doit y figurer (protection des fournisseurs fixes).
        if ($allowedHosts !== []) {
            if (! self::hostInList($host, $allowedHosts)) {
                throw new InvalidArgumentException('Hôte non autorisé : '.$host);
            }

            return;
        }

        if (self::isBlockedHostname($host)) {
            throw new InvalidArgumentException('Hôte non public interdit : '.$host);
        }

        if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
            if (! self::isPublicIp($host)) {
                throw new InvalidArgumentException('Adresse IP non publique interdite : '.$host);
            }

            return;
        }

        if (! $resolveDns) {
            throw new InvalidArgumentException('Résolution DNS désactivée pour un hôte non vérifié.');
        }

        $ips = self::resolve($host);
        if ($ips === []) {
            throw new InvalidArgumentException('Hôte introuvable : '.$host);
        }

        foreach ($ips as $ip) {
            if (! self::isPublicIp($ip)) {
                throw new InvalidArgumentException('Hôte résolu vers une adresse non publique : '.$host);
            }
        }
    }

    /** Indique si une IP est publique (donc autorisée). */
    public static function isPublicIp(string $ip): bool
    {
        $binary = @inet_pton($ip);
        if ($binary === false) {
            return false;
        }

        // Une IPv4 mappée en IPv6 doit être jugée comme une IPv4.
        $binary = self::unmapIpv4($binary);
        $ip = (string) @inet_ntop($binary);

        if (strlen($binary) === 4) {
            foreach (self::BLOCKED_V4 as $cidr) {
                if (self::inCidr($binary, $cidr)) {
                    return false;
                }
            }

            return true;
        }

        if (strlen($binary) === 16) {
            foreach (self::BLOCKED_V6 as $cidr) {
                if (self::inCidr($binary, $cidr)) {
                    return false;
                }
            }

            return true;
        }

        return false;
    }

    /** @param string[] $allowedHosts */
    public static function hostInList(string $host, array $allowedHosts): bool
    {
        $host = self::normalizeHost($host);

        foreach ($allowedHosts as $allowed) {
            $allowed = self::normalizeHost((string) $allowed);
            if ($allowed === '') {
                continue;
            }

            if ($host === $allowed || str_ends_with($host, '.'.$allowed)) {
                return true;
            }
        }

        return false;
    }

    private static function normalizeHost(string $host): string
    {
        $host = strtolower(trim($host));
        $host = rtrim($host, '.');

        // parse_url conserve les crochets autour d'une IPv6.
        return trim($host, '[]');
    }

    private static function isBlockedHostname(string $host): bool
    {
        if ($host === 'localhost' || str_ends_with($host, '.localhost')) {
            return true;
        }

        foreach (['.local', '.internal', '.home.arpa', '.lan', '.localdomain'] as $suffix) {
            if (str_ends_with($host, $suffix)) {
                return true;
            }
        }

        // Formes numériques et hexadécimales d'une IPv4 (ex. 2130706433, 0x7f000001).
        if (preg_match('/^[0-9]+$/', $host) || preg_match('/^0x[0-9a-f]+$/i', $host) || str_contains($host, '0x')) {
            return true;
        }

        return false;
    }

    /** @return string[] */
    private static function resolve(string $host): array
    {
        $ips = [];

        if (function_exists('dns_get_record')) {
            $records = @dns_get_record($host, DNS_A | DNS_AAAA);
            foreach ((array) $records as $record) {
                if (! empty($record['ip'])) {
                    $ips[] = $record['ip'];
                }
                if (! empty($record['ipv6'])) {
                    $ips[] = $record['ipv6'];
                }
            }
        }

        if ($ips === []) {
            $v4 = @gethostbynamel($host);
            if (is_array($v4)) {
                $ips = $v4;
            }
        }

        return array_values(array_unique($ips));
    }

    private static function unmapIpv4(string $binary): string
    {
        if (strlen($binary) === 16 && substr($binary, 0, 12) === str_repeat("\0", 10)."\xff\xff") {
            return substr($binary, 12);
        }

        return $binary;
    }

    private static function inCidr(string $ipBinary, string $cidr): bool
    {
        [$subnet, $bits] = array_pad(explode('/', $cidr, 2), 2, null);
        $subnetBinary = @inet_pton((string) $subnet);

        if ($subnetBinary === false || strlen($subnetBinary) !== strlen($ipBinary)) {
            return false;
        }

        $bits = (int) $bits;
        $bytes = intdiv($bits, 8);

        if ($bytes > 0 && substr($ipBinary, 0, $bytes) !== substr($subnetBinary, 0, $bytes)) {
            return false;
        }

        $remainder = $bits % 8;
        if ($remainder === 0) {
            return true;
        }

        $mask = (0xFF << (8 - $remainder)) & 0xFF;

        return (ord($ipBinary[$bytes]) & $mask) === (ord($subnetBinary[$bytes]) & $mask);
    }
}
