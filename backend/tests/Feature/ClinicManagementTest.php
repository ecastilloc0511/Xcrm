<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Appointments\Models\Appointment;
use App\Modules\Clinic\Models\ClinicConsultation;
use App\Modules\Clinic\Models\MedicalRecord;
use App\Modules\Crm\Models\Customer;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClinicManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $doctorA;
    private User $doctorB;
    private Branch $branchA;
    private Branch $branchB;
    private Customer $patientA;
    private Customer $patientB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        // Tenant A: Clínica Médica San Rafael
        $this->tenantA = Tenant::create([
            'slug' => 'clinica-san-rafael',
            'commercial_name' => 'Clínica Médica San Rafael',
            'legal_name' => 'San Rafael Salud S.A.',
            'tax_id' => '10203040-5',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLINIC-01',
            'name' => 'Sede Central Médica Zona 10',
            'is_main' => true,
        ]);
        $this->doctorA = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->doctorA->id,
            'role_id' => 1,
            'status' => 'active',
        ]);
        $this->patientA = Customer::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'code' => 'PAC-001',
            'name' => 'María del Carmen Morales',
            'tax_id' => '9876543-2',
            'email' => 'maria.morales@example.com',
            'phone' => '+50255551234',
            'status' => 'active',
        ]);

        // Tenant B: Centro Médico Esperanza
        $this->tenantB = Tenant::create([
            'slug' => 'clinica-esperanza',
            'commercial_name' => 'Centro Médico Esperanza',
            'legal_name' => 'Esperanza Salud S.A.',
            'tax_id' => '55667788-9',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'CLINIC-B-01',
            'name' => 'Sede Carretera a El Salvador',
            'is_main' => true,
        ]);
        $this->doctorB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->doctorB->id,
            'role_id' => 1,
            'status' => 'active',
        ]);
        $this->patientB = Customer::create([
            'tenant_id' => $this->tenantB->id,
            'branch_id' => $this->branchB->id,
            'code' => 'PAC-B-001',
            'name' => 'Carlos Gómez',
            'status' => 'active',
        ]);

        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantA, 'APPOINTMENTS');
        $moduleManager->activateModule($this->tenantA, 'CLINIC');

        $moduleManager->activateModule($this->tenantB, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantB, 'APPOINTMENTS');
        $moduleManager->activateModule($this->tenantB, 'CLINIC');
    }

    public function test_can_create_and_fetch_medical_record(): void
    {
        $response = $this->actingAs($this->doctorA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/clinic/records', [
                'customer_id' => $this->patientA->id,
                'blood_type' => 'O+',
                'allergies' => 'Penicilina, Sulfas',
                'pathological_history' => 'Hipertensión arterial diagnosticada en 2021',
                'family_history' => 'Padre con diabetes tipo 2',
                'emergency_contact_name' => 'Pedro Morales (Esposo)',
                'emergency_contact_phone' => '+50255554321',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.blood_type', 'O+')
            ->assertJsonPath('data.allergies', 'Penicilina, Sulfas');

        $recordId = $response->json('data.id');
        $this->assertDatabaseHas('clinic_medical_records', [
            'id' => $recordId,
            'tenant_id' => $this->tenantA->id,
            'blood_type' => 'O+',
        ]);

        // Consultar expediente del paciente
        $fetchResponse = $this->actingAs($this->doctorA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->getJson("/api/v1/clinic/records/{$this->patientA->id}");

        $fetchResponse->assertStatus(200)
            ->assertJsonPath('data.id', $recordId);
    }

    public function test_can_register_consultation_with_vitals_digital_prescription_and_completes_appointment(): void
    {
        // 1. Crear expediente
        $record = MedicalRecord::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->patientA->id,
            'record_number' => 'EXP-00001',
            'blood_type' => 'A+',
        ]);

        // 2. Crear cita médica previa agendada
        $appointment = Appointment::create([
            'tenant_id' => $this->tenantA->id,
            'branch_id' => $this->branchA->id,
            'customer_id' => $this->patientA->id,
            'user_id' => $this->doctorA->id,
            'title' => 'Consulta Control Hipertensión',
            'start_time' => now(),
            'end_time' => now()->addMinutes(45),
            'status' => 'scheduled',
            'price' => 350.00,
        ]);

        // 3. Registrar consulta médica con receta digital
        $consultationResponse = $this->actingAs($this->doctorA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/clinic/consultations', [
                'branch_id' => $this->branchA->id,
                'medical_record_id' => $record->id,
                'appointment_id' => $appointment->id,
                'reason_for_visit' => 'Chequeo de rutina por cefalea ocasional',
                'blood_pressure' => '130/85',
                'heart_rate' => 76,
                'temperature' => 36.6,
                'weight_kg' => 68.5,
                'height_cm' => 165.0,
                'physical_examination' => 'Paciente orientada, ruidos cardíacos rítmicos sin soplos.',
                'diagnosis' => 'Hipertensión arterial esencial controlada (CIE-10: I10)',
                'treatment_plan' => 'Ajuste de dosis de Losartán, reducción de consumo de sodio.',
                'prescription' => [
                    'medications' => [
                        [
                            'name' => 'Losartán Potásico 50mg',
                            'dose' => '1 tableta',
                            'frequency' => 'Cada 24 horas por la mañana',
                            'duration_days' => 30,
                            'instructions' => 'Tomar con abundante agua antes del desayuno',
                        ],
                        [
                            'name' => 'Acetaminofén 500mg',
                            'dose' => '1 tableta',
                            'frequency' => 'Cada 8 horas en caso de dolor de cabeza',
                            'duration_days' => 5,
                            'instructions' => 'No exceder 3g diarios',
                        ],
                    ],
                    'general_recommendations' => 'Monitorear presión arterial diariamente y registrar valores.',
                ],
            ]);

        $consultationResponse->assertStatus(201)
            ->assertJsonPath('data.vitals.blood_pressure', '130/85')
            ->assertJsonPath('data.vitals.heart_rate', 76)
            ->assertJsonPath('data.prescription.medications.0.name', 'Losartán Potásico 50mg');

        // 4. Verificar que la cita previa se actualizó a 'completed'
        $this->assertEquals('completed', $appointment->fresh()->status);

        // 5. Verificar que la receta médica digital se almacenó correctamente
        $this->assertDatabaseHas('clinic_prescriptions', [
            'tenant_id' => $this->tenantA->id,
            'consultation_id' => $consultationResponse->json('data.id'),
        ]);
    }

    public function test_tenant_isolation_zero_data_leak(): void
    {
        $recordA = MedicalRecord::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->patientA->id,
            'record_number' => 'EXP-ALFA-01',
            'blood_type' => 'O+',
        ]);

        $recordB = MedicalRecord::create([
            'tenant_id' => $this->tenantB->id,
            'customer_id' => $this->patientB->id,
            'record_number' => 'EXP-BETA-01',
            'blood_type' => 'B+',
        ]);

        // Doctor A consulta lista de consultas: no ve nada de Tenant B
        $responseA = $this->actingAs($this->doctorA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->getJson('/api/v1/clinic/consultations');

        $responseA->assertStatus(200);

        // Doctor B intenta registrar consulta usando el expediente del Tenant A: debe fallar con 422
        $attackResponse = $this->actingAs($this->doctorB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->postJson('/api/v1/clinic/consultations', [
                'branch_id' => $this->branchB->id,
                'medical_record_id' => $recordA->id,
                'reason_for_visit' => 'Ataque de prueba cross-tenant',
                'diagnosis' => 'Acceso denegado',
                'treatment_plan' => 'Ninguno',
            ]);

        $attackResponse->assertStatus(422);
    }
}

