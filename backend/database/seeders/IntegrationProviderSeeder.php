<?php

namespace Database\Seeders;

use App\Modules\Integrations\Models\IntegrationProvider;
use Illuminate\Database\Seeder;

class IntegrationProviderSeeder extends Seeder
{
    public function run(): void
    {
        $providers = [
            [
                'code' => 'meta_whatsapp',
                'name' => 'WhatsApp Business Cloud API',
                'category' => 'messaging',
                'description' => 'Canal oficial de Meta para mensajería empresarial, envío de plantillas HSM verificadas y recepción en vivo con webhooks.',
                'icon' => 'whatsapp',
                'auth_type' => 'api_key',
                'required_permissions' => ['whatsapp_business_messaging', 'whatsapp_business_management'],
                'supported_capabilities' => ['send_messages', 'receive_messages', 'templates', 'media_upload', 'webhooks'],
                'status' => 'active',
            ],
            [
                'code' => 'telegram_bot',
                'name' => 'Telegram Bot API',
                'category' => 'messaging',
                'description' => 'Canal oficial de Telegram para atención al cliente, captura de prospectos y alertas instantáneas a asesores de ventas.',
                'icon' => 'telegram',
                'auth_type' => 'api_key',
                'required_permissions' => ['telegram_bot_messaging'],
                'supported_capabilities' => ['send_messages', 'receive_messages', 'send_documents', 'webhooks'],
                'status' => 'active',
            ],
            [
                'code' => 'meta_instagram',
                'name' => 'Instagram Professional Messaging',
                'category' => 'messaging',
                'description' => 'Recepción de mensajes directos (DM), historias e interacciones de cuentas de Instagram Business conectadas a Meta.',
                'icon' => 'instagram',
                'auth_type' => 'oauth2',
                'required_permissions' => ['instagram_manage_messages', 'pages_manage_metadata'],
                'supported_capabilities' => ['send_messages', 'receive_messages', 'media_upload'],
                'status' => 'active',
            ],
            [
                'code' => 'meta_messenger',
                'name' => 'Facebook Messenger Platform',
                'category' => 'messaging',
                'description' => 'Atención centralizada a clientes que contactan a través de las páginas oficiales de Facebook de la empresa.',
                'icon' => 'facebook',
                'auth_type' => 'oauth2',
                'required_permissions' => ['pages_messaging', 'pages_show_list'],
                'supported_capabilities' => ['send_messages', 'receive_messages', 'quick_replies'],
                'status' => 'active',
            ],
            [
                'code' => 'google_calendar',
                'name' => 'Google Calendar Sync',
                'category' => 'calendar',
                'description' => 'Sincronización bidireccional de citas, disponibilidad y reuniones del equipo con Google Workspace.',
                'icon' => 'calendar',
                'auth_type' => 'oauth2',
                'required_permissions' => ['calendar.events', 'calendar.readonly'],
                'supported_capabilities' => ['sync_events', 'create_events', 'check_availability'],
                'status' => 'active',
            ],
            [
                'code' => 'resend_email',
                'name' => 'Resend Transactional Email',
                'category' => 'email',
                'description' => 'Motor de envío de correos transaccionales de alta entregabilidad con soporte para plantillas HTML dinámicas.',
                'icon' => 'mail',
                'auth_type' => 'api_key',
                'required_permissions' => ['email.send'],
                'supported_capabilities' => ['send_emails', 'templates', 'delivery_tracking'],
                'status' => 'active',
            ],
            [
                'code' => 'stripe_payments',
                'name' => 'Stripe Payments',
                'category' => 'payments',
                'description' => 'Cobros con tarjeta de crédito/débito nacional e internacional, enlaces de pago e integración con facturas.',
                'icon' => 'credit-card',
                'auth_type' => 'api_key',
                'required_permissions' => ['charges.write', 'payment_intents.write'],
                'supported_capabilities' => ['create_charges', 'payment_links', 'webhooks'],
                'status' => 'active',
            ],
            [
                'code' => 'n8n_webhooks',
                'name' => 'n8n / Webhook Automations',
                'category' => 'automation',
                'description' => 'Integración abierta para disparar flujos de trabajo en n8n, Zapier o Make ante eventos del CRM.',
                'icon' => 'zap',
                'auth_type' => 'webhook',
                'required_permissions' => ['webhooks.dispatch'],
                'supported_capabilities' => ['event_dispatch', 'signature_verification'],
                'status' => 'active',
            ],
        ];

        foreach ($providers as $prov) {
            IntegrationProvider::updateOrCreate(['code' => $prov['code']], $prov);
        }
    }
}

