<?php

namespace App\Core\Services;

use App\Core\Models\WebWidget;
use App\Core\Models\WebWidgetMessage;
use App\Core\Models\WebWidgetSession;
use App\Modules\Crm\Models\Customer;
use App\Modules\Crm\Models\Lead;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class WebWidgetService
{
    public function __construct(
        protected TenantBrandingService $brandingService
    ) {}

    public function getTenantWidgets(string $tenantId): Collection
    {
        return WebWidget::where('tenant_id', $tenantId)->latest()->get();
    }

    public function getWidget(int $id, string $tenantId): WebWidget
    {
        return WebWidget::where('tenant_id', $tenantId)->where('id', $id)->firstOrFail();
    }

    public function createWidget(string $tenantId, array $data): WebWidget
    {
        $branding = $this->brandingService->getBranding($tenantId);

        $widget = new WebWidget;
        $widget->tenant_id = $tenantId;
        $widget->widget_key = 'wid_'.Str::random(32);
        $widget->name = $data['name'] ?? 'Asistente Web Comercial';
        $widget->title = $data['title'] ?? '¿Necesitas ayuda?';
        $widget->subtitle = $data['subtitle'] ?? 'Estamos en línea para atenderte';
        $widget->welcome_message = $data['welcome_message'] ?? '¡Hola! Bienvenido. ¿En qué podemos apoyarte hoy?';
        $widget->avatar_url = $data['avatar_url'] ?? $branding->logo_url;
        $widget->primary_color = $data['primary_color'] ?? $branding->primary_color ?? '#2B7BFF';
        $widget->position = $data['position'] ?? 'bottom-right';
        $widget->theme_mode = $data['theme_mode'] ?? 'light';
        $widget->allowed_domains = $data['allowed_domains'] ?? [];
        $widget->require_contact_info = $data['require_contact_info'] ?? true;
        $widget->is_active = $data['is_active'] ?? true;
        $widget->save();

        return $widget;
    }

    public function updateWidget(int $id, string $tenantId, array $data): WebWidget
    {
        $widget = $this->getWidget($id, $tenantId);

        $allowedFields = [
            'name',
            'title',
            'subtitle',
            'welcome_message',
            'avatar_url',
            'primary_color',
            'position',
            'theme_mode',
            'allowed_domains',
            'require_contact_info',
            'is_active',
        ];

        foreach ($allowedFields as $field) {
            if (array_key_exists($field, $data)) {
                $widget->{$field} = $data[$field];
            }
        }

        $widget->save();

        return $widget;
    }

    public function toggleWidget(int $id, string $tenantId): WebWidget
    {
        $widget = $this->getWidget($id, $tenantId);
        $widget->is_active = ! $widget->is_active;
        $widget->save();

        return $widget;
    }

    public function deleteWidget(int $id, string $tenantId): bool
    {
        $widget = $this->getWidget($id, $tenantId);

        return (bool) $widget->delete();
    }

    public function getPublicConfig(string $widgetKey, ?string $origin = null): array
    {
        $widget = WebWidget::with('tenant')->where('widget_key', $widgetKey)->firstOrFail();

        abort_unless($widget->is_active && $widget->tenant->isActive(), 403);

        $this->validateOrigin($widget, $origin);

        $branding = $this->brandingService->getBranding($widget->tenant_id);

        return [
            'widget_key' => $widget->widget_key,
            'name' => $widget->name,
            'title' => $widget->title,
            'subtitle' => $widget->subtitle,
            'welcome_message' => $widget->welcome_message,
            'avatar_url' => $widget->avatar_url ?: $branding->logo_url,
            'primary_color' => $widget->primary_color ?: $branding->primary_color ?: '#2B7BFF',
            'position' => $widget->position,
            'theme_mode' => $widget->theme_mode,
            'require_contact_info' => (bool) $widget->require_contact_info,
            'company_name' => $widget->tenant->commercial_name,
        ];
    }

    public function initSession(string $widgetKey, ?string $sessionToken = null, ?string $origin = null, ?string $ip = null): array
    {
        $widget = WebWidget::where('widget_key', $widgetKey)->firstOrFail();
        abort_unless($widget->is_active && $widget->tenant->isActive(), 403);
        $this->limitPublicRequests($widget);
        $this->validateOrigin($widget, $origin);

        if ($sessionToken) {
            $session = WebWidgetSession::with('messages')
                ->where('widget_id', $widget->id)
                ->where('session_token', $sessionToken)
                ->first();

            if ($session) {
                abort_unless($session->status === 'active' && $session->last_activity_at?->greaterThan(now()->subDay()), 403);
                $session->update(['last_activity_at' => now()]);

                return [
                    'session_token' => $session->session_token,
                    'is_new' => false,
                    'visitor' => [
                        'name' => $session->visitor_name,
                        'email' => $session->visitor_email,
                        'phone' => $session->visitor_phone,
                    ],
                    'messages' => $session->messages,
                ];
            }
        }

        $newToken = 'wses_'.Str::random(32);
        $session = WebWidgetSession::create([
            'widget_id' => $widget->id,
            'tenant_id' => $widget->tenant_id,
            'session_token' => $newToken,
            'visitor_ip' => $ip,
            'visitor_origin' => $origin,
            'status' => 'active',
            'last_activity_at' => now(),
        ]);

        $widget->increment('total_conversations');

        return [
            'session_token' => $newToken,
            'is_new' => true,
            'visitor' => null,
            'messages' => [],
        ];
    }

    public function handleVisitorMessage(
        string $widgetKey,
        string $sessionToken,
        string $message,
        ?string $name = null,
        ?string $email = null,
        ?string $phone = null,
        ?string $origin = null
    ): array {
        $widget = WebWidget::with('tenant')->where('widget_key', $widgetKey)->firstOrFail();
        abort_unless($widget->is_active && $widget->tenant->isActive(), 403);
        $this->validateOrigin($widget, $origin);
        $this->limitPublicRequests($widget);
        $session = WebWidgetSession::where('widget_id', $widget->id)
            ->where('session_token', $sessionToken)
            ->firstOrFail();

        abort_unless($session->status === 'active' && $session->last_activity_at?->greaterThan(now()->subDay()), 403);

        // Actualizar datos del visitante si fueron suministrados
        $updateSession = ['last_activity_at' => now()];
        if ($name && ! $session->visitor_name) {
            $updateSession['visitor_name'] = $name;
        }
        if ($email && ! $session->visitor_email) {
            $updateSession['visitor_email'] = $email;
        }
        if ($phone && ! $session->visitor_phone) {
            $updateSession['visitor_phone'] = $phone;
        }
        $session->update($updateSession);

        // Crear o vincular Prospecto (Lead) en el CRM si tenemos datos
        $this->linkOrCreateCrmLead($session, $widget);

        // Guardar mensaje del visitante
        $visitorMsg = WebWidgetMessage::create([
            'session_id' => $session->id,
            'sender_type' => 'visitor',
            'sender_name' => $session->visitor_name ?: 'Visitante Web',
            'message' => trim($message),
        ]);

        $widget->increment('total_messages');

        // Generar respuesta automática de cortesía
        $companyName = $widget->tenant->commercial_name;
        $replyText = "¡Gracias por escribirnos! Hemos registrado tu consulta para {$companyName}. Uno de nuestros asesores comerciales se comunicará contigo a la brevedad.";

        $replyMsg = WebWidgetMessage::create([
            'session_id' => $session->id,
            'sender_type' => 'bot',
            'sender_name' => $widget->name,
            'message' => $replyText,
        ]);

        return [
            'visitor_message' => $visitorMsg,
            'reply' => $replyMsg,
        ];
    }

    public function getWidgetSessions(int $widgetId, string $tenantId): Collection
    {
        $widget = $this->getWidget($widgetId, $tenantId);

        return WebWidgetSession::with(['messages' => fn ($q) => $q->latest()->limit(1)])
            ->where('widget_id', $widget->id)
            ->latest('last_activity_at')
            ->limit(50)
            ->get();
    }

    private function validateOrigin(WebWidget $widget, ?string $origin): void
    {
        $allowed = $widget->allowed_domains;
        if (empty($allowed) || ! is_array($allowed)) {
            return; // Permite cualquier dominio si la lista está vacía
        }

        if (empty($origin)) {
            abort(403, 'Se requiere un origen para este widget.');
        }

        $originHost = parse_url($origin, PHP_URL_HOST) ?: $origin;
        $originHost = strtolower(trim($originHost));

        foreach ($allowed as $domain) {
            $cleanDomain = strtolower(trim($domain));
            $cleanDomain = preg_replace('#^https?://#', '', $cleanDomain);
            $cleanDomain = explode(':', $cleanDomain)[0]; // strip port

            if ($originHost === $cleanDomain || str_ends_with($originHost, '.'.$cleanDomain)) {
                return;
            }
        }

        abort(403, 'El dominio de origen no está autorizado para este widget.');
    }

    private function linkOrCreateCrmLead(WebWidgetSession $session, WebWidget $widget): void
    {
        if ($session->lead_id || $session->customer_id) {
            return;
        }

        $email = $session->visitor_email;
        $name = $session->visitor_name;

        if (! $email && ! $name) {
            return;
        }

        // Buscar si ya existe cliente con este correo en el tenant
        if ($email) {
            $customer = Customer::where('tenant_id', $widget->tenant_id)
                ->where('email', $email)
                ->first();

            if ($customer) {
                $session->update(['customer_id' => $customer->id]);

                return;
            }
        }

        // Crear prospecto automáticamente
        $fullName = trim($name ?: 'Prospecto Web Anónimo');
        $parts = explode(' ', $fullName, 2);
        $firstName = $parts[0] ?: 'Prospecto';
        $lastName = $parts[1] ?? 'Web';
        $leadCode = 'LEAD-W-'.strtoupper(Str::random(6));

        $lead = Lead::create([
            'tenant_id' => $widget->tenant_id,
            'code' => $leadCode,
            'title' => 'Consulta Web - '.$fullName,
            'first_name' => $firstName,
            'last_name' => $lastName,
            'email' => $email,
            'phone' => $session->visitor_phone,
            'source' => 'web_widget',
            'status' => 'new',
            'notes' => "Prospecto originado automáticamente desde el widget web: {$widget->name}",
        ]);

        $session->update(['lead_id' => $lead->id]);
    }

    private function limitPublicRequests(WebWidget $widget): void
    {
        $key = 'public-widget:'.$widget->id;
        abort_if(RateLimiter::tooManyAttempts($key, 120), 429);
        RateLimiter::hit($key, 60);
    }
}
