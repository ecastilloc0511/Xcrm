<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use App\Modules\Finance\Models\AccountPayable;
use App\Modules\Finance\Models\AccountReceivable;
use App\Modules\Finance\Models\BankAccount;
use App\Modules\Purchases\Models\Supplier;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FinanceManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Branch $branchA;
    private Customer $customerA;
    private Supplier $supplierA;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        // Tenant A: Corporación Soluciones
        $this->tenantA = Tenant::create([
            'slug' => 'corporacion-soluciones',
            'commercial_name' => 'Corporación Soluciones GT',
            'legal_name' => 'Corporación Soluciones S.A.',
            'tax_id' => '10293847-5',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'Z10',
            'name' => 'Sede Central Zona 10',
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
            'code' => 'CLI-001',
            'name' => 'Inversiones Alianza S.A.',
            'commercial_name' => 'Alianza Corp',
            'tax_id' => '99887766-5',
            'email' => 'cobros@alianzacorp.com',
            'phone' => '+50223456789',
        ]);

        // Registrar módulos requeridos para Tenant A
        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'INVENTORY');
        $moduleManager->activateModule($this->tenantA, 'PURCHASES');
        $moduleManager->activateModule($this->tenantA, 'FINANCE');

        $this->supplierA = Supplier::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'PROV-001',
            'name' => 'Suministros del Valle S.A.',
            'tax_id' => '33445566-7',
            'status' => 'active',
        ]);

        // Tenant B: Rival Motors
        $this->tenantB = Tenant::create([
            'slug' => 'rival-motors',
            'commercial_name' => 'Rival Motors',
            'legal_name' => 'Rival Motors S.A.',
            'tax_id' => '99887766-1',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->userB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'role_id' => 1,
            'status' => 'active',
        ]);
        $moduleManager->activateModule($this->tenantB, 'FINANCE');
    }

    public function test_can_create_bank_account_and_list_accounts(): void
    {
        $payload = [
            'name' => 'Cuenta Operativa BI GTQ',
            'bank_name' => 'Banco Industrial',
            'account_number' => '004-123456-7',
            'account_type' => 'monetary',
            'currency' => 'GTQ',
            'initial_balance' => 5000.00,
        ];

        $res = $this->actingAs($this->userA)
            ->postJson('/api/v1/finance/accounts', $payload, [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $res->assertCreated()
            ->assertJsonPath('data.name', 'Cuenta Operativa BI GTQ');

        $this->assertEquals(5000.00, (float) $res->json('data.current_balance'));

        $this->assertDatabaseHas('bank_accounts', [
            'tenant_id' => $this->tenantA->id,
            'account_number' => '004-123456-7',
            'current_balance' => 5000.0000,
        ]);
    }

    public function test_can_create_receivable_and_record_payments_atomically(): void
    {
        // 1. Crear cuenta bancaria
        $bank = BankAccount::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Cuenta Banrural',
            'bank_name' => 'Banrural',
            'account_number' => '300-112233-1',
            'account_type' => 'monetary',
            'currency' => 'GTQ',
            'initial_balance' => 1000.00,
            'current_balance' => 1000.00,
        ]);

        // 2. Crear cuenta por cobrar de Q1,500
        $receivableRes = $this->actingAs($this->userA)
            ->postJson('/api/v1/finance/receivables', [
                'customer_id' => $this->customerA->id,
                'document_number' => 'FAC-2026-001',
                'description' => 'Servicios de consultoría mensual',
                'currency' => 'GTQ',
                'total_amount' => 1500.00,
                'due_date' => now()->addDays(30)->toDateString(),
            ], ['X-Tenant-ID' => $this->tenantA->id]);

        $receivableRes->assertCreated();
        $receivableId = $receivableRes->json('data.id');

        // 3. Registrar abono parcial de Q500
        $payRes1 = $this->actingAs($this->userA)
            ->postJson("/api/v1/finance/receivables/{$receivableId}/payments", [
                'bank_account_id' => $bank->id,
                'amount' => 500.00,
                'payment_method' => 'transfer',
                'reference_number' => 'TR-987654',
                'description' => 'Primer abono de servicios',
            ], ['X-Tenant-ID' => $this->tenantA->id]);

        $payRes1->assertCreated()
            ->assertJsonPath('data.type', 'income');

        $this->assertEquals(500.00, (float) $payRes1->json('data.amount'));

        // Verificar saldo de banco (1000 + 500 = 1500)
        $this->assertEquals(1500.00, (float) $bank->fresh()->current_balance);

        // Verificar estado de CxC (saldo = 1000, status = partial)
        $receivable = AccountReceivable::find($receivableId);
        $this->assertEquals(1000.00, (float) $receivable->balance);
        $this->assertEquals('partial', $receivable->status);

        // 4. Liquidar saldo restante de Q1000
        $payRes2 = $this->actingAs($this->userA)
            ->postJson("/api/v1/finance/receivables/{$receivableId}/payments", [
                'bank_account_id' => $bank->id,
                'amount' => 1000.00,
                'payment_method' => 'check',
                'reference_number' => 'CH-1122',
            ], ['X-Tenant-ID' => $this->tenantA->id]);

        $payRes2->assertCreated();

        // Saldo banco: 1500 + 1000 = 2500
        $this->assertEquals(2500.00, (float) $bank->fresh()->current_balance);
        $this->assertEquals(0.00, (float) $receivable->fresh()->balance);
        $this->assertEquals('paid', $receivable->fresh()->status);
    }

    public function test_can_create_payable_and_record_payment_decrementing_bank_balance(): void
    {
        // 1. Crear cuenta bancaria con Q3,000
        $bank = BankAccount::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Cuenta BAC Credomatic',
            'bank_name' => 'BAC',
            'account_number' => '900-554433-2',
            'account_type' => 'monetary',
            'currency' => 'GTQ',
            'initial_balance' => 3000.00,
            'current_balance' => 3000.00,
        ]);

        // 2. Crear cuenta por pagar a proveedor de Q800
        $payableRes = $this->actingAs($this->userA)
            ->postJson('/api/v1/finance/payables', [
                'supplier_id' => $this->supplierA->id,
                'document_number' => 'FAC-PROV-999',
                'description' => 'Compra de suministros de oficina',
                'currency' => 'GTQ',
                'total_amount' => 800.00,
                'due_date' => now()->addDays(15)->toDateString(),
            ], ['X-Tenant-ID' => $this->tenantA->id]);

        $payableRes->assertCreated();
        $payableId = $payableRes->json('data.id');

        // 3. Pagar el total de Q800
        $payRes = $this->actingAs($this->userA)
            ->postJson("/api/v1/finance/payables/{$payableId}/payments", [
                'bank_account_id' => $bank->id,
                'amount' => 800.00,
                'payment_method' => 'transfer',
                'reference_number' => 'TR-SUP-01',
            ], ['X-Tenant-ID' => $this->tenantA->id]);

        $payRes->assertCreated()
            ->assertJsonPath('data.type', 'expense');

        // Verificar que el banco se redujo: 3000 - 800 = 2200
        $this->assertEquals(2200.00, (float) $bank->fresh()->current_balance);

        $payable = AccountPayable::find($payableId);
        $this->assertEquals(0.00, (float) $payable->balance);
        $this->assertEquals('paid', $payable->status);
    }

    public function test_cannot_record_payment_exceeding_pending_balance(): void
    {
        $bank = BankAccount::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Caja Chica',
            'bank_name' => 'Caja Central',
            'account_number' => 'CAJA-01',
            'account_type' => 'petty_cash',
            'currency' => 'GTQ',
            'initial_balance' => 1000.00,
            'current_balance' => 1000.00,
        ]);

        $receivable = AccountReceivable::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->customerA->id,
            'document_number' => 'FAC-TEST-500',
            'currency' => 'GTQ',
            'total_amount' => 500.00,
            'paid_amount' => 0.00,
            'balance' => 500.00,
            'due_date' => now()->addDays(5)->toDateString(),
            'status' => 'pending',
        ]);

        // Intentar pagar Q600 cuando solo se deben Q500
        $res = $this->actingAs($this->userA)
            ->postJson("/api/v1/finance/receivables/{$receivable->id}/payments", [
                'bank_account_id' => $bank->id,
                'amount' => 600.00,
                'payment_method' => 'cash',
            ], ['X-Tenant-ID' => $this->tenantA->id]);

        $res->assertStatus(422);
    }

    public function test_tenant_isolation_zero_data_leak_for_finance(): void
    {
        // Cuenta bancaria y CxC de Tenant A
        $bankA = BankAccount::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Cuenta Tenant A',
            'bank_name' => 'Banco Industrial',
            'account_number' => '111-222-333',
            'account_type' => 'monetary',
            'currency' => 'GTQ',
            'initial_balance' => 1000.00,
            'current_balance' => 1000.00,
        ]);

        $receivableA = AccountReceivable::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->customerA->id,
            'document_number' => 'DOC-A-001',
            'currency' => 'GTQ',
            'total_amount' => 700.00,
            'paid_amount' => 0,
            'balance' => 700.00,
            'due_date' => now()->addDays(10)->toDateString(),
            'status' => 'pending',
        ]);

        // Tenant B consulta cuentas bancarias: NO debe ver la cuenta de Tenant A
        $resBAccounts = $this->actingAs($this->userB)
            ->getJson('/api/v1/finance/accounts', [
                'X-Tenant-ID' => $this->tenantB->id,
            ]);

        $resBAccounts->assertOk()
            ->assertJsonMissing(['account_number' => '111-222-333']);

        // Tenant B intenta registrar un abono a la CxC de Tenant A: DEBE responder 404
        $resBPay = $this->actingAs($this->userB)
            ->postJson("/api/v1/finance/receivables/{$receivableA->id}/payments", [
                'bank_account_id' => $bankA->id,
                'amount' => 100.00,
                'payment_method' => 'cash',
            ], ['X-Tenant-ID' => $this->tenantB->id]);

        $resBPay->assertNotFound();
    }
}
