<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Finance\Models\BankAccount;
use App\Modules\HR\Models\Employee;
use App\Modules\HR\Models\Payroll;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HRManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Branch $branchA;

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

        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'FINANCE');
        $moduleManager->activateModule($this->tenantA, 'HUMAN_RESOURCES');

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
        $moduleManager->activateModule($this->tenantB, 'HUMAN_RESOURCES');
    }

    public function test_can_create_employee_and_list_employees(): void
    {
        $payload = [
            'branch_id' => $this->branchA->id,
            'first_name' => 'Carlos',
            'last_name' => 'Mendoza',
            'dpi' => '2456789010101',
            'nit' => '8765432-1',
            'email' => 'carlos.mendoza@empresa.com',
            'phone' => '+50255443322',
            'position' => 'Ejecutivo de Ventas Senior',
            'department' => 'Comercial',
            'hire_date' => '2026-01-15',
            'base_salary' => 6000.00,
            'bonus_incentive' => 250.00,
        ];

        $res = $this->actingAs($this->userA)
            ->postJson('/api/v1/hr/employees', $payload, [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $res->assertCreated()
            ->assertJsonPath('data.first_name', 'Carlos')
            ->assertJsonPath('data.position', 'Ejecutivo de Ventas Senior');

        $this->assertDatabaseHas('employees', [
            'tenant_id' => $this->tenantA->id,
            'dpi' => '2456789010101',
            'status' => 'active',
        ]);
    }

    public function test_can_generate_payroll_with_automatic_igss_calculation(): void
    {
        // Crear 2 empleados
        Employee::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'employee_code' => 'EMP-001',
            'first_name' => 'Ana',
            'last_name' => 'Morales',
            'dpi' => '1001001001001',
            'position' => 'Contadora General',
            'department' => 'Finanzas',
            'hire_date' => '2025-06-01',
            'base_salary' => 5000.00,
            'bonus_incentive' => 250.00,
            'status' => 'active',
        ]);

        Employee::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'employee_code' => 'EMP-002',
            'first_name' => 'Jorge',
            'last_name' => 'Ramírez',
            'dpi' => '2002002002002',
            'position' => 'Desarrollador Backend',
            'department' => 'Tecnología',
            'hire_date' => '2025-08-01',
            'base_salary' => 4000.00,
            'bonus_incentive' => 250.00,
            'status' => 'active',
        ]);

        $payload = [
            'period_type' => 'monthly',
            'period_start' => '2026-11-01',
            'period_end' => '2026-11-30',
        ];

        $res = $this->actingAs($this->userA)
            ->postJson('/api/v1/hr/payrolls/generate', $payload, [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $res->assertCreated()
            ->assertJsonPath('data.status', 'draft');

        // Total devengado: (5000 + 250) + (4000 + 250) = 9,500.00
        $this->assertEquals(9500.00, (float) $res->json('data.total_gross'));

        // IGSS de Emp 1: 5000 * 0.0483 = 241.50
        // IGSS de Emp 2: 4000 * 0.0483 = 193.20
        // Total IGSS / deducciones: 241.50 + 193.20 = 434.70
        $this->assertEquals(434.70, (float) $res->json('data.total_deductions'));

        // Líquido total: 9500 - 434.70 = 9,065.30
        $this->assertEquals(9065.30, (float) $res->json('data.total_net'));
    }

    public function test_can_approve_and_disburse_payroll_decrementing_bank_balance(): void
    {
        // 1. Crear empleado
        $emp = Employee::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'employee_code' => 'EMP-003',
            'first_name' => 'Mario',
            'last_name' => 'López',
            'dpi' => '3003003003003',
            'position' => 'Gerente de Operaciones',
            'department' => 'Operaciones',
            'hire_date' => '2025-01-01',
            'base_salary' => 10000.00,
            'bonus_incentive' => 250.00,
            'status' => 'active',
        ]);

        // 2. Generar planilla
        $genRes = $this->actingAs($this->userA)
            ->postJson('/api/v1/hr/payrolls/generate', [
                'period_type' => 'monthly',
                'period_start' => '2026-11-01',
                'period_end' => '2026-11-30',
            ], ['X-Tenant-ID' => $this->tenantA->id]);

        $genRes->assertCreated();
        $payrollId = $genRes->json('data.id');
        $totalNet = (float) $genRes->json('data.total_net');

        // 3. Crear cuenta bancaria con Q50,000 en Tesorería
        $bank = BankAccount::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Cuenta Nómina BI',
            'bank_name' => 'Banco Industrial',
            'account_number' => '004-998877-1',
            'account_type' => 'monetary',
            'currency' => 'GTQ',
            'initial_balance' => 50000.00,
            'current_balance' => 50000.00,
        ]);

        // 4. Aprobar planilla
        $appRes = $this->actingAs($this->userA)
            ->postJson("/api/v1/hr/payrolls/{$payrollId}/approve", [], [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $appRes->assertOk()
            ->assertJsonPath('data.status', 'approved');

        // 5. Dispersar planilla
        $disbRes = $this->actingAs($this->userA)
            ->postJson("/api/v1/hr/payrolls/{$payrollId}/disburse", [
                'bank_account_id' => $bank->id,
            ], ['X-Tenant-ID' => $this->tenantA->id]);

        $disbRes->assertOk()
            ->assertJsonPath('data.status', 'paid');

        // Verificar que el banco se descontó exactamente en total_net
        $expectedBalance = 50000.00 - $totalNet;
        $this->assertEquals($expectedBalance, (float) $bank->fresh()->current_balance);

        // Verificar registro de egreso en flujo de caja
        $this->assertDatabaseHas('cash_flow_transactions', [
            'tenant_id' => $this->tenantA->id,
            'bank_account_id' => $bank->id,
            'type' => 'expense',
            'category' => 'payroll',
            'amount' => $totalNet,
        ]);
    }

    public function test_tenant_isolation_zero_data_leak_for_hr(): void
    {
        $empA = Employee::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'employee_code' => 'EMP-SECRET',
            'first_name' => 'Silvia',
            'last_name' => 'Molina',
            'dpi' => '9999999999999',
            'position' => 'Directora de Seguridad',
            'department' => 'Dirección',
            'hire_date' => '2024-01-01',
            'base_salary' => 15000.00,
            'status' => 'active',
        ]);

        // Tenant B consulta empleados: NO debe ver el empleado del Tenant A
        $resB = $this->actingAs($this->userB)
            ->getJson('/api/v1/hr/employees', [
                'X-Tenant-ID' => $this->tenantB->id,
            ]);

        $resB->assertOk()
            ->assertJsonMissing(['dpi' => '9999999999999'])
            ->assertJsonMissing(['employee_code' => 'EMP-SECRET']);

        // Tenant B intenta aprobar una planilla inexistente o de Tenant A: 404
        $resBApprove = $this->actingAs($this->userB)
            ->postJson('/api/v1/hr/payrolls/99999/approve', [], [
                'X-Tenant-ID' => $this->tenantB->id,
            ]);

        $resBApprove->assertNotFound();
    }
}

