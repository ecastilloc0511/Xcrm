<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Inventory\Models\InventoryStock;
use App\Modules\Inventory\Models\Product;
use App\Modules\Purchases\Models\PurchaseOrder;
use App\Modules\Purchases\Models\Supplier;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PurchaseManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Branch $branchA;
    private Branch $branchB;
    private Product $productA;
    private Supplier $supplierA;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        // Tenant A: Distribuidora Central
        $this->tenantA = Tenant::create([
            'slug' => 'distribuidora-central',
            'commercial_name' => 'Distribuidora Central GT',
            'legal_name' => 'Distribuidora Central S.A.',
            'tax_id' => '10293847-5',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'BOD-01',
            'name' => 'Bodega Central Zona 12',
            'is_main' => true,
        ]);
        $this->userA = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'role_id' => 1,
            'status' => 'active',
        ]);
        $this->supplierA = Supplier::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'PROV-001',
            'name' => 'Importaciones Globales S.A.',
            'tax_id' => '55443322-1',
            'email' => 'ventas@importacionesglobales.com',
            'phone' => '+50223456789',
            'credit_days' => 30,
            'status' => 'active',
        ]);
        $this->productA = Product::create([
            'tenant_id' => $this->tenantA->id,
            'sku' => 'LAPTOP-DELL-01',
            'name' => 'Laptop Dell Latitude 5430',
            'type' => 'product',
            'cost_price' => 5000.0000,
            'sale_price' => 7500.0000,
            'is_active' => true,
        ]);
        InventoryStock::create([
            'tenant_id' => $this->tenantA->id,
            'product_id' => $this->productA->id,
            'branch_id' => $this->branchA->id,
            'current_stock' => 5.0000,
        ]);

        // Tenant B: Comercio Norte
        $this->tenantB = Tenant::create([
            'slug' => 'comercio-norte',
            'commercial_name' => 'Comercio Norte',
            'legal_name' => 'Comercio Norte S.A.',
            'tax_id' => '99881122-3',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'BOD-B-01',
            'name' => 'Bodega Norte',
            'is_main' => true,
        ]);
        $this->userB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'role_id' => 1,
            'status' => 'active',
        ]);

        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'INVENTORY');
        $moduleManager->activateModule($this->tenantA, 'PURCHASES');

        $moduleManager->activateModule($this->tenantB, 'INVENTORY');
        $moduleManager->activateModule($this->tenantB, 'PURCHASES');
    }

    public function test_can_create_supplier_and_generate_purchase_order(): void
    {
        // 1. Registrar proveedor
        $supplierResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/purchases/suppliers', [
                'name' => 'Tech Wholesale Latinoamérica',
                'tax_id' => '99001122-8',
                'credit_days' => 15,
                'email' => 'pedidos@techwholesale.com',
            ]);

        $supplierResponse->assertStatus(201)
            ->assertJsonPath('data.name', 'Tech Wholesale Latinoamérica');

        $newSupplierId = $supplierResponse->json('data.id');

        // 2. Crear orden de compra para 10 laptops a Q4800 cada una
        $orderResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/purchases/orders', [
                'branch_id' => $this->branchA->id,
                'supplier_id' => $newSupplierId,
                'payment_terms' => 'credit_15',
                'items' => [
                    [
                        'product_id' => $this->productA->id,
                        'quantity' => 10.0,
                        'unit_cost' => 4800.00,
                    ],
                ],
            ]);

        $orderResponse->assertStatus(201)
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.subtotal', 48000)
            ->assertJsonPath('data.tax_amount', 5760) // 12% IVA = 5760
            ->assertJsonPath('data.total_amount', 53760); // 48000 + 5760 = 53760

        $orderId = $orderResponse->json('data.id');

        // 3. Aprobar orden de compra
        $approveResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson("/api/v1/purchases/orders/{$orderId}/approve");

        $approveResponse->assertStatus(200)
            ->assertJsonPath('data.status', 'approved');
    }

    public function test_can_receive_purchase_order_and_increments_inventory_stock(): void
    {
        $initialStock = 5.0000;

        $order = PurchaseOrder::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'supplier_id' => $this->supplierA->id,
            'user_id' => $this->userA->id,
            'order_number' => 'OC-202611-0088',
            'status' => 'approved',
            'subtotal' => 48000.0000,
            'tax_amount' => 5760.0000,
            'total_amount' => 53760.0000,
            'ordered_at' => now(),
        ]);

        $order->items()->create([
            'tenant_id' => $this->tenantA->id,
            'product_id' => $this->productA->id,
            'quantity' => 10.00,
            'unit_cost' => 4800.0000,
            'subtotal' => 48000.0000,
        ]);

        // Recibir orden de compra en bodega
        $receiveResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson("/api/v1/purchases/orders/{$order->id}/receive", [
                'supplier_invoice_number' => 'FAC-PROV-99881',
            ]);

        $receiveResponse->assertStatus(200)
            ->assertJsonPath('data.status', 'received')
            ->assertJsonPath('data.supplier_invoice_number', 'FAC-PROV-99881');

        // El stock en bodega debe haberse incrementado de 5 a 15 (5 + 10)
        $stock = InventoryStock::where('product_id', $this->productA->id)
            ->where('branch_id', $this->branchA->id)
            ->first();

        $this->assertEquals($initialStock + 10, (float) $stock->current_stock);

        // El costo del producto debe haberse actualizado a 4800
        $this->assertEquals(4800.0000, (float) $this->productA->fresh()->cost_price);
    }

    public function test_tenant_isolation_zero_data_leak(): void
    {
        $supplierB = Supplier::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'PROV-B-01',
            'name' => 'Proveedor Exclusivo B',
        ]);

        // Tenant A lista proveedores: no ve el proveedor de Tenant B
        $responseA = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->getJson('/api/v1/purchases/suppliers');

        $responseA->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Importaciones Globales S.A.');

        // Tenant A intenta crear orden usando el proveedor de Tenant B: debe fallar con 422
        $attackResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/purchases/orders', [
                'branch_id' => $this->branchA->id,
                'supplier_id' => $supplierB->id,
                'items' => [
                    [
                        'product_id' => $this->productA->id,
                        'quantity' => 1,
                        'unit_cost' => 100,
                    ],
                ],
            ]);

        $attackResponse->assertStatus(422);
    }
}

