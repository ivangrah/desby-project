<?php

namespace App\Rules;

use App\Services\EmailChecker;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class DeliverableEmail implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $r = EmailChecker::check((string) $value);
        if (!$r['ok']) {
            $fail($r['reason'] . ($r['suggestion'] ? " Vouliez-vous écrire {$r['suggestion']} ?" : ''));
        }
    }
}
