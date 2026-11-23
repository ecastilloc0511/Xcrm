<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Plan;
use App\Core\Models\Subscription;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Models\User;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PlatformAdminSecurityTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;
    private User $regularUser;
    private User $superadminUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        $this->tenant = Tenant::create([
            'slug' => 'empresa-test',
            'commercial_name' => 'Empresa Test S.A.',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);

        $branch = Branch::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Sucursal Central',
            'code' => 'CENTRAL-01',
            'is_main' => true,
        ]);

        // Usuario normal (dueño de su empresa, pero NO superadmin de plataforma)
        $this->regularUser = User::factory()->create([
            'is_superadmin' => false,
        ]);

        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenant->id,
            'user_id' => $this->regularUser->id,
            'branch_id' => $branch->id,
            'status' => 'active',
            'is_owner' => true,
        ]);

        // Usuario Superadministrador de plataforma
        $this->superadminUser = User::factory()->create([
            'is_superadmin' => true,
        ]);

        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenant->id,
            'user_id' => $this->superadminUser->id,
            'branch_id' => $branch->id,
            'status' => 'active',
            'is_owner' => false,
        ]);

        Subscription::create([
            'tenant_id' => $this->tenant->id,
            'plan_id' => 'pro',
            'status' => 'active',
            'starts_at' => now(),
        ]);
    }

    public function test_regular_tenant_user_cannot_access_platform_admin_packages(): void
    {
        $response = $this->actingAs($this->regularUser)
            ->withHeader('X-Tenant-ID', $this->tenant->slug)
            ->getJson('/api/v1/admin/packages');

        $response->assertForbidden();
        $response->assertJsonPath('error.code', 'PLATFORM_ACCESS_DENIED');
    }

    public function test_regular_tenant_user_cannot_update_global_package_price(): void
    {
        $plan = Plan::first();

        $response = $this->actingAs($this->regularUser)
            ->withHeader('X-Tenant-ID', $this->tenant->slug)
            ->putJson("/api/v1/admin/packages/{$plan->id}", [
                'price_monthly' => 1.00,
                'price_annual' => 10.00,
            ]);

        $response->assertForbidden();
        $response->assertJsonPath('error.code', 'PLATFORM_ACCESS_DENIED');
    }

    public function test_platform_superadmin_can_access_and_update_package_price(): void
    {
        $plan = Plan::first();

        $response = $this->actingAs($this->superadminUser)
            ->withHeader('X-Tenant-ID', $this->tenant->slug)
            ->putJson("/api/v1/admin/packages/{$plan->id}", [
                'price_monthly' => 399.00,
                'price_annual' => 3990.00,
            ]);

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $this->assertEquals(399.00, (float)$plan->fresh()->price_monthly);
    }

    public function test_unauthenticated_request_is_rejected(): void
    {
        $response = $this->getJson('/api/v1/admin/packages');
        $response->assertUnauthorized();
    }
}
