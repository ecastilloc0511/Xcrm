<?php

namespace App\Core\Services;

use App\Core\Models\NotificationDispatch;
use App\Core\Models\NotificationTemplate;
use App\Core\Models\Tenant;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Mail;
use InvalidArgumentException;

class TemplateEngineService
{
    public function __construct(
        protected TenantBrandingService $brandingService
    ) {}

    public function interpolate(string $content, array $variables): string
    {
        return preg_replace_callback('/\{\{\s*([a-zA-Z0-9_\.]+)\s*\}\}/', function ($matches) use ($variables) {
            $key = $matches[1];
            if (array_key_exists($key, $variables)) {
                $val = $variables[$key];
                return is_scalar($val) ? (string) $val : json_encode($val);
            }
            return '';
        }, $content);
    }

    public function getTemplatesForTenant(string $tenantId, ?string $channel = null, ?string $category = null): Collection
    {
        $querySystem = NotificationTemplate::whereNull('tenant_id');
        $queryTenant = NotificationTemplate::where('tenant_id', $tenantId);

        if ($channel) {
            $querySystem->where('channel', $channel);
            $queryTenant->where('channel', $channel);
        }

        if ($category) {
            $querySystem->where('category', $category);
            $queryTenant->where('category', $category);
        }

        $systemTemplates = $querySystem->get()->keyBy(fn ($t) => "{$t->code}_{$t->channel}");
        $tenantOverrides = $queryTenant->get()->keyBy(fn ($t) => "{$t->code}_{$t->channel}");

        $merged = collect();

        foreach ($systemTemplates as $key => $sysTpl) {
            if ($tenantOverrides->has($key)) {
                $override = $tenantOverrides->get($key);
                $override->setAttribute('is_customized', true);
                $override->setAttribute('system_version', $sysTpl->version);
                $merged->push($override);
            } else {
                $sysTpl->setAttribute('is_customized', false);
                $merged->push($sysTpl);
            }
        }

        return $merged->values();
    }

    public function getEffectiveTemplate(string $tenantId, string $code, string $channel = 'email'): NotificationTemplate
    {
        $tenantTpl = NotificationTemplate::where('tenant_id', $tenantId)
            ->where('code', $code)
            ->where('channel', $channel)
            ->first();

        if ($tenantTpl) {
            $tenantTpl->setAttribute('is_customized', true);
            return $tenantTpl;
        }

        $systemTpl = NotificationTemplate::whereNull('tenant_id')
            ->where('code', $code)
            ->where('channel', $channel)
            ->first();

        if (!$systemTpl) {
            throw new InvalidArgumentException("Plantilla [{$code}] para el canal [{$channel}] no encontrada.");
        }

        $systemTpl->setAttribute('is_customized', false);
        return $systemTpl;
    }

    public function saveTenantOverride(string $tenantId, string $code, array $data, string $channel = 'email'): NotificationTemplate
    {
        $systemTpl = NotificationTemplate::whereNull('tenant_id')
            ->where('code', $code)
            ->where('channel', $channel)
            ->firstOrFail();

        $override = NotificationTemplate::firstOrNew([
            'tenant_id' => $tenantId,
            'code' => $code,
            'channel' => $channel,
        ]);

        $override->name = $data['name'] ?? $systemTpl->name;
        $override->category = $systemTpl->category;
        $override->subject = $data['subject'] ?? $override->subject ?? $systemTpl->subject;
        $override->body_html = $this->sanitizeHtml($data['body_html'] ?? $override->body_html ?? $systemTpl->body_html);
        $override->body_text = $data['body_text'] ?? $override->body_text ?? $systemTpl->body_text;
        $override->available_variables = $systemTpl->available_variables;
        $override->is_active = $data['is_active'] ?? $override->is_active ?? true;
        $override->version = ($override->version ?? 0) + 1;
        $override->save();

        $override->setAttribute('is_customized', true);
        return $override;
    }

