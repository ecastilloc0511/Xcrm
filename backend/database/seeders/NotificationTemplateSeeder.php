<?php

namespace Database\Seeders;

use App\Core\Models\NotificationTemplate;
use Illuminate\Database\Seeder;

class NotificationTemplateSeeder extends Seeder
{
    public function run(): void
    {
        $templates = [
            [
                'tenant_id' => null,
                'code' => 'welcome',
                'name' => 'Bienvenida a Nuevos Clientes',
                'channel' => 'email',
                'category' => 'crm',
                'subject' => '¡Bienvenido a {{company_name}}! Estamos a su servicio',
                'body_html' => '<div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
<div style="text-align:center;margin-bottom:24px;"><img src="{{company_logo}}" alt="{{company_name}}" style="max-height:48px;" /></div>
<h2 style="color:#0f172a;margin-bottom:12px;">Estimado(a) {{customer_name}},</h2>
<p style="color:#475569;line-height:1.6;">Es un placer darle la bienvenida a <strong>{{company_name}}</strong>. Agradecemos su confianza y le confirmamos que su cuenta comercial se encuentra activa.</p>
<div style="background:#f8fafc;padding:16px;border-radius:8px;margin:20px 0;border-left:4px solid {{primary_color}};">
<p style="margin:0;color:#334155;font-size:14px;">Para cualquier consulta técnica o administrativa, contáctenos en <a href="mailto:{{company_email}}" style="color:{{primary_color}};">{{company_email}}</a> o al teléfono <strong>{{company_phone}}</strong>.</p>
</div>
<p style="color:#94a3b8;font-size:12px;text-align:center;margin-top:32px;">&copy; {{company_name}} &bull; Todos los derechos reservados.</p>
</div>',
                'body_text' => "Estimado(a) {{customer_name}},\n\nEs un placer darle la bienvenida a {{company_name}}. Agradecemos su confianza y le confirmamos que su cuenta comercial se encuentra activa.\n\nPara cualquier consulta, escríbanos a {{company_email}} o llámenos al {{company_phone}}.\n\nAtentamente,\n{{company_name}}",
                'available_variables' => ['customer_name', 'company_name', 'company_logo', 'company_email', 'company_phone', 'primary_color'],
                'is_active' => true,
                'version' => 1,
            ],
            [
                'tenant_id' => null,
                'code' => 'quote_generated',
                'name' => 'Envío de Cotización Comercial',
                'channel' => 'email',
                'category' => 'crm',
                'subject' => 'Cotización {{quote_code}} emitida por {{company_name}}',
                'body_html' => '<div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
<div style="text-align:center;margin-bottom:24px;"><img src="{{company_logo}}" alt="{{company_name}}" style="max-height:48px;" /></div>
<h2 style="color:#0f172a;margin-bottom:8px;">Propuesta Comercial Formal</h2>
<p style="color:#64748b;font-size:14px;margin-bottom:20px;">Código: <strong style="color:{{primary_color}};">{{quote_code}}</strong> | Fecha: {{date}}</p>
<p style="color:#475569;line-height:1.6;">Estimado(a) <strong>{{customer_name}}</strong>, adjunto encontrará los detalles de su cotización por un valor total de:</p>
<div style="background:#f1f5f9;padding:20px;border-radius:8px;text-align:center;margin:24px 0;">
<span style="font-size:24px;font-weight:bold;color:#0f172a;">{{amount}}</span>
</div>
<div style="text-align:center;margin:24px 0;">
<a href="{{action_url}}" style="display:inline-block;padding:12px 24px;background-color:{{primary_color}};color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;font-size:14px;">Ver Cotización Completa</a>
</div>
<p style="color:#64748b;font-size:13px;line-height:1.5;">Esta cotización es válida por 15 días hábiles a partir de su emisión.</p>
<p style="color:#94a3b8;font-size:12px;text-align:center;margin-top:32px;">&copy; {{company_name}}</p>
</div>',
                'body_text' => "Estimado(a) {{customer_name}},\n\nLe compartimos la cotización {{quote_code}} por un monto total de {{amount}}.\nPuede revisarla en: {{action_url}}\n\nAtentamente,\n{{company_name}}",
                'available_variables' => ['customer_name', 'quote_code', 'amount', 'date', 'action_url', 'company_name', 'company_logo', 'primary_color'],
                'is_active' => true,
                'version' => 1,
            ],
            [
                'tenant_id' => null,
                'code' => 'quote_generated',
                'name' => 'Envío de Cotización por WhatsApp',
                'channel' => 'whatsapp',
                'category' => 'crm',
                'subject' => null,
                'body_html' => 'Hola {{customer_name}}, {{company_name}} le comparte la cotización {{quote_code}} por un monto de {{amount}}. Puede consultarla aquí: {{action_url}}',
                'body_text' => 'Hola {{customer_name}}, {{company_name}} le comparte la cotización {{quote_code}} por un monto de {{amount}}. Puede consultarla aquí: {{action_url}}',
                'available_variables' => ['customer_name', 'company_name', 'quote_code', 'amount', 'action_url'],
                'is_active' => true,
                'version' => 1,
            ],
            [
                'tenant_id' => null,
                'code' => 'invoice_created',
                'name' => 'Emisión de Factura SAT FEL',
                'channel' => 'email',
                'category' => 'fiscal',
                'subject' => 'Factura Electrónica FEL {{invoice_code}} - {{company_name}}',
                'body_html' => '<div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
<div style="text-align:center;margin-bottom:24px;"><img src="{{company_logo}}" alt="{{company_name}}" style="max-height:48px;" /></div>
<h2 style="color:#0f172a;margin-bottom:8px;">Factura Electrónica Emitida (DTE)</h2>
<p style="color:#475569;line-height:1.6;">Estimado(a) <strong>{{customer_name}}</strong>, le informamos que ha sido emitida y certificada su factura electrónica tributaria con los siguientes datos:</p>
<div style="background:#f8fafc;padding:16px;border-radius:8px;border:1px solid #e2e8f0;margin:20px 0;font-size:13px;line-height:1.8;">
<div><strong>Factura No.:</strong> {{invoice_code}}</div>
<div><strong>Número de Autorización (DTE):</strong> <span style="font-family:monospace;color:#2563eb;">{{dte_number}}</span></div>
<div><strong>Monto Total:</strong> <strong>{{amount}}</strong></div>
<div><strong>Fecha de Certificación:</strong> {{date}}</div>
</div>
<p style="color:#64748b;font-size:13px;">Su comprobante tributario en formato PDF y XML ha sido registrado ante la SAT de Guatemala.</p>
<p style="color:#94a3b8;font-size:12px;text-align:center;margin-top:32px;">Documento Tributario Electrónico emitido por {{company_name}}.</p>
</div>',
                'body_text' => "Estimado(a) {{customer_name}},\n\nSe ha emitido su Factura Electrónica FEL No. {{invoice_code}} por un monto de {{amount}}.\nAutorización DTE: {{dte_number}}\nFecha: {{date}}\n\n{{company_name}}",
                'available_variables' => ['customer_name', 'invoice_code', 'dte_number', 'amount', 'date', 'company_name', 'company_logo', 'primary_color'],
                'is_active' => true,
                'version' => 1,
            ],
            [
                'tenant_id' => null,
                'code' => 'appointment_reminder',
                'name' => 'Recordatorio de Cita o Turno',
                'channel' => 'email',
                'category' => 'appointments',
                'subject' => 'Recordatorio de su cita en {{company_name}} - {{appointment_date}}',
                'body_html' => '<div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
<div style="text-align:center;margin-bottom:24px;"><img src="{{company_logo}}" alt="{{company_name}}" style="max-height:48px;" /></div>
<h2 style="color:#0f172a;margin-bottom:8px;">Recordatorio de Cita Programada</h2>
<p style="color:#475569;line-height:1.6;">Hola <strong>{{customer_name}}</strong>, le recordamos que tiene una cita agendada con nosotros:</p>
<div style="background:#ecfdf5;padding:16px;border-radius:8px;border:1px solid #a7f3d0;margin:20px 0;font-size:14px;color:#065f46;">
<div>📅 <strong>Fecha y Hora:</strong> {{appointment_date}}</div>
<div>📍 <strong>Sede:</strong> {{branch_name}}</div>
</div>
<p style="color:#64748b;font-size:13px;">Si necesita reprogramar o cancelar, por favor comuníquese a la brevedad al {{company_phone}}.</p>
<p style="color:#94a3b8;font-size:12px;text-align:center;margin-top:32px;">&copy; {{company_name}}</p>
</div>',
                'body_text' => "Hola {{customer_name}},\n\nLe recordamos su cita programada en {{company_name}}:\nFecha y hora: {{appointment_date}}\nSede: {{branch_name}}\n\nPara cambios o consultas llámenos al {{company_phone}}.",
                'available_variables' => ['customer_name', 'appointment_date', 'branch_name', 'company_name', 'company_logo', 'company_phone'],
                'is_active' => true,
                'version' => 1,
            ],
            [
                'tenant_id' => null,
                'code' => 'appointment_reminder',
                'name' => 'Recordatorio de Cita por WhatsApp',
                'channel' => 'whatsapp',
                'category' => 'appointments',
                'subject' => null,
                'body_html' => 'Hola {{customer_name}}, le recordamos su cita agendada en {{company_name}} para el {{appointment_date}} en nuestra sede {{branch_name}}. Si requiere reprogramar, responda a este mensaje.',
                'body_text' => 'Hola {{customer_name}}, le recordamos su cita agendada en {{company_name}} para el {{appointment_date}} en nuestra sede {{branch_name}}. Si requiere reprogramar, responda a este mensaje.',
                'available_variables' => ['customer_name', 'company_name', 'appointment_date', 'branch_name'],
                'is_active' => true,
                'version' => 1,
            ],
            [
                'tenant_id' => null,
                'code' => 'payment_confirmed',
                'name' => 'Confirmación de Pago Recibido',
                'channel' => 'email',
                'category' => 'fiscal',
                'subject' => 'Pago confirmado por valor de {{amount}} - {{company_name}}',
                'body_html' => '<div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
<div style="text-align:center;margin-bottom:24px;"><img src="{{company_logo}}" alt="{{company_name}}" style="max-height:48px;" /></div>
<h2 style="color:#10b981;margin-bottom:8px;">¡Pago Registrado Exitosamente!</h2>
<p style="color:#475569;line-height:1.6;">Estimado(a) <strong>{{customer_name}}</strong>, hemos recibido su pago correctamente.</p>
<div style="background:#f8fafc;padding:16px;border-radius:8px;border:1px solid #e2e8f0;margin:20px 0;font-size:14px;">
<div><strong>Valor Recibido:</strong> <span style="font-weight:bold;color:#10b981;">{{amount}}</span></div>
<div><strong>Fecha de Aplicación:</strong> {{date}}</div>
</div>
<p style="color:#64748b;font-size:13px;">Su comprobante y estado de cuenta han sido actualizados en nuestro sistema.</p>
<p style="color:#94a3b8;font-size:12px;text-align:center;margin-top:32px;">Agradecemos su puntualidad &bull; {{company_name}}</p>
</div>',
                'body_text' => "Estimado(a) {{customer_name}},\n\nHemos registrado exitosamente su pago de {{amount}} en fecha {{date}}.\n\nAgradecemos su preferencia.\n{{company_name}}",
                'available_variables' => ['customer_name', 'amount', 'date', 'company_name', 'company_logo'],
                'is_active' => true,
                'version' => 1,
            ],
            [
                'tenant_id' => null,
                'code' => 'user_invitation',
                'name' => 'Invitación de Colaborador al CRM',
                'channel' => 'email',
                'category' => 'auth',
                'subject' => 'Ha sido invitado a colaborar en {{company_name}} en XPERTS CRM',
                'body_html' => '<div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
<div style="text-align:center;margin-bottom:24px;"><img src="{{company_logo}}" alt="{{company_name}}" style="max-height:48px;" /></div>
<h2 style="color:#0f172a;margin-bottom:8px;">Invitación de Acceso Corporativo</h2>
<p style="color:#475569;line-height:1.6;">Hola <strong>{{customer_name}}</strong>, se le ha creado un usuario con acceso empresarial para <strong>{{company_name}}</strong> en la plataforma XPERTS CRM.</p>
<div style="text-align:center;margin:32px 0;">
<a href="{{action_url}}" style="display:inline-block;padding:12px 24px;background-color:{{primary_color}};color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;font-size:14px;">Ingresar a la Plataforma</a>
</div>
<p style="color:#94a3b8;font-size:12px;text-align:center;margin-top:32px;">XPERTS CRM Enterprise &bull; Plataforma SaaS Multi-Tenant</p>
</div>',
                'body_text' => "Hola {{customer_name}},\n\nHa sido invitado a colaborar en {{company_name}} dentro de XPERTS CRM.\nAcceda mediante el siguiente enlace: {{action_url}}\n\nAtentamente,\n{{company_name}}",
                'available_variables' => ['customer_name', 'company_name', 'company_logo', 'action_url', 'primary_color'],
                'is_active' => true,
                'version' => 1,
            ],
        ];

        foreach ($templates as $tplData) {
            NotificationTemplate::updateOrCreate(
                [
                    'tenant_id' => $tplData['tenant_id'],
                    'code' => $tplData['code'],
                    'channel' => $tplData['channel'],
                ],
                $tplData
            );
        }
    }
}

