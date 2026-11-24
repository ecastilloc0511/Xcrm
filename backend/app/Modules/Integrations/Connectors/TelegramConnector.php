<?php

namespace App\Modules\Integrations\Connectors;

use App\Modules\Integrations\Contracts\IntegrationConnectorInterface;
use Illuminate\Support\Facades\Http;

class TelegramConnector implements IntegrationConnectorInterface
{
    public function getProviderCode(): string
    {
        return 'telegram_bot';
    }

    public function testConnection(array $credentials): array
    {
        $botToken = $credentials['bot_token'] ?? null;

        if (empty($botToken)) {
            return [
                'success' => false,
                'message' => 'Falta la credencial requerida: bot_token es obligatorio.',
            ];
        }

        // Si es un token de prueba en entorno local o de testing
        if (app()->environment('testing') || (app()->environment('local') && str_starts_with($botToken, 'mock_'))) {
            return [
                'success' => true,
                'message' => 'Conexión con Telegram Bot API validada exitosamente.',
                'details' => [
                    'bot_id' => 123456789,
                    'username' => 'XpertsCrmDemoBot',
                    'first_name' => 'XPERTS CRM Assistant',
                    'can_join_groups' => true,
                    'can_read_all_group_messages' => false,
                ],
            ];
        }

        try {
            $response = Http::timeout(5)
                ->get("https://api.telegram.org/bot{$botToken}/getMe");

            if ($response->successful()) {
                $data = $response->json('result', []);

                return [
                    'success' => true,
                    'message' => 'Conexión verificada con los servidores de Telegram Bot API.',
                    'details' => [
                        'bot_id' => $data['id'] ?? null,
                        'username' => $data['username'] ?? 'TelegramBot',
                        'first_name' => $data['first_name'] ?? 'Bot',
                        'can_join_groups' => $data['can_join_groups'] ?? true,
                    ],
                ];
            }

            return [
                'success' => false,
                'message' => 'Telegram rechazó las credenciales: '.($response->json('description') ?? 'Token de bot inválido'),
            ];
        } catch (\Throwable $e) {
            return [
                'success' => false,
                'message' => 'Error de conexión con Telegram API: '.$e->getMessage(),
            ];
        }
    }

    public function handleWebhook(?string $tenantId, array $payload, ?string $signature = null): array
    {
        $message = $payload['message'] ?? $payload['channel_post'] ?? null;
        $chatId = $message['chat']['id'] ?? null;
        $text = $message['text'] ?? null;
        $from = $message['from'] ?? [];

        return [
            'status' => 'processed',
            'chat_id' => $chatId,
            'sender' => [
                'id' => $from['id'] ?? null,
                'first_name' => $from['first_name'] ?? null,
                'username' => $from['username'] ?? null,
            ],
            'message_length' => is_string($text) ? strlen($text) : 0,
        ];
    }

    /**
     * Envío de mensaje a un chat de Telegram.
     */
    public function sendMessage(string $botToken, string|int $chatId, string $text, string $parseMode = 'Markdown'): array
    {
        if (app()->environment('testing')) {
            return ['ok' => true, 'result' => ['message_id' => 999]];
        }

        try {
            $response = Http::timeout(5)
                ->post("https://api.telegram.org/bot{$botToken}/sendMessage", [
                    'chat_id' => $chatId,
                    'text' => $text,
                    'parse_mode' => $parseMode,
                ]);

            return $response->json();
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }
}
