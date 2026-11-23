<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TenantIsolationTest extends TestCase
{
    use RefreshDatabase;

    protected Tenant $tenantA;
    protected Tenant $tenantB;
    protected User $userA;
    protected User $userB;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Crear Tenant A y Usuario A
        $this->tenantA = Tenant::create([
            'slug' => 'empresa-a',
            'commercial_name' => 'Empresa Alfa S.A.',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);

        $this->userA = User::create([
            'name' => 'Usuario Alfa',
            'email' => 'alfa@empresa.com',
            'password' => bcrypt('password123'),
        ]);

        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'status' => 'active',
        ]);

        // 2. Crear Tenant B y Usuario B
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-b',
            'commercial_name' => 'Empresa Beta S.A.',
            'status' => 'active',
            'currency' => 'USD',
        ]);

        $this->userB = User::create([
            'name' => 'Usuario Beta',
            'email' => 'beta@empresa.com',
            'password' => bcrypt('password123'),
        ]);

        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'status' => 'active',
        ]);
    }

    public function test_tenant_can_only_view_their_own_branches(): void
    {
        // Crear sucursales en cada tenant
        $branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'SUC-ALFA',
            'name' => 'Sucursal Central Alfa',
            'status' => 'active',
        ]);

        $branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'SUC-BETA',
            'name' => 'Sucursal Central Beta',
            'status' => 'active',
        ]);

        // Usuario Alfa consulta con Tenant Alfa
        $responseA = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/branches');

        $responseA->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'SUC-ALFA')
            ->assertJsonMissing(['code' => 'SUC-BETA']);

        // Usuario Beta consulta con Tenant Beta
        $responseB = $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->getJson('/api/v1/branches');

        $responseB->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'SUC-BETA')
            ->assertJsonMissing(['code' => 'SUC-ALFA']);
    }

    public function test_user_cannot_access_tenant_they_do_not_belong_to(): void
    {
        // Usuario Alfa intenta acceder haciéndose pasar por Tenant Beta
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->getJson('/api/v1/branches');

        $response->assertStatus(403)
            ->assertJsonPath('error.code', 'NOT_A_TENANT_MEMBER');
    }

    public function test_branch_creation_is_automatically_scoped_to_current_tenant(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/branches', [
                'code' => 'SUC-NEW-01',
                'name' => 'Nueva Sucursal Alfa',
                'address' => 'Zona 10, Ciudad de Guatemala',
                'is_main' => true,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.code', 'SUC-NEW-01')
            ->assertJsonPath('data.tenant_id', $this->tenantA->id);

        $this->assertDatabaseHas('branches', [
            'tenant_id' => $this->tenantA->id,
            'code' => 'SUC-NEW-01',
        ]);
    }

    public function test_same_branch_code_allowed_in_different_tenants_but_unique_within_same_tenant(): void
    {
        // 1. Crear SUC-MAIN en Tenant A
        $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/branches', [
                'code' => 'SUC-MAIN',
                'name' => 'Principal Alfa',
            ])->assertStatus(201);

        // 2. Crear SUC-MAIN en Tenant B (debe ser permitido porque es otro tenant)
        $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->postJson('/api/v1/branches', [
                'code' => 'SUC-MAIN',
                'name' => 'Principal Beta',
            ])->assertStatus(201);

        // 3. Intentar duplicar SUC-MAIN en Tenant A (debe fallar con 422)
        $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/branches', [
                'code' => 'SUC-MAIN',
                'name' => 'Duplicado Alfa',
            ])->assertStatus(422)
            ->assertJsonValidationErrors(['code']);
    }
}

