<?php

namespace Tests\Feature;

use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_login_with_valid_credentials(): void
    {
        $tenant = Tenant::create([
            'slug' => 'empresa-test',
            'commercial_name' => 'Empresa Test',
            'status' => 'active',
        ]);

        $user = User::create([
            'name' => 'Carlos López',
            'email' => 'carlos@test.com',
            'password' => bcrypt('secret1234'),
        ]);

        $this->createAuthorizedMembership([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'status' => 'active',
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'carlos@test.com',
            'password' => 'secret1234',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'data' => [
                    'token',
                    'token_type',
                    'user' => [
                        'id',
                        'name',
                        'email',
                        'available_tenants',
                    ]
                ]
            ]);
    }

    public function test_user_cannot_login_with_invalid_password(): void
    {
        User::create([
            'name' => 'Carlos López',
            'email' => 'carlos@test.com',
            'password' => bcrypt('secret1234'),
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'carlos@test.com',
            'password' => 'wrongpassword',
        ]);

        $response->assertStatus(401)
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'INVALID_CREDENTIALS');
    }

    public function test_authenticated_user_can_get_profile_under_tenant_context(): void
    {
        $tenant = Tenant::create([
            'slug' => 'mi-empresa',
            'commercial_name' => 'Mi Empresa S.A.',
            'status' => 'active',
        ]);

        $user = User::create([
            'name' => 'Ana Gómez',
            'email' => 'ana@miempresa.com',
            'password' => bcrypt('secret1234'),
        ]);

        $this->createAuthorizedMembership([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'status' => 'active',
        ]);

        $response = $this->actingAs($user)
            ->withHeader('X-Tenant-ID', $tenant->id)
            ->getJson('/api/v1/auth/me');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Ana Gómez')
            ->assertJsonPath('data.current_tenant.slug', 'mi-empresa');
    }
}

