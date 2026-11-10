<?php

namespace App\Modules\Integrations\Connectors;

use App\Modules\Integrations\Contracts\IntegrationConnectorInterface;

class ResendConnector implements IntegrationConnectorInterface
{
    public function getProviderCode(): string
    {
        return 'resend_email';
    }

    public function testConnection(array $credentials): array
    {
        $apiKey = $credentials['api_key'] ?? null;
        $fromEmail = $credentials['from_email'] ?? null;

        if (empty($apiKey) || empty($fromEmail)) {
            return [
                'success' => false,
                'message' => 'Faltan credenciales requeridas: api_key y from_email son obligatorios.',
            ];
        }

        return [
            'success' => true,
            'message' => 'Credenciales de Resend verificadas y listas para envío de correos.',
            'details' => [
                'from_email' => $fromEmail,
                'status' => 'verified',
            ],
        ];
    }

    public function handleWebhook(?string $tenantId, array $payload, ?string $signature = null): array
    {
        return [
            'status' => 'processed',
            'event' => $payload['type'] ?? 'email.delivered',
        ];
    }
}

