<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Models\WebWidget;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class WebWidgetTest extends TestCase
{
    use RefreshDatabase;

    protected Tenant $tenant;
    protected User $user;
    protected Branch $branch;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tenant = Tenant::create([
            'slug' => 'empresa-widgets',
            'commercial_name' => 'Empresa Widgets S.A.',
            'legal_name' => 'Empresa de Widgets de Guatemala S.A.',
            'tax_id' => '12345678-9',
            'status' => 'active',
            'currency' => 'GTQ',
            'timezone' => 'America/Guatemala',
        ]);

        $this->branch = Branch::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Sede Central',
            'code' => 'SUC-001',
            'is_main' => true,
            'status' => 'active',
        ]);

        $this->user = User::factory()->create([
            'name' => 'Admin Widgets',
            'email' => 'widgets@empresa.com',
        ]);

        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenant->id,
            'user_id' => $this->user->id,
            'branch_id' => $this->branch->id,
            'status' => 'active',
        ]);

        Sanctum::actingAs($this->user);
    }

    public function test_tenant_can_create_and_list_web_widgets(): void
    {
        $payload = [
            'name' => 'Asistente Web Comercial',
            'title' => '¿Tienes alguna duda?',
            'subtitle' => 'Un asesor te responderá pronto',
            'welcome_message' => '¡Hola! Bienvenido a nuestra tienda en línea.',
            'primary_color' => '#10B981',
            'position' => 'bottom-right',
            'allowed_domains' => ['mitienda.com', 'localhost'],
        ];

        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->postJson('/api/v1/widgets', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Asistente Web Comercial')
            ->assertJsonPath('data.primary_color', '#10B981');

        $this->assertNotEmpty($response->json('data.widget_key'));
        $this->assertStringContainsString('script', $response->json('data.embed_script'));

        // Listar
        $listResponse = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->getJson('/api/v1/widgets');

        $listResponse->assertStatus(200)
            ->assertJsonCount(1, 'data');
    }

    public function test_tenant_can_update_and_toggle_widget(): void
    {
        $widget = WebWidget::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Widget Inicial',
            'primary_color' => '#2B7BFF',
            'is_active' => true,
        ]);

        // Actualizar
        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->putJson("/api/v1/widgets/{$widget->id}", [
            'name' => 'Widget Actualizado',
            'title' => 'Nuevo Título',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.name', 'Widget Actualizado');

        // Toggle
        $toggleResponse = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->postJson("/api/v1/widgets/{$widget->id}/toggle");

        $toggleResponse->assertStatus(200)
            ->assertJsonPath('data.is_active', false);
    }

    public function test_public_endpoint_returns_widget_config_without_secrets(): void
    {
        $widget = WebWidget::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Chat Público',
            'title' => 'Atención al Cliente',
            'primary_color' => '#E11D48',
            'is_active' => true,
        ]);

        // Consulta pública sin token Sanctum
        $response = $this->getJson("/api/v1/public/widget/{$widget->widget_key}/config");

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.title', 'Atención al Cliente')
            ->assertJsonPath('data.primary_color', '#E11D48')
            ->assertJsonPath('data.company_name', 'Empresa Widgets S.A.');

        // Verificar que no se filtran datos internos
        $this->assertArrayNotHasKey('tenant_id', $response->json('data'));
    }

    public function test_inactive_widget_rejects_public_requests(): void
    {
        $widget = WebWidget::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Chat Desactivado',
            'is_active' => false,
        ]);

        $response = $this->getJson("/api/v1/public/widget/{$widget->widget_key}/config");
        $response->assertForbidden();
    }

    public function test_origin_domain_validation(): void
    {
        $widget = WebWidget::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Chat Restringido',
            'allowed_domains' => ['tienda-oficial.com'],
            'is_active' => true,
        ]);

        // Origen válido
        $validResponse = $this->withHeaders([
            'Origin' => 'https://tienda-oficial.com',
        ])->getJson("/api/v1/public/widget/{$widget->widget_key}/config");
        $validResponse->assertStatus(200);

        // Origen no autorizado
        $invalidResponse = $this->withHeaders([
            'Origin' => 'https://sitio-malicioso.com',
        ])->getJson("/api/v1/public/widget/{$widget->widget_key}/config");
        $invalidResponse->assertForbidden();
    }

    public function test_visitor_can_initiate_session_and_send_message(): void
    {
        $widget = WebWidget::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Chat Ventas',
            'is_active' => true,
        ]);

        // Iniciar sesión
        $initResponse = $this->postJson("/api/v1/public/widget/{$widget->widget_key}/init");
        $initResponse->assertStatus(200)
            ->assertJsonPath('success', true);

        $sessionToken = $initResponse->json('data.session_token');
        $this->assertNotEmpty($sessionToken);

        // Enviar mensaje
        $msgResponse = $this->postJson("/api/v1/public/widget/{$widget->widget_key}/message", [
            'session_token' => $sessionToken,
            'message' => '¿Tienen existencias del producto X?',
            'visitor_name' => 'Carlos Mendoza',
            'visitor_email' => 'cmendoza@empresa.com',
            'visitor_phone' => '+502 4433-2211',
        ]);

        $msgResponse->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.visitor_message.message', '¿Tienen existencias del producto X?');

        $this->assertDatabaseHas('web_widget_messages', [
            'sender_type' => 'visitor',
            'message' => '¿Tienen existencias del producto X?',
        ]);

        // Verificar respuesta automática
        $this->assertDatabaseHas('web_widget_messages', [
            'sender_type' => 'bot',
        ]);
    }

    public function test_visitor_message_automatically_creates_lead_in_crm(): void
    {
        $widget = WebWidget::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Chat Leads',
            'is_active' => true,
        ]);

        $initResponse = $this->postJson("/api/v1/public/widget/{$widget->widget_key}/init");
        $sessionToken = $initResponse->json('data.session_token');

        $this->postJson("/api/v1/public/widget/{$widget->widget_key}/message", [
            'session_token' => $sessionToken,
            'message' => 'Solicito cotización de 10 unidades',
            'visitor_name' => 'Ing. Fernando Ruiz',
            'visitor_email' => 'fruiz@corporacion.gt',
            'visitor_phone' => '+502 5555-9988',
        ]);

        // Verificar que se creó el Lead automáticamente en la tabla leads del CRM
        $this->assertDatabaseHas('leads', [
            'tenant_id' => $this->tenant->id,
            'email' => 'fruiz@corporacion.gt',
            'source' => 'web_widget',
        ]);
    }

    public function test_multi_tenant_widget_isolation(): void
    {
        $otherTenant = Tenant::create([
            'slug' => 'otra-empresa',
            'commercial_name' => 'Otra Empresa S.A.',
            'tax_id' => '99887766-5',
            'status' => 'active',
            'currency' => 'GTQ',
            'timezone' => 'America/Guatemala',
        ]);

        $widget1 = WebWidget::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Widget de Tenant 1',
            'is_active' => true,
        ]);

        $widget2 = WebWidget::create([
            'tenant_id' => $otherTenant->id,
            'name' => 'Widget de Tenant 2',
            'is_active' => true,
        ]);

        // Tenant 1 solo debe listar widget1
        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->getJson('/api/v1/widgets');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Widget de Tenant 1');
    }

    public function test_public_widget_script_endpoint_serves_javascript(): void
    {
        $response = $this->get('/api/v1/widget.js');

        $response->assertStatus(200)
            ->assertHeader('Content-Type', 'application/javascript');

        $this->assertStringContainsString('xcrm-widget-root', $response->getContent());
    }
}

