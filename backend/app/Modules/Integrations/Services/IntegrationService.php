<?php

namespace App\Modules\Integrations\Services;

use App\Modules\Integrations\Models\IntegrationProvider;
use App\Modules\Integrations\Models\TenantIntegration;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;

class IntegrationService
{
    public function __construct(
        protected IntegrationManager $integrationManager
    ) {}

    /**
     * Obtener el catálogo de proveedores disponibles.
     */
    public function getProviders(?string $category = null): Collection
    {
        $query = IntegrationProvider::query();

        if ($category) {
            $query->where('category', $category);
        }

        return $query->orderBy('name', 'asc')->get();
    }

    /**
     * Obtener las conexiones activas o configuradas por el tenant.
     */
    public function getTenantConnections(string $tenantId): Collection
    {
        return TenantIntegration::where('tenant_id', $tenantId)
            ->with(['provider', 'creator'])
            ->orderBy('created_at', 'desc')
            ->get();
    }

    /**
     * Conectar o configurar un proveedor para la empresa.
     */
    public function connectProvider(string $tenantId, int $providerId, array $credentials, string $name, int $userId): TenantIntegration
    {
        $provider = IntegrationProvider::findOrFail($providerId);

        $connector = $this->integrationManager->getConnector($provider->code);

        // Probar credenciales antes de guardar
        $testResult = $connector->testConnection($credentials);

        if (! $testResult['success']) {
            throw new HttpException(422, 'Error al validar las credenciales con el proveedor: '.$testResult['message']);
        }

        return DB::transaction(function () use ($tenantId, $provider, $credentials, $name, $userId, $testResult) {
            $integration = new TenantIntegration([
                'tenant_id' => $tenantId,
                'provider_id' => $provider->id,
                'name' => $name,
                'status' => 'connected',
                'metadata' => $testResult['details'] ?? null,
                'last_sync_at' => Carbon::now(),
                'created_by' => $userId,
            ]);

            // Cifrar credenciales simétricamente
            $integration->setCredentials($credentials);
            $integration->save();

            return $integration->load('provider');
        });
    }

    /**
     * Probar una conexión existente del tenant.
     */
    public function testConnection(string $tenantId, int $connectionId): array
    {
        $integration = TenantIntegration::where('id', $connectionId)
            ->where('tenant_id', $tenantId)
            ->with('provider')
            ->firstOrFail();

        $connector = $this->integrationManager->getConnector($integration->provider->code);
        $credentials = $integration->getDecryptedCredentials();

        $result = $connector->testConnection($credentials);

        $integration->last_sync_at = Carbon::now();
        $integration->status = $result['success'] ? 'connected' : 'error';
        $integration->last_error = $result['success'] ? null : $result['message'];
        $integration->save();

        return $result;
    }

    /**
     * Desconectar y eliminar credenciales del tenant.
     */
    public function disconnect(string $tenantId, int $connectionId): bool
    {
        $integration = TenantIntegration::where('id', $connectionId)
            ->where('tenant_id', $tenantId)
            ->firstOrFail();

        return (bool) $integration->delete();
    }

    /**
     * Procesar webhooks entrantes de proveedores externos.
     */
    public function processWebhook(string $providerCode, string $rawBody, ?string $signature = null): array
    {
        // Other providers require their own signature protocol before enabling ingress.
        abort_unless(in_array($providerCode, ['meta_whatsapp', 'meta_instagram', 'meta_messenger', 'n8n_webhooks', 'telegram_bot'], true), 404);
        abort_if(strlen($rawBody) > 262144, 413);

        if ($providerCode === 'telegram_bot') {
            $secret = config('services.webhooks.telegram_secret');
            abort_unless(is_string($secret) && $secret !== '', 503, 'Webhook no configurado.');
            abort_unless(is_string($signature) && hash_equals($secret, $signature), 401, 'Firma inválida.');
        } else {
            $secret = config('services.webhooks.'.($providerCode === 'n8n_webhooks' ? 'n8n_secret' : 'meta_app_secret'));
            abort_unless(is_string($secret) && $secret !== '', 503, 'Webhook no configurado.');
            $expected = 'sha256='.hash_hmac('sha256', $rawBody, $secret);
            abort_unless(is_string($signature) && hash_equals($expected, $signature), 401, 'Firma inválida.');
        }

        // Only signed bytes are authoritative; query parameters are not signed.
        try {
            $payload = json_decode($rawBody, true, 64, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            abort(400, 'JSON inválido.');
        }
        abort_unless(is_array($payload), 400, 'Se requiere un objeto JSON.');

        return DB::transaction(function () use ($providerCode, $payload, $signature, $rawBody) {
            $key = hash('sha256', $providerCode."\0".$rawBody);
            // Unique index makes repeated deliveries harmless, including concurrent requests.
            $inserted = DB::table('integration_webhook_logs')->insertOrIgnore([
                'event_key' => $key,
                'tenant_id' => null, // Never trust X-Tenant-ID on public ingress.
                'provider_code' => $providerCode,
                'event_type' => is_string($payload['object'] ?? null) ? substr($payload['object'], 0, 100) : (isset($payload['update_id']) ? 'telegram_update' : 'event'),
                'payload' => json_encode(['body_sha256' => hash('sha256', $rawBody)]),
                'status' => 'received',
                'created_at' => now(), 'updated_at' => now(),
            ]);
            if (! $inserted) {
                return ['status' => 'duplicate'];
            }
            $result = $this->integrationManager->getConnector($providerCode)->handleWebhook(null, $payload, $signature);
            DB::table('integration_webhook_logs')->where('event_key', $key)->update(['status' => 'processed']);

            return $result;
        });
    }
}
