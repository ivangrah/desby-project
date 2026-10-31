<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;

// Contrôle qu'une adresse email est plausible et réellement joignable (syntaxe, domaine jetable, DNS, faute de frappe)
class EmailChecker
{
    private const TYPOS = [
        'gmial.com' => 'gmail.com', 'gmai.com' => 'gmail.com', 'gamil.com' => 'gmail.com', 'gmail.co' => 'gmail.com', 'gmail.fr' => 'gmail.com',
        'gnail.com' => 'gmail.com', 'gmaill.com' => 'gmail.com', 'gmail.con' => 'gmail.com', 'hotmial.com' => 'hotmail.com', 'hotmail.co' => 'hotmail.com',
        'hotmai.com' => 'hotmail.com', 'yahooo.com' => 'yahoo.com', 'yaho.com' => 'yahoo.com', 'yahoo.co' => 'yahoo.com', 'outlok.com' => 'outlook.com',
        'outllok.com' => 'outlook.com', 'iclod.com' => 'icloud.com', 'icloud.co' => 'icloud.com',
    ];

    /** @return array{ok:bool, reason:?string, suggestion:?string} */
    public static function check(string $email): array
    {
        $email = strtolower(trim($email));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254 || !preg_match('/^[^@\s]+@[a-z0-9.-]+\.[a-z]{2,}$/i', $email)) {
            return ['ok' => false, 'reason' => "Cette adresse email n'est pas valide.", 'suggestion' => null];
        }
        [$local, $domain] = explode('@', $email, 2);

        if (isset(self::TYPOS[$domain])) {
            return ['ok' => false, 'reason' => "Le domaine « $domain » semble comporter une faute de frappe.", 'suggestion' => $local . '@' . self::TYPOS[$domain]];
        }
        if (self::isDisposable($domain)) {
            return ['ok' => false, 'reason' => "Les adresses jetables ne sont pas acceptées. Utilisez votre vraie adresse email.", 'suggestion' => null];
        }
        if (!self::domainReceivesMail($domain)) {
            return ['ok' => false, 'reason' => "Le domaine « $domain » ne peut pas recevoir d'emails. Vérifiez l'orthographe.", 'suggestion' => null];
        }

        return ['ok' => true, 'reason' => null, 'suggestion' => null];
    }

    public static function isDisposable(string $domain): bool
    {
        $list = Cache::remember('disposable_domains', 3600, function () {
            $f = storage_path('app/disposable_domains.txt');
            return is_file($f) ? array_flip(array_filter(array_map('trim', file($f)))) : [];
        });
        // le domaine et ses parents (a.b.mailinator.com → mailinator.com)
        $parts = explode('.', $domain);
        for ($i = 0; $i < count($parts) - 1; $i++) {
            if (isset($list[implode('.', array_slice($parts, $i))])) return true;
        }
        return false;
    }

    // Le domaine doit publier un enregistrement MX (ou à défaut A). Si le DNS est injoignable, on ne bloque pas.
    public static function domainReceivesMail(string $domain): bool
    {
        return Cache::remember('mx:' . $domain, 21600, function () use ($domain) {
            if (!function_exists('checkdnsrr')) return true;
            if (@checkdnsrr($domain . '.', 'MX') || @checkdnsrr($domain . '.', 'A') || @checkdnsrr($domain . '.', 'AAAA')) return true;
            // DNS indisponible ? Une résolution d'un domaine connu qui échoue = pas de réseau, on laisse passer.
            return !@checkdnsrr('gmail.com.', 'MX');
        });
    }
}
