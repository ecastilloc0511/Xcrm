<?php

namespace App\Modules\Integrations\Connectors;

use App\Modules\Integrations\Contracts\IntegrationConnectorInterface;

class GenericWebhookConnector implements IntegrationConnectorInterface
{
    public function __construct(
        protected string $providerCode = 'n8n_webhooks'
    ) {}

    public function getProviderCode(): string
    {
        return $this->providerCode;
    }

    public function testConnection(array $credentials): array
    {
        $webhookUrl = $credentials['webhook_url'] ?? null;

        if (empty($webhookUrl) || !filter_var($webhookUrl, FILTER_VALIDATE_URL)) {
            return [
                'success' => false,
                'message' => 'La URL del webhook es inválida o no fue proporcionada.',
            ];
        }

        return [
            'success' => true,
            'message' => 'Endpoint de webhook configurado correctamente.',
            'details' => [
                'target_url' => $webhookUrl,
            ],
        ];
    }

    public function handleWebhook(?string $tenantId, array $payload, ?string $signature = null): array
    {
        return [
            'status' => 'received',
            'payload_size' => strlen(json_encode($payload)),
        ];
    }
}

