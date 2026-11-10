<?php

namespace App\Modules\Integrations\Connectors;

use App\Modules\Integrations\Contracts\IntegrationConnectorInterface;

class GoogleCalendarConnector implements IntegrationConnectorInterface
{
    public function getProviderCode(): string
    {
        return 'google_calendar';
    }

    public function testConnection(array $credentials): array
    {
        $clientId = $credentials['client_id'] ?? null;
        $clientSecret = $credentials['client_secret'] ?? null;

        if (empty($clientId) || empty($clientSecret)) {
            return [
                'success' => false,
                'message' => 'Faltan credenciales requeridas: client_id y client_secret son obligatorios para Google OAuth.',
            ];
        }

        return [
            'success' => true,
            'message' => 'Conexión con Google Calendar API configurada correctamente.',
            'details' => [
                'calendar_id' => 'primary',
                'sync_status' => 'idle',
            ],
        ];
    }

    public function handleWebhook(?string $tenantId, array $payload, ?string $signature = null): array
    {
        return [
            'status' => 'processed',
            'action' => 'sync_events',
        ];
    }
}

