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
use App\Modules\Restaurant\Models\RestaurantOrder;
use App\Modules\Restaurant\Models\RestaurantOrderItem;
use App\Modules\Restaurant\Models\RestaurantTable;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RestaurantManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Branch $branchA;
    private Branch $branchB;
    private Customer $customerA;
    private Product $steakProductA;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        // Tenant A: Bistro Gourmet
        $this->tenantA = Tenant::create([
            'slug' => 'bistro-gourmet',
            'commercial_name' => 'Bistro Gourmet GT',
            'legal_name' => 'Bistro Gourmet S.A.',
            'tax_id' => '99887766-5',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'SUC-01',
            'name' => 'Restaurante Zona 10',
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
            'code' => 'CLI-REST-01',
            'name' => 'Comensal VIP Juan Pérez',
            'tax_id' => '1234567-8',
            'status' => 'active',
        ]);
        $this->steakProductA = Product::create([
            'tenant_id' => $this->tenantA->id,
            'sku' => 'PLATO-STEAK-01',
            'name' => 'Bife de Chorizo Angus',
            'type' => 'product',
            'cost_price' => 75.0000,
            'sale_price' => 150.0000,
            'is_active' => true,
        ]);

        InventoryStock::create([
            'tenant_id' => $this->tenantA->id,
            'product_id' => $this->steakProductA->id,
            'branch_id' => $this->branchA->id,
            'current_stock' => 10.0000,
        ]);

        // Tenant B: Trattoria Bella
        $this->tenantB = Tenant::create([
            'slug' => 'trattoria-bella',
            'commercial_name' => 'Trattoria Bella',
            'legal_name' => 'Trattoria Bella S.A.',
            'tax_id' => '11447788-9',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'SUC-TB-01',
            'name' => 'Trattoria Cayalá',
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
        $moduleManager->activateModule($this->tenantA, 'RESTAURANT');
        $moduleManager->activateModule($this->tenantB, 'INVENTORY');
        $moduleManager->activateModule($this->tenantB, 'RESTAURANT');
    }

    public function test_can_create_and_list_restaurant_tables(): void
    {
        $response = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/restaurant/tables', [
                'branch_id' => $this->branchA->id,
                'area' => 'Terraza',
                'table_number' => 'T-01',
                'capacity' => 6,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.table_number', 'T-01')
            ->assertJsonPath('data.status', 'available');

        $listResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->getJson('/api/v1/restaurant/tables');

        $listResponse->assertStatus(200)
            ->assertJsonCount(1, 'data');
    }

    public function test_can_open_order_add_items_and_update_kitchen_status(): void
    {
        $table = RestaurantTable::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'area' => 'Salón Principal',
            'table_number' => 'M-05',
            'capacity' => 4,
            'status' => 'available',
            'is_active' => true,
        ]);

        // 1. Abrir mesa/comanda
        $openResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/restaurant/orders/open', [
                'branch_id' => $this->branchA->id,
                'table_id' => $table->id,
                'customer_id' => $this->customerA->id,
                'diners_count' => 3,
                'notes' => 'Celebración aniversario',
            ]);

        $openResponse->assertStatus(201)
            ->assertJsonPath('data.status', 'open')
            ->assertJsonPath('data.diners_count', 3);

        $orderId = $openResponse->json('data.id');

        // La mesa debe quedar como 'occupied'
        $this->assertEquals('occupied', $table->fresh()->status);

        // 2. Intentar abrir nuevamente la misma mesa ocupada debe fallar con 422
        $concurrencyConflictResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/restaurant/orders/open', [
                'branch_id' => $this->branchA->id,
                'table_id' => $table->id,
                'diners_count' => 2,
            ]);
        $concurrencyConflictResponse->assertStatus(422);

        // 3. Agregar platos a la comanda
        $addItemsResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson("/api/v1/restaurant/orders/{$orderId}/items", [
                'items' => [
                    [
                        'product_id' => $this->steakProductA->id,
                        'name' => 'Bife de Chorizo Angus',
                        'quantity' => 2,
                        'unit_price' => 150.00,
                        'kitchen_notes' => 'Término medio, ensalada sin aderezo',
                    ],
                    [
                        'product_id' => null,
                        'name' => 'Copa de Vino Malbec Reserva',
                        'quantity' => 2,
                        'unit_price' => 45.00,
                        'kitchen_notes' => 'Servir frío',
                    ],
                ],
            ]);

        $addItemsResponse->assertStatus(200)
            ->assertJsonPath('data.status', 'in_kitchen');

        // Subtotal = (2 * 150) + (2 * 45) = 300 + 90 = 390
        // Impuesto IVA 12% = 390 * 0.12 = 46.8
        // Total = 436.8
        $order = RestaurantOrder::find($orderId);
        $this->assertEquals(390.0000, (float) $order->subtotal);
        $this->assertEquals(46.8000, (float) $order->tax_amount);

        // 4. Actualizar estado de cocina
        $itemId = $order->items->first()->id;
        $kitchenResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson("/api/v1/restaurant/items/{$itemId}/kitchen-status", [
                'kitchen_status' => 'cooking',
            ]);

        $kitchenResponse->assertStatus(200)
            ->assertJsonPath('data.kitchen_status', 'cooking');
    }

    public function test_can_bill_order_calculate_tip_deduct_inventory_and_free_table(): void
    {
        $table = RestaurantTable::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'area' => 'Terraza',
            'table_number' => 'T-08',
            'status' => 'occupied',
            'is_active' => true,
        ]);

        $order = RestaurantOrder::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'table_id' => $table->id,
            'waiter_id' => $this->userA->id,
            'order_number' => 'CMD-202611-0088',
            'diners_count' => 2,
            'status' => 'in_kitchen',
            'subtotal' => 300.0000,
            'tax_amount' => 36.0000,
            'total_amount' => 336.0000,
            'opened_at' => now(),
        ]);

        RestaurantOrderItem::create([
            'tenant_id' => $this->tenantA->id,
            'order_id' => $order->id,
            'product_id' => $this->steakProductA->id,
            'name' => 'Bife de Chorizo Angus',
            'quantity' => 2,
            'unit_price' => 150.00,
            'subtotal' => 300.00,
            'kitchen_status' => 'served',
        ]);

        // Liquidar cuenta con 10% de propina sugerida
        $billResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson("/api/v1/restaurant/orders/{$order->id}/bill", [
                'tip_percentage' => 10.0,
            ]);

        $billResponse->assertStatus(200)
            ->assertJsonPath('data.status', 'billed')
            ->assertJsonPath('data.tip_amount', 30) // 10% de 300 = 30
            ->assertJsonPath('data.total_amount', 366); // 300 + 36 + 30 = 366

        // La mesa debe quedar liberada ('available')
        $this->assertEquals('available', $table->fresh()->status);

        // El stock en sucursal del producto Angus debe haberse deducido de 10 a 8
        $stock = InventoryStock::where('product_id', $this->steakProductA->id)
            ->where('branch_id', $this->branchA->id)
            ->first();
        $this->assertEquals(8.0000, (float) $stock->current_stock);
    }

    public function test_tenant_isolation_zero_data_leak(): void
    {
        $tableA = RestaurantTable::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'area' => 'Salón A',
            'table_number' => 'M-ALFA-1',
            'status' => 'available',
        ]);

        $tableB = RestaurantTable::create([
            'tenant_id' => $this->tenantB->id,
            'branch_id' => $this->branchB->id,
            'area' => 'Salón B',
            'table_number' => 'M-BETA-1',
            'status' => 'available',
        ]);

        // Tenant A lista mesas: solo ve la suya
        $responseA = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->getJson('/api/v1/restaurant/tables');

        $responseA->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.table_number', 'M-ALFA-1');

        // Tenant B no puede abrir la mesa del Tenant A (422 porque no existe para el tenant)
        $attackResponse = $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->postJson('/api/v1/restaurant/orders/open', [
                'branch_id' => $this->branchB->id,
                'table_id' => $tableA->id,
                'diners_count' => 2,
            ]);

        $attackResponse->assertStatus(422);
    }
}
