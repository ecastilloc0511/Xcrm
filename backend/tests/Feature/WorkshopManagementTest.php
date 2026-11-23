<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use App\Modules\Inventory\Models\InventoryStock;
use App\Modules\Inventory\Models\Product;
use App\Modules\Workshop\Models\WorkshopAsset;
use App\Modules\Workshop\Models\WorkshopOrder;
use App\Modules\Workshop\Models\WorkshopOrderItem;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorkshopManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Branch $branchA;
    private Branch $branchB;
    private Customer $customerA;
    private Customer $customerB;
    private Product $brakePadsProductA;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        // Tenant A: Taller Central Motors
        $this->tenantA = Tenant::create([
            'slug' => 'central-motors',
            'commercial_name' => 'Central Motors Taller',
            'legal_name' => 'Central Motors S.A.',
            'tax_id' => '12345678-9',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'TALLER-01',
            'name' => 'Taller Principal Zona 12',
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
            'branch_id' => $this->branchA->id,
            'code' => 'CLI-WS-01',
            'name' => 'Transportes Rápidos S.A.',
            'tax_id' => '77889900-1',
            'status' => 'active',
        ]);
        $this->brakePadsProductA = Product::create([
            'tenant_id' => $this->tenantA->id,
            'sku' => 'REP-FRENOS-01',
            'name' => 'Pastillas de Freno Cerámicas Hilux',
            'type' => 'product',
            'cost_price' => 180.0000,
            'sale_price' => 350.0000,
            'is_active' => true,
        ]);
        InventoryStock::create([
            'tenant_id' => $this->tenantA->id,
            'product_id' => $this->brakePadsProductA->id,
            'branch_id' => $this->branchA->id,
            'current_stock' => 15.0000,
        ]);

        // Tenant B: Moto Taller Express
        $this->tenantB = Tenant::create([
            'slug' => 'moto-express',
            'commercial_name' => 'Moto Express Taller',
            'legal_name' => 'Moto Express S.A.',
            'tax_id' => '44556677-8',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'TALLER-B-01',
            'name' => 'Sucursal San Cristóbal',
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
            'branch_id' => $this->branchB->id,
            'code' => 'CLI-WS-B',
            'name' => 'Cliente Moto B',
            'status' => 'active',
        ]);

        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantA, 'INVENTORY');
        $moduleManager->activateModule($this->tenantA, 'WORKSHOP');

        $moduleManager->activateModule($this->tenantB, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantB, 'INVENTORY');
        $moduleManager->activateModule($this->tenantB, 'WORKSHOP');
    }

    public function test_can_register_workshop_asset_and_open_work_order(): void
    {
        // 1. Registrar vehículo del cliente
        $assetResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/workshop/assets', [
                'customer_id' => $this->customerA->id,
                'asset_type' => 'vehicle',
                'brand' => 'Toyota',
                'model' => 'Hilux 2.8 D-4D',
                'year' => 2023,
                'identifier' => 'P-980KLL',
                'color' => 'Gris Metálico',
                'notes' => 'Vehículo de flotilla con blindaje ligero',
            ]);

        $assetResponse->assertStatus(201)
            ->assertJsonPath('data.identifier', 'P-980KLL')
            ->assertJsonPath('data.brand', 'Toyota');

        $assetId = $assetResponse->json('data.id');

        // 2. Crear orden de trabajo en recepción
        $orderResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/workshop/orders', [
                'branch_id' => $this->branchA->id,
                'customer_id' => $this->customerA->id,
                'asset_id' => $assetId,
                'technician_id' => $this->userA->id,
                'entry_mileage' => 45200.50,
                'fuel_level' => '1/2 Tanque',
                'customer_complaint' => 'Vibración y ruido chirriante al frenar a más de 60 km/h',
                'diagnostic' => 'Desgaste severo en pastillas delanteras, discos requieren rectificación',
            ]);

        $orderResponse->assertStatus(201)
            ->assertJsonPath('data.status', 'reception')
            ->assertJsonPath('data.entry_mileage', 45200.5)
            ->assertJsonPath('data.fuel_level', '1/2 Tanque');

        $this->assertDatabaseHas('workshop_orders', [
            'id' => $orderResponse->json('data.id'),
            'tenant_id' => $this->tenantA->id,
            'status' => 'reception',
        ]);
    }

    public function test_can_add_labor_and_parts_recalculating_totals_with_iva(): void
    {
        $asset = WorkshopAsset::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->customerA->id,
            'asset_type' => 'vehicle',
            'brand' => 'Toyota',
            'model' => 'Hilux',
            'year' => 2022,
            'identifier' => 'P-112ABC',
        ]);

        $order = WorkshopOrder::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'customer_id' => $this->customerA->id,
            'asset_id' => $asset->id,
            'technician_id' => $this->userA->id,
            'order_number' => 'OT-202611-0001',
            'status' => 'diagnosing',
            'customer_complaint' => 'Servicio mayor y frenos',
            'received_at' => now(),
        ]);

        // Agregar mano de obra y repuestos
        $addItemsResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson("/api/v1/workshop/orders/{$order->id}/items", [
                'items' => [
                    [
                        'type' => 'labor',
                        'product_id' => null,
                        'description' => 'Mano de obra: Desmontaje, rectificado y purga de frenos',
                        'quantity' => 2.5,
                        'unit_price' => 120.00, // Total labor = 300.00
                    ],
                    [
                        'type' => 'part',
                        'product_id' => $this->brakePadsProductA->id,
                        'description' => 'Pastillas de Freno Cerámicas Hilux',
                        'quantity' => 2.0,
                        'unit_price' => 350.00, // Total parts = 700.00
                    ],
                ],
            ]);

        $addItemsResponse->assertStatus(200);

        // Subtotal = 300 + 700 = 1000.00
        // IVA 12% = 120.00
        // Total = 1120.00
        $order->refresh();
        $this->assertEquals(300.0000, (float) $order->labor_total);
        $this->assertEquals(700.0000, (float) $order->parts_total);
        $this->assertEquals(1000.0000, (float) $order->subtotal);
        $this->assertEquals(120.0000, (float) $order->tax_amount);
        $this->assertEquals(1120.0000, (float) $order->total_amount);
    }

    public function test_can_advance_order_status_and_deducts_inventory_on_delivery(): void
    {
        $asset = WorkshopAsset::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->customerA->id,
            'asset_type' => 'vehicle',
            'brand' => 'Toyota',
            'model' => 'Hilux',
            'year' => 2022,
            'identifier' => 'P-999ZZZ',
        ]);

        $order = WorkshopOrder::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'customer_id' => $this->customerA->id,
            'asset_id' => $asset->id,
            'technician_id' => $this->userA->id,
            'order_number' => 'OT-202611-0099',
            'status' => 'in_progress',
            'customer_complaint' => 'Instalación de repuestos',
            'subtotal' => 700.0000,
            'total_amount' => 784.0000,
            'received_at' => now(),
        ]);

        WorkshopOrderItem::create([
            'tenant_id' => $this->tenantA->id,
            'order_id' => $order->id,
            'type' => 'part',
            'product_id' => $this->brakePadsProductA->id,
            'description' => 'Pastillas de Freno Cerámicas Hilux',
            'quantity' => 2.00,
            'unit_price' => 350.0000,
            'subtotal' => 700.0000,
        ]);

        // 1. Marcar como "ready" (Trabajo terminado, vehículo listo para entrega)
        $readyResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson("/api/v1/workshop/orders/{$order->id}/status", [
                'status' => 'ready',
                'diagnostic' => 'Prueba de ruta superada. Frenado estable al 100%.',
            ]);

        $readyResponse->assertStatus(200)
            ->assertJsonPath('data.status', 'ready');

        $this->assertNotNull($order->fresh()->completed_at);

        // 2. Marcar como "delivered" (Vehículo entregado al cliente)
        $deliveredResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson("/api/v1/workshop/orders/{$order->id}/status", [
                'status' => 'delivered',
                'internal_notes' => 'Entregado con factura cancelada a conformidad del conductor.',
            ]);

        $deliveredResponse->assertStatus(200)
            ->assertJsonPath('data.status', 'delivered');

        $this->assertNotNull($order->fresh()->delivered_at);

        // 3. El stock de pastillas de freno debe haberse reducido de 15 a 13
        $stock = InventoryStock::where('product_id', $this->brakePadsProductA->id)
            ->where('branch_id', $this->branchA->id)
            ->first();
        $this->assertEquals(13.0000, (float) $stock->current_stock);
    }

    public function test_tenant_isolation_zero_data_leak(): void
    {
        $assetA = WorkshopAsset::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->customerA->id,
            'asset_type' => 'vehicle',
            'brand' => 'Toyota A',
            'model' => 'Corolla',
            'identifier' => 'P-TENANT-A',
        ]);

        $assetB = WorkshopAsset::create([
            'tenant_id' => $this->tenantB->id,
            'customer_id' => $this->customerB->id,
            'asset_type' => 'vehicle',
            'brand' => 'Honda B',
            'model' => 'Civic',
            'identifier' => 'P-TENANT-B',
        ]);

        // Tenant A consulta activos del cliente A: ve su vehículo
        $responseA = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->getJson("/api/v1/workshop/customers/{$this->customerA->id}/assets");

        $responseA->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.identifier', 'P-TENANT-A');

        // Tenant B intenta crear una orden asignando el activo del Tenant A: debe fallar con 422
        $attackResponse = $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->postJson('/api/v1/workshop/orders', [
                'branch_id' => $this->branchB->id,
                'customer_id' => $this->customerB->id,
                'asset_id' => $assetA->id,
                'customer_complaint' => 'Intento de acceso cruzado',
            ]);

        $attackResponse->assertStatus(422);
    }
}

