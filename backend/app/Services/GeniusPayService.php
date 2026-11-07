<?php

namespace App\Services;

use App\Support\SafeHttp;
use App\Support\SafePath;
use Illuminate\Support\Facades\Log;

class GeniusPayService
{
    protected string $apiKey;
    protected string $apiSecret;
    protected string $baseUrl;

    public function __construct()
    {
        $this->apiKey = config('services.geniuspay.key', env('GENIUS_PAY_API_KEY', ''));
        $this->apiSecret = config('services.geniuspay.secret', env('GENIUS_PAY_API_SECRET', ''));
        $this->baseUrl = rtrim((string) config('services.geniuspay.base_url', 'https://pay.genius.ci/api/v1'), '/');
    }

    /**
     * Initier un paiement auprès de Genius Pay
     */
    public function initiatePayment(array $data): ?array
    {
        $host = parse_url($this->baseUrl, PHP_URL_HOST);
        if (!is_string($host) || $host === '') {
            Log::error('Configuration Genius Pay invalide : URL de base incorrecte.');

            return null;
        }

        // Réessais : la passerelle peut être momentanément injoignable (DNS/réseau)
        $attempts = 3;
        for ($i = 1; $i <= $attempts; $i++) {
            try {
                $response = SafeHttp::request("{$this->baseUrl}/merchant/payments", [$host])
                    ->withHeaders([
                        'X-API-Key' => $this->apiKey,
                        'X-API-Secret' => $this->apiSecret,
                        'Accept' => 'application/json',
                        'Content-Type' => 'application/json',
                    ])->post("{$this->baseUrl}/merchant/payments", [
                        'amount' => (int) $data['amount'],
                        'description' => $data['description'] ?? 'Paiement d\'abonnement Desby',
                        'currency' => $data['currency'] ?? 'XOF',
                    ]);

                if ($response->successful()) {
                    return $response->json();
                }

                Log::error('Erreur d\'initialisation Genius Pay (tentative ' . $i . '/' . $attempts . '): ' . SafePath::sanitizeLogText($response->body()));
            } catch (\Exception $e) {
                Log::error('Exception lors de l\'initialisation Genius Pay (tentative ' . $i . '/' . $attempts . '): ' . SafePath::sanitizeLogText($e->getMessage()));
            }

            // Petite pause avant l'essai suivant, sauf après le dernier
            if ($i < $attempts) {
                usleep(700_000);
            }
        }

        return null;
    }
}
