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
use App\Modules\Pos\Models\PosCashShift;
use App\Modules\Pos\Models\PosOrder;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PosManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Branch $branchA;
    private Branch $branchB;
    private Product $productA;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        // Tenant A
        $this->tenantA = Tenant::create([
            'slug' => 'empresa-pos-a',
            'commercial_name' => 'Comercial Pos Guatemala',
            'legal_name' => 'Comercial Pos Guatemala S.A.',
            'tax_id' => '10203040-5',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'SUC-01',
            'name' => 'Tienda Central Zona 10',
            'is_main' => true,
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
            'slug' => 'empresa-pos-b',
            'commercial_name' => 'Comercial Pos B',
            'legal_name' => 'Comercial Pos B S.A.',
            'tax_id' => '50607080-9',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'SUC-02',
            'name' => 'Tienda B',
            'is_main' => true,
        ]);
        $this->userB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'role_id' => 1,
            'status' => 'active',
        ]);

        // Activate INVENTORY and POS for Tenant A
        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'INVENTORY');
        $moduleManager->activateModule($this->tenantA, 'POS');

        // Create product with 10 units initial stock
        $this->productA = Product::create([
            'tenant_id' => $this->tenantA->id,
            'sku' => 'POS-PRD-01',
            'name' => 'Mouse Inalámbrico Ergonómico',
            'type' => 'product',
            'cost_price' => 75.00,
            'sale_price' => 140.00,
        ]);
        InventoryStock::create([
            'tenant_id' => $this->tenantA->id,
            'product_id' => $this->productA->id,
            'branch_id' => $this->branchA->id,
            'current_stock' => 10.0000,
        ]);
    }

    public function test_can_open_shift_and_process_pos_checkout_with_inventory_deduction(): void
    {
        // 1. Open shift
        $shiftResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/pos/open-shift', [
                'branch_id' => $this->branchA->id,
                'opening_amount' => 200.00,
                'notes' => 'Fondo inicial de caja chica',
            ]);

        $shiftResponse->assertStatus(201);
        $shiftId = $shiftResponse->json('data.id');
        $this->assertEquals(200.00, (float) $shiftResponse->json('data.opening_amount'));

        // 2. Checkout sale of 2 units (2 * Q140 = Q280 total)
        $checkoutResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/pos/checkout', [
                'branch_id' => $this->branchA->id,
                'payment_method' => 'cash',
                'amount_received' => 300.00,
                'items' => [
                    [
                        'product_id' => $this->productA->id,
                        'quantity' => 2,
                    ],
                ],
            ]);

        $checkoutResponse->assertStatus(201);
        $orderId = $checkoutResponse->json('data.id');
        $this->assertEquals(280.00, (float) $checkoutResponse->json('data.total'));
        $this->assertEquals(20.00, (float) $checkoutResponse->json('data.change_returned'));

        // 3. Assert Inventory stock was deducted from 10 to 8 units
        $stock = InventoryStock::where('product_id', $this->productA->id)
            ->where('branch_id', $this->branchA->id)
            ->first();
        $this->assertEquals(8.0, (float) $stock->current_stock);

        // 4. Assert Kardex sale movement created
        $this->assertDatabaseHas('inventory_movements', [
            'tenant_id' => $this->tenantA->id,
            'product_id' => $this->productA->id,
            'branch_id' => $this->branchA->id,
            'type' => 'sale',
            'quantity' => 2.0000,
        ]);

        // 5. Assert Shift expected closing cash incremented (200 + 280 = 480)
        $shift = PosCashShift::find($shiftId);
        $this->assertEquals(480.00, (float) $shift->closing_expected_amount);

        // 6. Close Shift with counted Q480.00
        $closeResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/pos/close-shift', [
                'shift_id' => $shiftId,
                'closing_counted_amount' => 480.00,
                'notes' => 'Cierre cuadre perfecto',
            ]);

        $closeResponse->assertStatus(200);
        $this->assertEquals('closed', $closeResponse->json('data.status'));
        $this->assertEquals(0.00, (float) $closeResponse->json('data.difference_amount'));
    }

    public function test_tenant_isolation_zero_leak_on_pos(): void
    {
        // Tenant A creates POS order
        $orderA = PosOrder::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'user_id' => $this->userA->id,
            'order_number' => 'POS-SUC-00001',
            'payment_method' => 'card',
            'subtotal' => 100,
            'total' => 112,
            'status' => 'completed',
        ]);

        // Activate POS for Tenant B
        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantB, 'INVENTORY');
        $moduleManager->activateModule($this->tenantB, 'POS');

        // Tenant B attempts to view Tenant A's POS order -> 404 Not Found (Zero-Leak)
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson("/api/v1/pos/orders/{$orderA->id}")
            ->assertStatus(404);

        // Tenant B lists POS orders -> receives 0 orders
        $listB = $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson('/api/v1/pos/orders');

        $listB->assertStatus(200);
        $this->assertCount(0, $listB->json('data'));

        // Tenant B attempts to checkout referencing Product A from Tenant A -> 422 Unprocessable
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->postJson('/api/v1/pos/checkout', [
                'branch_id' => $this->branchB->id,
                'payment_method' => 'cash',
                'items' => [
                    [
                        'product_id' => $this->productA->id, // belongs to Tenant A!
                        'quantity' => 1,
                    ],
                ],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.product_id']);
    }

    public function test_pos_routes_blocked_when_module_inactive(): void
    {
        // Tenant B has NOT activated POS
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson('/api/v1/pos/orders')
            ->assertStatus(403)
            ->assertJson([
                'error' => [
                    'code' => 'MODULE_NOT_ACTIVE',
                ],
            ]);
    }
}

