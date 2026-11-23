<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Comms\Models\WhatsAppConversation;
use App\Modules\Comms\Models\WhatsAppMessage;
use App\Modules\Comms\Models\WhatsAppTemplate;
use App\Modules\Crm\Models\Customer;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WhatsAppCommsTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Customer $customerA;
    private Customer $customerB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        // Tenant A
        $this->tenantA = Tenant::create([
            'slug' => 'empresa-whatsapp-a',
            'commercial_name' => 'Empresa WhatsApp A',
            'legal_name' => 'Empresa WhatsApp A S.A.',
            'tax_id' => '11223344-5',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        Branch::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'BOD-WA-A',
            'name' => 'Sede A',
            'is_main' => true,
        ]);
        $this->userA = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'role_id' => 1,
            'status' => 'active',
        ]);
        $this->customerA = Customer::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLI-WA-A',
            'name' => 'Cliente A WhatsApp',
            'tax_id' => '99887766-1',
            'phone' => '+50255551111',
            'status' => 'active',
        ]);

        // Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-whatsapp-b',
            'commercial_name' => 'Empresa WhatsApp B',
            'legal_name' => 'Empresa WhatsApp B S.A.',
            'tax_id' => '55667788-9',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        Branch::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'BOD-WA-B',
            'name' => 'Sede B',
            'is_main' => true,
        ]);
        $this->userB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'role_id' => 1,
            'status' => 'active',
        ]);
        $this->customerB = Customer::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'CLI-WA-B',
            'name' => 'Cliente B WhatsApp',
            'tax_id' => '44332211-0',
            'phone' => '+50255552222',
            'status' => 'active',
        ]);

        // Activate CRM_CLIENTS and WHATSAPP for Tenant A
        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantA, 'WHATSAPP');
    }

    public function test_can_send_direct_message_and_creates_conversation(): void
    {
        $response = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/comms/whatsapp/send', [
                'phone' => '+502 5555-1111',
                'customer_id' => $this->customerA->id,
                'body' => 'Hola, le saludamos de XPERTS CRM para dar seguimiento a su solicitud.',
            ]);

        $response->assertStatus(201);
        $this->assertEquals('outbound', $response->json('data.direction'));
        $this->assertEquals('sent', $response->json('data.status'));

        // Assert Conversation created
        $this->assertDatabaseHas('whatsapp_conversations', [
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->customerA->id,
            'contact_phone' => '+50255551111',
        ]);

        // Assert Message created
        $this->assertDatabaseHas('whatsapp_messages', [
            'tenant_id' => $this->tenantA->id,
            'direction' => 'outbound',
            'body' => 'Hola, le saludamos de XPERTS CRM para dar seguimiento a su solicitud.',
        ]);

        // List conversations
        $listResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->getJson('/api/v1/comms/whatsapp/conversations');

        $listResponse->assertStatus(200);
        $this->assertCount(1, $listResponse->json('data'));
    }

    public function test_can_send_template_message_with_params(): void
    {
        $template = WhatsAppTemplate::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'aviso_cotizacion',
            'category' => 'utility',
            'language' => 'es',
            'body_text' => 'Estimado {{1}}, su cotización número {{2}} ha sido generada exitosamente.',
            'status' => 'APPROVED',
        ]);

        $response = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/comms/whatsapp/send-template', [
                'phone' => '+50255551111',
                'template_id' => $template->id,
                'customer_id' => $this->customerA->id,
                'params' => [
                    'Carlos Pérez',
                    'COT-2026-0042',
                ],
            ]);

        $response->assertStatus(201);
        $this->assertEquals('template', $response->json('data.message_type'));
        $this->assertEquals(
            'Estimado Carlos Pérez, su cotización número COT-2026-0042 ha sido generada exitosamente.',
            $response->json('data.body')
        );
    }

    public function test_tenant_isolation_zero_leak_on_whatsapp(): void
    {
        // Tenant A creates conversation and messages
        $convA = WhatsAppConversation::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->customerA->id,
            'contact_phone' => '+50255551111',
            'contact_name' => 'Cliente Confidencial A',
        ]);
        $msgA = WhatsAppMessage::create([
            'tenant_id' => $this->tenantA->id,
            'conversation_id' => $convA->id,
            'direction' => 'outbound',
            'body' => 'Información comercial privada de Empresa A',
        ]);

        // Activate WHATSAPP for Tenant B
        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantB, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantB, 'WHATSAPP');

        // Tenant B attempts to read Tenant A's messages -> 404 Not Found (Zero-Leak)
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson("/api/v1/comms/whatsapp/conversations/{$convA->id}/messages")
            ->assertStatus(404);

        // Tenant B lists conversations -> receives 0 conversations
        $listB = $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson('/api/v1/comms/whatsapp/conversations');

        $listB->assertStatus(200);
        $this->assertCount(0, $listB->json('data'));

        // Tenant B attempts to send message referencing Customer A -> 422 Unprocessable (Foreign Tenant IDOR blocked)
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->postJson('/api/v1/comms/whatsapp/send', [
                'phone' => '+50255552222',
                'customer_id' => $this->customerA->id, // belongs to Tenant A!
                'body' => 'Ataque IDOR intentando vincular cliente ajeno',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['customer_id']);
    }

    public function test_whatsapp_routes_blocked_when_module_inactive(): void
    {
        // Tenant B has NOT activated WHATSAPP
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson('/api/v1/comms/whatsapp/conversations')
            ->assertStatus(403)
            ->assertJson([
                'error' => [
                    'code' => 'MODULE_NOT_ACTIVE',
                ],
            ]);
    }

    public function test_simulate_inbound_message_updates_unread_count(): void
    {
        $response = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/comms/whatsapp/simulate-inbound', [
                'phone' => '+502 5555-1111',
                'contact_name' => 'Cliente A WhatsApp',
                'body' => 'Buenas tardes, deseo confirmar la recepción de la cotización.',
            ]);

        $response->assertStatus(201);
        $this->assertEquals('inbound', $response->json('data.direction'));

        $conversation = WhatsAppConversation::where('contact_phone', '+50255551111')
            ->where('tenant_id', $this->tenantA->id)
            ->first();

        $this->assertNotNull($conversation);
        $this->assertEquals(1, $conversation->unread_count);
        $this->assertEquals('Buenas tardes, deseo confirmar la recepción de la cotización.', $conversation->last_message_preview);
    }
}
