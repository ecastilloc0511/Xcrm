<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Appointments\Models\Appointment;
use App\Modules\Crm\Models\Customer;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AppointmentManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Branch $branchA;
    private Branch $branchB;
    private Customer $customerA;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        // Tenant A
        $this->tenantA = Tenant::create([
            'slug' => 'clinica-alfa',
            'commercial_name' => 'Clínica & Servicios Alfa',
            'legal_name' => 'Clínica & Servicios Alfa S.A.',
            'tax_id' => '11221122-3',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'SEDE-01',
            'name' => 'Sede Zona Médica',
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
            'code' => 'PAC-001',
            'name' => 'Paciente Juan Pérez',
            'tax_id' => '99889988-1',
            'phone' => '+50255554321',
            'status' => 'active',
        ]);

        // Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'barberia-beta',
            'commercial_name' => 'Barbería Beta Club',
            'legal_name' => 'Barbería Beta Club S.A.',
            'tax_id' => '44554455-6',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'SEDE-02',
            'name' => 'Sede Barbería Beta',
            'is_main' => true,
        ]);
        $this->userB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'role_id' => 1,
            'status' => 'active',
        ]);

        // Activate CRM_CLIENTS and APPOINTMENTS for Tenant A
        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantA, 'APPOINTMENTS');
    }

    public function test_can_schedule_appointment_and_detects_specialist_calendar_overlap(): void
    {
        // 1. Schedule appointment from 10:00 to 11:00
        $response = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/appointments', [
                'branch_id' => $this->branchA->id,
                'customer_id' => $this->customerA->id,
                'user_id' => $this->userA->id,
                'title' => 'Consulta Médica General Especializada',
                'start_time' => '2026-11-15 10:00:00',
                'end_time' => '2026-11-15 11:00:00',
                'price' => 350.00,
                'notes' => 'Primera consulta del paciente',
            ]);

        $response->assertStatus(201);
        $appointmentId = $response->json('data.id');
        $this->assertEquals('scheduled', $response->json('data.status'));
        $this->assertEquals(350.00, (float) $response->json('data.price'));

        // 2. Attempt to schedule overlapping appointment for same specialist (10:30 to 11:30)
        $overlapResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/appointments', [
                'branch_id' => $this->branchA->id,
                'customer_id' => $this->customerA->id,
                'user_id' => $this->userA->id, // Same specialist!
                'title' => 'Consulta de Seguimiento Solapada',
                'start_time' => '2026-11-15 10:30:00', // Overlaps!
                'end_time' => '2026-11-15 11:30:00',
                'price' => 200.00,
            ]);

        $overlapResponse->assertStatus(500); // Throws InvalidArgumentException caught as error response

        // 3. Update Status to confirmed
        $statusResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson("/api/v1/appointments/{$appointmentId}/status", [
                'status' => 'confirmed',
            ]);

        $statusResponse->assertStatus(200);
        $this->assertEquals('confirmed', $statusResponse->json('data.status'));
    }

    public function test_tenant_isolation_zero_leak_on_appointments(): void
    {
        // Appointment belongs to Tenant A
        $apptA = Appointment::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'customer_id' => $this->customerA->id,
            'user_id' => $this->userA->id,
            'title' => 'Cita Confidencial Paciente A',
            'start_time' => '2026-11-20 14:00:00',
            'end_time' => '2026-11-20 15:00:00',
            'status' => 'scheduled',
        ]);

        // Activate APPOINTMENTS for Tenant B
        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantB, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantB, 'APPOINTMENTS');

        // Tenant B attempts to view Tenant A's appointment -> 404 Not Found (Zero-Leak)
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson("/api/v1/appointments/{$apptA->id}")
            ->assertStatus(404);

        // Tenant B lists appointments -> receives 0 appointments
        $listB = $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson('/api/v1/appointments');

        $listB->assertStatus(200);
        $this->assertCount(0, $listB->json('data'));

        // Tenant B attempts to schedule referencing Customer from Tenant A -> 422 Unprocessable
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->postJson('/api/v1/appointments', [
                'branch_id' => $this->branchB->id,
                'customer_id' => $this->customerA->id, // belongs to Tenant A!
                'title' => 'Intento IDOR',
                'start_time' => '2026-11-20 16:00:00',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['customer_id']);
    }

    public function test_appointment_routes_blocked_when_module_inactive(): void
    {
        // Tenant B has NOT activated APPOINTMENTS
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson('/api/v1/appointments')
            ->assertStatus(403)
            ->assertJson([
                'error' => [
                    'code' => 'MODULE_NOT_ACTIVE',
                ],
            ]);
    }
}

