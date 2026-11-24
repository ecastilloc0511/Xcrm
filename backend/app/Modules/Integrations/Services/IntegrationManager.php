<?php

namespace App\Modules\Integrations\Services;

use App\Modules\Integrations\Connectors\GenericWebhookConnector;
use App\Modules\Integrations\Connectors\GoogleCalendarConnector;
use App\Modules\Integrations\Connectors\ResendConnector;
use App\Modules\Integrations\Connectors\TelegramConnector;
use App\Modules\Integrations\Connectors\WhatsAppConnector;
use App\Modules\Integrations\Contracts\IntegrationConnectorInterface;
use InvalidArgumentException;

class IntegrationManager
{
    /**
     * @var array<string, IntegrationConnectorInterface>
     */
    protected array $connectors = [];

    public function __construct()
    {
        $this->registerConnector(new WhatsAppConnector());
        $this->registerConnector(new TelegramConnector());
        $this->registerConnector(new GoogleCalendarConnector());
        $this->registerConnector(new ResendConnector());
        $this->registerConnector(new GenericWebhookConnector('n8n_webhooks'));
        $this->registerConnector(new GenericWebhookConnector('stripe_payments'));
        $this->registerConnector(new GenericWebhookConnector('meta_instagram'));
        $this->registerConnector(new GenericWebhookConnector('meta_messenger'));
    }

    public function registerConnector(IntegrationConnectorInterface $connector): void
    {
        $this->connectors[$connector->getProviderCode()] = $connector;
    }

    public function getConnector(string $providerCode): IntegrationConnectorInterface
    {
        if (!isset($this->connectors[$providerCode])) {
            throw new InvalidArgumentException("No existe un conector registrado para el proveedor '{$providerCode}'.");
        }

        return $this->connectors[$providerCode];
    }

    public function hasConnector(string $providerCode): bool
    {
        return isset($this->connectors[$providerCode]);
    }
}

