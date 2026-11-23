<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Models\User;
use Database\Seeders\NotificationTemplateSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NotificationTemplateTest extends TestCase
{
    use RefreshDatabase;

    protected Tenant $tenant;
    protected User $user;
    protected Branch $branch;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();

        // Seed system default templates
        $this->seed(NotificationTemplateSeeder::class);

        $this->tenant = Tenant::create([
            'slug' => 'empresa-test',
            'commercial_name' => 'Empresa Test S.A.',
            'legal_name' => 'Empresa Test de Guatemala S.A.',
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
            'name' => 'Administrador de Plantillas',
            'email' => 'admin@empresa-test.com',
        ]);

        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenant->id,
            'user_id' => $this->user->id,
            'branch_id' => $this->branch->id,
            'status' => 'active',
        ]);

        Sanctum::actingAs($this->user);
    }

    public function test_tenant_can_list_system_templates(): void
    {
        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->getJson('/api/v1/templates');

        $response->assertStatus(200)
            ->assertJsonPath('success', true);

        $codes = collect($response->json('data'))->pluck('code')->all();
        $this->assertContains('welcome', $codes);
        $this->assertContains('quote_generated', $codes);
        $this->assertContains('invoice_created', $codes);
        $this->assertContains('appointment_reminder', $codes);
    }

    public function test_tenant_can_filter_templates_by_channel(): void
    {
        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->getJson('/api/v1/templates?channel=whatsapp');

        $response->assertStatus(200);
        $data = $response->json('data');

        $this->assertNotEmpty($data);
        foreach ($data as $template) {
            $this->assertEquals('whatsapp', $template['channel']);
        }
    }

    public function test_tenant_can_preview_template_with_sample_variables_and_branding(): void
    {
        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->postJson('/api/v1/templates/quote_generated/preview', [
            'channel' => 'email',
            'variables' => [
                'customer_name' => 'Licenciado Roberto Gómez',
                'amount' => 'Q 12,500.00',
            ],
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.template_code', 'quote_generated');

        $bodyHtml = $response->json('data.body_html');
        $this->assertStringContainsString('Licenciado Roberto Gómez', $bodyHtml);
        $this->assertStringContainsString('Q 12,500.00', $bodyHtml);
        $this->assertStringContainsString('Empresa Test S.A.', $bodyHtml);
    }

    public function test_tenant_can_customize_template(): void
    {
        $customSubject = 'Su cotización exclusiva de {{company_name}}';
        $customHtml = '<p>Estimado {{customer_name}}, adjunto su cotización {{quote_code}} por {{amount}}.</p>';

        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->putJson('/api/v1/templates/quote_generated', [
            'channel' => 'email',
            'subject' => $customSubject,
            'body_html' => $customHtml,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.is_customized', true)
            ->assertJsonPath('data.subject', $customSubject);

        $this->assertDatabaseHas('notification_templates', [
            'tenant_id' => $this->tenant->id,
            'code' => 'quote_generated',
            'channel' => 'email',
            'subject' => $customSubject,
        ]);
    }

    public function test_multi_tenant_template_isolation(): void
    {
        $otherTenant = Tenant::create([
            'slug' => 'otra-empresa',
            'commercial_name' => 'Otra Empresa S.A.',
            'legal_name' => 'Otra Empresa S.A.',
            'tax_id' => '99887766-5',
            'status' => 'active',
            'currency' => 'GTQ',
            'timezone' => 'America/Guatemala',
        ]);

        // Tenant 1 personaliza la plantilla
        $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->putJson('/api/v1/templates/welcome', [
            'channel' => 'email',
            'subject' => '¡Exclusivo Tenant 1!',
            'body_html' => '<p>Bienvenido exclusivo de Tenant 1</p>',
        ]);

        // Usuario de Tenant 2 consulta la plantilla
        $otherUser = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $otherTenant->id,
            'user_id' => $otherUser->id,
            'status' => 'active',
        ]);

        Sanctum::actingAs($otherUser);

        $response = $this->withHeaders([
            'X-Tenant-ID' => $otherTenant->id,
        ])->getJson('/api/v1/templates/welcome?channel=email');

        $response->assertStatus(200)
            ->assertJsonPath('data.is_customized', false)
            ->assertJsonPath('data.subject', '¡Bienvenido a {{company_name}}! Estamos a su servicio');
    }

    public function test_malicious_script_is_stripped_from_custom_html(): void
    {
        $xssHtml = '<script>alert("XSS")</script><p>Bienvenido {{customer_name}}</p>';

        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->putJson('/api/v1/templates/welcome', [
            'channel' => 'email',
            'body_html' => $xssHtml,
        ]);

        $response->assertStatus(200);
        $savedHtml = $response->json('data.body_html');

        $this->assertStringNotContainsString('<script>', $savedHtml);
        $this->assertStringContainsString('Bienvenido {{customer_name}}', $savedHtml);
    }

    public function test_tenant_can_reset_customized_template_to_system_default(): void
    {
        // Personalizar primero
        $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->putJson('/api/v1/templates/quote_generated', [
            'channel' => 'email',
            'subject' => 'Modificado',
            'body_html' => '<p>Modificado</p>',
        ]);

        // Resetear
        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->postJson('/api/v1/templates/quote_generated/reset', [
            'channel' => 'email',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.is_customized', false)
            ->assertJsonPath('data.subject', 'Cotización {{quote_code}} emitida por {{company_name}}');
    }

    public function test_tenant_can_send_test_notification_and_logs_dispatch(): void
    {
        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->postJson('/api/v1/templates/welcome/send-test', [
            'channel' => 'email',
            'recipient' => 'test@clientecrm.com',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.recipient', 'test@clientecrm.com')
            ->assertJsonPath('data.status', 'sent');

        $this->assertDatabaseHas('notification_dispatches', [
            'tenant_id' => $this->tenant->id,
            'template_code' => 'welcome',
            'recipient' => 'test@clientecrm.com',
            'status' => 'sent',
        ]);
    }
}

