<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Plan;
use App\Core\Models\Subscription;
use App\Core\Models\SubscriptionEvent;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\SubscriptionManager;
use App\Models\User;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SubscriptionManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private SubscriptionManager $subscriptionManager;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        $this->subscriptionManager = app(SubscriptionManager::class);

        // Tenant A: Con Plan Starter (1 sucursal, 3 usuarios)
        $this->tenantA = Tenant::create([
            'slug' => 'empresa-starter',
            'commercial_name' => 'Empresa Starter S.A.',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Oficina Central Starter',
            'code' => 'START-01',
            'is_main' => true,
        ]);
        $this->userA = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'branch_id' => $branchA->id,
            'status' => 'active',
            'is_owner' => true,
        ]);

        Subscription::create([
            'tenant_id' => $this->tenantA->id,
            'plan_id' => 'starter',
            'billing_cycle' => 'monthly',
            'status' => 'active',
            'amount' => 299.0000,
            'currency' => 'GTQ',
            'starts_at' => now(),
            'renews_at' => now()->addMonth(),
        ]);

        // Tenant B: Con Plan Pro (3 sucursales, 10 usuarios)
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-pro',
            'commercial_name' => 'Empresa Pro Corp.',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'name' => 'Oficina Central Pro',
            'code' => 'PRO-01',
            'is_main' => true,
        ]);
        $this->userB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'branch_id' => $branchB->id,
            'status' => 'active',
            'is_owner' => true,
        ]);

        Subscription::create([
            'tenant_id' => $this->tenantB->id,
            'plan_id' => 'pro',
            'billing_cycle' => 'annual',
            'status' => 'active',
            'amount' => 6990.0000,
            'currency' => 'GTQ',
            'starts_at' => now(),
            'renews_at' => now()->addYear(),
        ]);
    }

    public function test_tenant_can_view_current_subscription_and_usage_metrics(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->getJson('/api/v1/subscriptions/current');

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.plan.id', 'starter');
        $response->assertJsonPath('data.plan.status', 'active');
        $response->assertJsonPath('data.quotas.branches.current', 1);
        $response->assertJsonPath('data.quotas.branches.max', 1);
        $response->assertJsonPath('data.quotas.branches.percentage', 100);
        $response->assertJsonPath('data.quotas.users.current', 1);
        $response->assertJsonPath('data.quotas.users.max', 3);
    }

    public function test_quota_enforcement_blocks_adding_branches_beyond_plan_limit(): void
    {
        // Tenant A ya tiene 1 sucursal y su plan Starter permite máximo 1.
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/branches', [
                'name' => 'Segunda Sucursal Prohibida',
                'code' => 'START-02',
            ]);

        // Debe ser rechazado con 403 y PLAN_LIMIT_REACHED
        $response->assertForbidden();
        $response->assertJsonPath('error.code', 'PLAN_LIMIT_REACHED');

        $this->assertDatabaseCount('branches', 2); // 1 de A + 1 de B
    }

    public function test_plan_upgrade_updates_subscription_expands_quotas_and_activates_included_modules(): void
    {
        // Tenant A hace upgrade a Pro
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/subscriptions/change-plan', [
                'plan_id' => 'pro',
                'billing_cycle' => 'monthly',
            ]);

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.plan_id', 'pro');
        $response->assertJsonPath('data.amount', 699);

        // Ahora Tenant A puede crear su segunda sucursal sin bloqueo de cuota
        $branchResponse = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/branches', [
                'name' => 'Sucursal Zona 4 Autorizada',
                'code' => 'START-02',
            ]);

        $branchResponse->assertCreated();
        $this->assertDatabaseHas('branches', [
            'tenant_id' => $this->tenantA->id,
            'code' => 'START-02',
        ]);

        // Se registró el evento de auditoría de suscripción
        $this->assertDatabaseHas('subscription_events', [
            'tenant_id' => $this->tenantA->id,
            'event_type' => 'plan_upgraded',
        ]);
    }

    public function test_subscription_events_are_isolated_strictly_per_tenant(): void
    {
        // Crear evento en Tenant A
        $subA = Subscription::where('tenant_id', $this->tenantA->id)->first();
        SubscriptionEvent::create([
            'tenant_id' => $this->tenantA->id,
            'subscription_id' => $subA->id,
            'event_type' => 'plan_upgraded',
            'payload' => ['note' => 'Confidencial Alfa'],
        ]);

        // Verificar consulta filtrada por scope de tenant
        $eventsA = SubscriptionEvent::where('tenant_id', $this->tenantA->id)->get();
        $eventsB = SubscriptionEvent::where('tenant_id', $this->tenantB->id)->get();

        $this->assertCount(1, $eventsA);
        $this->assertCount(0, $eventsB);
    }

    public function test_tenant_can_cancel_subscription(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/subscriptions/cancel');

        $response->assertOk();
        $response->assertJsonPath('data.status', 'cancelled');

        $this->assertDatabaseHas('subscriptions', [
            'tenant_id' => $this->tenantA->id,
            'status' => 'cancelled',
        ]);
    }
}

