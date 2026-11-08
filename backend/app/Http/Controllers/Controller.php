<?php

namespace App\Http\Controllers;

abstract class Controller
{
    /**
     * Technicien « validé » = profil approuvé par l'admin OU identité KYC vérifiée.
     * L'une ou l'autre suffit : la KYC est la source de vérité de l'identité.
     */
    protected function artisanValidated(?\App\Models\User $user): bool
    {
        if (!$user) {
            return false;
        }
        return (bool) optional($user->artisanProfile)->is_approved || $user->kyc_status === 'approved';
    }
}
