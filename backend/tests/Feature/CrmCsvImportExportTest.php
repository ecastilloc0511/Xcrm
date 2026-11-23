<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Subscription;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use App\Modules\Crm\Models\Lead;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class CrmCsvImportExportTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        $this->tenant = Tenant::create([
            'slug' => 'empresa-csv-test',
            'commercial_name' => 'Comercializadora CSV S.A.',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);

        $branch = Branch::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Sucursal CSV',
            'code' => 'CSV-01',
            'is_main' => true,
        ]);

        $this->user = User::factory()->create();

        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenant->id,
            'user_id' => $this->user->id,
            'branch_id' => $branch->id,
            'status' => 'active',
            'is_owner' => true,
        ]);

        Subscription::create([
            'tenant_id' => $this->tenant->id,
            'plan_id' => 'enterprise',
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenant, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenant, 'CRM_LEADS');
    }

    public function test_can_preview_csv_file(): void
    {
        $csvContent = "Nombre,NIT,Correo,Telefono\nDistribuidora Alfa,1234567-8,alfa@test.gt,55551111\nFerreteria Beta,8765432-1,beta@test.gt,55552222\n";
        $file = UploadedFile::fake()->createWithContent('clientes.csv', $csvContent);

        $response = $this->actingAs($this->user)
            ->withHeader('X-Tenant-ID', $this->tenant->slug)
            ->postJson('/api/v1/crm/customers/import/preview', [
                'file' => $file,
            ]);

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.headers', ['Nombre', 'NIT', 'Correo', 'Telefono']);
        $response->assertJsonCount(2, 'data.sample_rows');
    }

    public function test_can_import_customers_and_skip_duplicates(): void
    {
        // Crear cliente previo para probar deduplicación por NIT
        Customer::create([
            'tenant_id' => $this->tenant->id,
            'code' => 'CLI-001',
            'name' => 'Cliente Existente S.A.',
            'tax_id' => '1234567-8',
            'status' => 'active',
        ]);

        $csvContent = "Nombre,NIT,Correo,Telefono\nCliente Existente S.A.,1234567-8,existente@test.gt,55550000\nNuevo Cliente Beta,9988776-5,nuevo@test.gt,55553333\n";
        $file = UploadedFile::fake()->createWithContent('importar.csv', $csvContent);

        $response = $this->actingAs($this->user)
            ->withHeader('X-Tenant-ID', $this->tenant->slug)
            ->postJson('/api/v1/crm/customers/import', [
                'file' => $file,
                'mappings' => [
                    'name' => 'Nombre',
                    'tax_id' => 'NIT',
                    'email' => 'Correo',
                    'phone' => 'Telefono',
                ],
                'skip_duplicates' => true,
            ]);

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.imported', 1);
        $response->assertJsonPath('data.skipped_duplicates', 1);

        $this->assertDatabaseHas('customers', [
            'tenant_id' => $this->tenant->id,
            'name' => 'Nuevo Cliente Beta',
            'tax_id' => '9988776-5',
        ]);
    }

    public function test_can_export_customers_to_csv(): void
    {
        Customer::create([
            'tenant_id' => $this->tenant->id,
            'code' => 'CLI-EXP-1',
            'name' => 'Empresa Exportable',
            'tax_id' => '5432109-8',
            'email' => 'export@test.gt',
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->user)
            ->withHeader('X-Tenant-ID', $this->tenant->slug)
            ->get('/api/v1/crm/customers/export');

        $response->assertOk();
        $response->assertHeader('Content-Type', 'text/csv; charset=UTF-8');
        $content = $response->streamedContent();

        $this->assertStringContainsString('Codigo,Nombre', $content);
        $this->assertStringContainsString('Empresa Exportable', $content);
        $this->assertStringContainsString('5432109-8', $content);
    }

    public function test_can_import_and_export_leads(): void
    {
        $csvContent = "Nombre,Empresa,Email,Telefono,Monto\nMario Lopez,Industrias Lopez,mario@lopez.gt,44441111,15000\n";
        $file = UploadedFile::fake()->createWithContent('leads.csv', $csvContent);

        $importResp = $this->actingAs($this->user)
            ->withHeader('X-Tenant-ID', $this->tenant->slug)
            ->postJson('/api/v1/crm/leads/import', [
                'file' => $file,
                'mappings' => [
                    'name' => 'Nombre',
                    'company_name' => 'Empresa',
                    'email' => 'Email',
                    'phone' => 'Telefono',
                    'estimated_value' => 'Monto',
                ],
            ]);

        $importResp->assertOk();
        $importResp->assertJsonPath('data.imported', 1);

        $this->assertDatabaseHas('leads', [
            'tenant_id' => $this->tenant->id,
            'first_name' => 'Mario Lopez',
            'company_name' => 'Industrias Lopez',
            'email' => 'mario@lopez.gt',
        ]);

        $exportResp = $this->actingAs($this->user)
            ->withHeader('X-Tenant-ID', $this->tenant->slug)
            ->get('/api/v1/crm/leads/export');

        $exportResp->assertOk();
        $this->assertStringContainsString('Mario Lopez', $exportResp->streamedContent());
    }
}