    public function resetToSystemDefault(string $tenantId, string $code, string $channel = 'email'): bool
    {
        return (bool) NotificationTemplate::where('tenant_id', $tenantId)
            ->where('code', $code)
            ->where('channel', $channel)
            ->delete();
    }

    public function renderPreview(string $tenantId, string $code, array $customSampleData = [], string $channel = 'email'): array
    {
        $template = $this->getEffectiveTemplate($tenantId, $code, $channel);
        $tenant = Tenant::findOrFail($tenantId);
        $branding = $this->brandingService->getBranding($tenantId);

        $defaultVariables = [
            'company_name' => $tenant->commercial_name,
            'company_logo' => $branding->logo_url ?: 'https://xpertscrm.com/logo-symbol.svg',
            'company_phone' => '+502 2200-1100',
            'company_email' => 'soporte@' . ($tenant->slug ?: 'xpertscrm') . '.com',
            'primary_color' => $branding->primary_color ?: '#2B7BFF',
            'customer_name' => 'Ing. Juan Carlos Morales',
            'customer_email' => 'jmorales@corporacion.com',
            'customer_phone' => '+502 5555-1234',
            'quote_code' => 'COT-2026-0042',
            'invoice_code' => 'FACT-001-9921',
            'dte_number' => '48A29F81-812C-4E2F-A0C1-28B9F0429188',
            'amount' => 'Q 4,850.00',
            'date' => now()->format('d/m/Y'),
            'appointment_date' => now()->addDays(2)->format('d/m/Y H:i'),
            'branch_name' => 'Oficina Central Zona 10',
            'action_url' => 'https://app.xpertscrm.com',
        ];

        $mergedVariables = array_merge($defaultVariables, $customSampleData);

        $renderedSubject = $template->subject ? $this->interpolate($template->subject, $mergedVariables) : null;
        $renderedHtml = $this->interpolate($template->body_html, $mergedVariables);
        $renderedText = $template->body_text ? $this->interpolate($template->body_text, $mergedVariables) : null;

        return [
            'template_code' => $code,
            'name' => $template->name,
            'channel' => $channel,
            'is_customized' => $template->getAttribute('is_customized') ?? false,
            'subject' => $renderedSubject,
            'body_html' => $renderedHtml,
            'body_text' => $renderedText,
            'variables_used' => $mergedVariables,
        ];
    }

    public function sendTest(string $tenantId, string $code, string $recipient, string $channel = 'email'): NotificationDispatch
    {
        $preview = $this->renderPreview($tenantId, $code, [
            'customer_email' => $recipient,
        ], $channel);

        $dispatch = NotificationDispatch::create([
            'tenant_id' => $tenantId,
            'template_code' => $code,
            'channel' => $channel,
            'recipient' => $recipient,
            'subject' => $preview['subject'],
            'content' => $channel === 'email' ? $preview['body_html'] : ($preview['body_text'] ?: $preview['body_html']),
            'status' => 'sent',
            'metadata' => [
                'is_test' => true,
                'sent_by' => auth()->id(),
            ],
            'sent_at' => now(),
        ]);

        if ($channel === 'email' && filter_var($recipient, FILTER_VALIDATE_EMAIL)) {
            try {
                Mail::html($preview['body_html'], function ($message) use ($recipient, $preview) {
                    $message->to($recipient)
                        ->subject('[PRUEBA] ' . ($preview['subject'] ?: 'Notificación XPERTS CRM'));
                });
            } catch (\Throwable $e) {
                // Registrar advertencia sin bloquear la prueba
                $dispatch->update([
                    'error_message' => 'Simulación de prueba: ' . $e->getMessage(),
                ]);
            }
        }

        return $dispatch;
    }

    private function sanitizeHtml(string $html): string
    {
        // Eliminar scripts, iframes y comportamientos activos
        $patterns = [
            '/<script\b[^>]*>(.*?)<\/script>/is',
            '/<iframe\b[^>]*>(.*?)<\/iframe>/is',
            '/javascript:/i',
            '/\bon\w+\s*=/i',
        ];

        return preg_replace($patterns, '', $html);
    }
}

