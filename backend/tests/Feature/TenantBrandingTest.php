<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TenantBrandingTest extends TestCase
{
    use RefreshDatabase;

    protected Tenant $tenant;
    protected User $user;
    protected Branch $branch;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');

        $this->tenant = Tenant::create([
            'slug' => 'empresa-demo',
            'commercial_name' => 'Empresa Demo S.A.',
            'legal_name' => 'Empresa Demostrativa de Guatemala S.A.',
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
            'name' => 'Director de Marca',
            'email' => 'branding@empresa-demo.com',
        ]);

        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenant->id,
            'user_id' => $this->user->id,
            'branch_id' => $this->branch->id,
            'status' => 'active',
        ]);

        Sanctum::actingAs($this->user);
    }

    public function test_tenant_can_retrieve_default_branding(): void
    {
        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->getJson('/api/v1/branding');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.primary_color', '#2B7BFF')
            ->assertJsonPath('data.secondary_color', '#0A1024')
            ->assertJsonPath('data.theme_mode', 'light')
            ->assertJsonPath('data.font_family', 'Inter, sans-serif');
    }

    public function test_tenant_can_update_branding_colors_and_theme(): void
    {
        $payload = [
            'primary_color' => '#E11D48',
            'secondary_color' => '#1E293B',
            'accent_color' => '#10B981',
            'sidebar_color' => '#0F172A',
            'theme_mode' => 'dark',
            'font_family' => 'Poppins, sans-serif',
            'invoice_footer_text' => 'Gracias por su preferencia.',
            'quote_disclaimer' => 'Precios válidos por 15 días hábiles.',
        ];

        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->putJson('/api/v1/branding', $payload);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.primary_color', '#E11D48')
            ->assertJsonPath('data.theme_mode', 'dark')
            ->assertJsonPath('data.font_family', 'Poppins, sans-serif')
            ->assertJsonPath('data.invoice_footer_text', 'Gracias por su preferencia.');

        $this->assertDatabaseHas('tenant_branding', [
            'tenant_id' => $this->tenant->id,
            'primary_color' => '#E11D48',
            'theme_mode' => 'dark',
        ]);
    }

    public function test_tenant_cannot_set_invalid_hex_colors(): void
    {
        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->putJson('/api/v1/branding', [
            'primary_color' => 'blue; drop table users',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['primary_color']);
    }

    public function test_tenant_can_upload_branding_logo(): void
    {
        $file = UploadedFile::fake()->image('corporative_logo.png', 400, 150);

        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->postJson('/api/v1/branding/assets', [
            'asset_type' => 'logo',
            'file' => $file,
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('tenant_branding_assets', [
            'tenant_id' => $this->tenant->id,
            'asset_type' => 'logo',
            'file_name' => 'corporative_logo.png',
        ]);

        $this->assertDatabaseHas('tenant_branding', [
            'tenant_id' => $this->tenant->id,
        ]);
    }

    public function test_malicious_svg_upload_is_rejected(): void
    {
        $maliciousSvg = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert("XSS")</script><circle cx="50" cy="50" r="40"/></svg>';
        $file = UploadedFile::fake()->createWithContent('malicious.svg', $maliciousSvg);

        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->postJson('/api/v1/branding/assets', [
            'asset_type' => 'logo',
            'file' => $file,
        ]);

        // Debe fallar y rechazar el SVG con script
        $response->assertStatus(500);
    }

    public function test_tenant_can_reset_branding_to_default(): void
    {
        // Personalizar primero
        $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->putJson('/api/v1/branding', [
            'primary_color' => '#8B5CF6',
            'theme_mode' => 'dark',
        ]);

        // Resetear
        $response = $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->postJson('/api/v1/branding/reset');

        $response->assertStatus(200)
            ->assertJsonPath('data.primary_color', '#2B7BFF')
            ->assertJsonPath('data.theme_mode', 'light');
    }

    public function test_multi_tenant_branding_isolation(): void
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

        // Tenant 1 personaliza a color verde
        $this->withHeaders([
            'X-Tenant-ID' => $this->tenant->id,
        ])->putJson('/api/v1/branding', [
            'primary_color' => '#10B981',
        ]);

        // Consultar branding de Tenant 2 con usuario de Tenant 2
        $otherUser = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $otherTenant->id,
            'user_id' => $otherUser->id,
            'status' => 'active',
        ]);

        Sanctum::actingAs($otherUser);

        $response = $this->withHeaders([
            'X-Tenant-ID' => $otherTenant->id,
        ])->getJson('/api/v1/branding');

        $response->assertStatus(200)
            ->assertJsonPath('data.primary_color', '#2B7BFF'); // Tenant 2 conserva su valor por defecto
    }

    public function test_public_branding_endpoint_returns_sanitized_brand_tokens(): void
    {
        // Sin autenticación (ruta pública por slug)
        $response = $this->getJson("/api/v1/branding/public/{$this->tenant->slug}");

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.commercial_name', 'Empresa Demo S.A.')
            ->assertJsonPath('data.primary_color', '#2B7BFF');
    }
}

