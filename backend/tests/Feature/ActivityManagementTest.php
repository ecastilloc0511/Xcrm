<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Crm\Models\Activity;
use App\Modules\Crm\Models\Customer;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ActivityManagementTest extends TestCase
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

        // Tenant A
        $this->tenantA = Tenant::create([
            'slug' => 'empresa-a',
            'commercial_name' => 'Empresa Alfa S.A.',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Central Alfa',
            'code' => 'ALFA-01',
            'is_main' => true,
        ]);
        $this->userA = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'branch_id' => $branchA->id,
            'status' => 'active',
        ]);

        // Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-b',
            'commercial_name' => 'Empresa Beta S.A.',
            'status' => 'active',
            'currency' => 'USD',
        ]);
        $branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'name' => 'Central Beta',
            'code' => 'BETA-01',
            'is_main' => true,
        ]);
        $this->userB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'branch_id' => $branchB->id,
            'status' => 'active',
        ]);

        $moduleManager = new ModuleManager();
        $moduleManager->activateModule($this->tenantA, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantA, 'CRM_ACTIVITIES');

        $moduleManager->activateModule($this->tenantB, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantB, 'CRM_ACTIVITIES');

        $this->customerA = Customer::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLI-A-1',
            'name' => 'Cliente Alfa',
            'type' => 'company',
            'status' => 'active',
        ]);

        $this->customerB = Customer::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'CLI-B-1',
            'name' => 'Cliente Beta',
            'type' => 'company',
            'status' => 'active',
        ]);
    }

    public function test_user_can_create_and_list_activities_in_their_tenant(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/crm/activities', [
                'type' => 'meeting',
                'subject' => 'Reunión de demostración técnica',
                'description' => 'Presentar módulo FEL y control de inventarios.',
                'due_date' => now()->addDays(2)->toDateTimeString(),
                'priority' => 'high',
                'customer_id' => $this->customerA->id,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.type', 'meeting')
            ->assertJsonPath('data.subject', 'Reunión de demostración técnica')
            ->assertJsonPath('data.priority', 'high')
            ->assertJsonPath('data.status', 'pending');

        $list = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/crm/activities');

        $list->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.subject', 'Reunión de demostración técnica');
    }

    public function test_strict_zero_leak_cannot_view_or_modify_activity_from_other_tenant(): void
    {
        $activityB = Activity::create([
            'tenant_id' => $this->tenantB->id,
            'type' => 'call',
            'subject' => 'Llamada Confidencial Beta',
            'customer_id' => $this->customerB->id,
            'status' => 'pending',
            'priority' => 'urgent',
        ]);

        $viewResponse = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson("/api/v1/crm/activities/{$activityB->id}");

        $viewResponse->assertNotFound();

        $updateResponse = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->putJson("/api/v1/crm/activities/{$activityB->id}", [
                'subject' => 'Hack Attempt',
            ]);

        $updateResponse->assertNotFound();
    }

    public function test_cannot_link_customer_from_another_tenant(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/crm/activities', [
                'type' => 'call',
                'subject' => 'Intento Cross-Tenant',
                'customer_id' => $this->customerB->id, // Cliente de Tenant B!
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['customer_id']);
    }

    public function test_can_mark_activity_as_completed(): void
    {
        $activity = Activity::create([
            'tenant_id' => $this->tenantA->id,
            'type' => 'task',
            'subject' => 'Enviar cotización formal',
            'customer_id' => $this->customerA->id,
            'status' => 'pending',
        ]);

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson("/api/v1/crm/activities/{$activity->id}/complete", [
                'result' => 'Cotización enviada por correo electrónico.',
            ]);

        $response->assertOk()
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.result', 'Cotización enviada por correo electrónico.');

        $this->assertDatabaseHas('activities', [
            'id' => $activity->id,
            'status' => 'completed',
        ]);
    }

    public function test_activity_endpoints_are_gated_by_crm_activities_module(): void
    {
        $moduleManager = new ModuleManager();
        $moduleManager->deactivateModule($this->tenantA, 'CRM_ACTIVITIES');

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/crm/activities');

        $response->assertStatus(403)
            ->assertJsonPath('error.code', 'MODULE_NOT_ACTIVE');
    }
}

