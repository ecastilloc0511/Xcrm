<?php

namespace App\Modules\Integrations\Contracts;

interface IntegrationConnectorInterface
{
    /**
     * Código único del proveedor que implementa este conector.
     */
    public function getProviderCode(): string;

    /**
     * Probar la conexión con las credenciales dadas.
     *
     * @return array{success: bool, message: string, details?: array}
     */
    public function testConnection(array $credentials): array;

    /**
     * Procesar un webhook entrante para este proveedor.
     */
    public function handleWebhook(?string $tenantId, array $payload, ?string $signature = null): array;
}

