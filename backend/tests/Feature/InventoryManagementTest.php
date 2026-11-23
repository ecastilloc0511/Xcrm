<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Inventory\Models\InventoryMovement;
use App\Modules\Inventory\Models\InventoryStock;
use App\Modules\Inventory\Models\Product;
use App\Modules\Inventory\Models\ProductCategory;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InventoryManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Branch $branchA;
    private Branch $branchB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        // Tenant A
        $this->tenantA = Tenant::create([
            'slug' => 'empresa-inv-a',
            'commercial_name' => 'Empresa Inventario A',
            'legal_name' => 'Empresa Inventario A S.A.',
            'tax_id' => '12345678-9',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Bodega Central A',
            'code' => 'BOD-A',
            'is_headquarters' => true,
        ]);
        $this->userA = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'role_id' => 1,
            'status' => 'active',
        ]);

        // Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-inv-b',
            'commercial_name' => 'Empresa Inventario B',
            'legal_name' => 'Empresa Inventario B S.A.',
            'tax_id' => '98765432-1',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'name' => 'Bodega Central B',
            'code' => 'BOD-B',
            'is_headquarters' => true,
        ]);
        $this->userB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'role_id' => 1,
            'status' => 'active',
        ]);

        // Activate INVENTORY for Tenant A
        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'INVENTORY');
    }

    public function test_can_create_and_list_products_with_initial_stock(): void
    {
        // 1. Create a category
        $catResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/inventory/categories', [
                'name' => 'Tecnología y Redes',
                'code' => 'CAT-TEC',
                'description' => 'Equipos de cómputo y redes',
            ]);

        $catResponse->assertStatus(201);
        $categoryId = $catResponse->json('data.id');

        // 2. Create product with initial stock
        $prodResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/inventory/products', [
                'name' => 'Switch Gigabit 24 Puertos Managed',
                'sku' => 'SW-24P-MNG',
                'barcode' => '7401002345678',
                'category_id' => $categoryId,
                'description' => 'Switch capa 2/3 para rack empresarial',
                'type' => 'product',
                'unit_of_measure' => 'UND',
                'cost_price' => 1250.0000,
                'sale_price' => 1850.0000,
                'tax_rate' => 12.00,
                'min_stock_alert' => 5.0000,
                'initial_stock' => 20.0000,
                'initial_branch_id' => $this->branchA->id,
            ]);

        $prodResponse->assertStatus(201);
        $productId = $prodResponse->json('data.id');

        $this->assertEquals(20.0, (float) $prodResponse->json('data.total_stock'));
        $this->assertEquals('Switch Gigabit 24 Puertos Managed', $prodResponse->json('data.name'));

        // Assert database records
        $this->assertDatabaseHas('products', [
            'id' => $productId,
            'tenant_id' => $this->tenantA->id,
            'sku' => 'SW-24P-MNG',
        ]);

        $this->assertDatabaseHas('inventory_stocks', [
            'tenant_id' => $this->tenantA->id,
            'product_id' => $productId,
            'branch_id' => $this->branchA->id,
            'current_stock' => 20.0000,
        ]);

        $this->assertDatabaseHas('inventory_movements', [
            'tenant_id' => $this->tenantA->id,
            'product_id' => $productId,
            'branch_id' => $this->branchA->id,
            'type' => 'entry',
            'quantity' => 20.0000,
        ]);

        // 3. List products
        $listResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->getJson('/api/v1/inventory/products');

        $listResponse->assertStatus(200);
        $this->assertCount(1, $listResponse->json('data'));
    }

    public function test_stock_adjustment_updates_branch_balance_and_records_kardex(): void
    {
        $product = Product::create([
            'tenant_id' => $this->tenantA->id,
            'sku' => 'LAPTOP-PRO-15',
            'name' => 'Laptop Profesional 15 pulg',
            'type' => 'product',
            'cost_price' => 5000.00,
            'sale_price' => 7200.00,
        ]);

        // Register manual entry of 15 units
        $entryResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson("/api/v1/inventory/products/{$product->id}/adjust-stock", [
                'branch_id' => $this->branchA->id,
                'type' => 'entry',
                'quantity' => 15,
                'notes' => 'Ingreso por compra a proveedor GT',
            ]);

        $entryResponse->assertStatus(200);

        $stock = InventoryStock::where('product_id', $product->id)
            ->where('branch_id', $this->branchA->id)
            ->first();
        $this->assertEquals(15.0, (float) $stock->current_stock);

        // Register sale/exit of 4 units
        $exitResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson("/api/v1/inventory/products/{$product->id}/adjust-stock", [
                'branch_id' => $this->branchA->id,
                'type' => 'exit',
                'quantity' => 4,
                'notes' => 'Despacho por venta de mostrador',
            ]);

        $exitResponse->assertStatus(200);

        $stock->refresh();
        $this->assertEquals(11.0, (float) $stock->current_stock);

        // Check Kardex history
        $kardexResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->getJson("/api/v1/inventory/products/{$product->id}/kardex");

        $kardexResponse->assertStatus(200);
        $this->assertCount(2, $kardexResponse->json('data'));
    }

    public function test_tenant_isolation_zero_leak_on_inventory(): void
    {
        // Product belongs to Tenant A
        $productA = Product::create([
            'tenant_id' => $this->tenantA->id,
            'sku' => 'CONFIDENTIAL-PROD-A',
            'name' => 'Servidor Enterprise Alfa',
            'type' => 'product',
            'cost_price' => 15000.00,
            'sale_price' => 22000.00,
        ]);

        // Also activate INVENTORY for Tenant B so module check passes
        app(ModuleManager::class)->activateModule($this->tenantB, 'INVENTORY');

        // Tenant B attempts to access Product A by ID -> 404 Not Found (Zero-Leak)
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson("/api/v1/inventory/products/{$productA->id}")
            ->assertStatus(404);

        // Tenant B attempts to update Product A -> 404 Not Found
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->putJson("/api/v1/inventory/products/{$productA->id}", [
                'name' => 'Intento de Hackeo',
            ])
            ->assertStatus(404);

        // Tenant B attempts to delete Product A -> 404 Not Found
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->deleteJson("/api/v1/inventory/products/{$productA->id}")
            ->assertStatus(404);

        // Tenant B attempts to adjust stock of Product A -> 404 Not Found
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->postJson("/api/v1/inventory/products/{$productA->id}/adjust-stock", [
                'branch_id' => $this->branchB->id,
                'type' => 'entry',
                'quantity' => 100,
            ])
            ->assertStatus(404);

        // Listing products as Tenant B returns empty list
        $listB = $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson('/api/v1/inventory/products');

        $listB->assertStatus(200);
        $this->assertCount(0, $listB->json('data'));
    }

    public function test_cannot_associate_category_or_branch_from_different_tenant(): void
    {
        // Category belonging to Tenant A
        $categoryA = ProductCategory::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Categoría Privada Alfa',
        ]);

        app(ModuleManager::class)->activateModule($this->tenantB, 'INVENTORY');

        // Tenant B tries to create product with category of Tenant A -> 422 Unprocessable
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->postJson('/api/v1/inventory/products', [
                'name' => 'Producto Beta Infiltrado',
                'sku' => 'SKU-BETA-01',
                'category_id' => $categoryA->id, // belongs to Tenant A!
                'type' => 'product',
                'cost_price' => 100,
                'sale_price' => 150,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['category_id']);

        // Tenant B tries to create product with initial stock on branch of Tenant A -> 422 Unprocessable
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->postJson('/api/v1/inventory/products', [
                'name' => 'Producto Beta Branch Spoof',
                'sku' => 'SKU-BETA-02',
                'type' => 'product',
                'cost_price' => 100,
                'sale_price' => 150,
                'initial_stock' => 10,
                'initial_branch_id' => $this->branchA->id, // belongs to Tenant A!
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['initial_branch_id']);
    }

    public function test_inventory_routes_blocked_when_module_inactive(): void
    {
        // Tenant B has NOT activated INVENTORY
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson('/api/v1/inventory/products')
            ->assertStatus(403)
            ->assertJson([
                'error' => [
                    'code' => 'MODULE_NOT_ACTIVE',
                ],
            ]);
    }
}
