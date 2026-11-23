<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Subscription;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use App\Modules\Fiscal\Models\CompanyFelConfig;
use App\Modules\Fiscal\Models\FelDocument;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class FelInfileIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Customer $customerA;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        // Tenant A
        $this->tenantA = Tenant::create([
            'slug' => 'empresa-fel-gt-a',
            'commercial_name' => 'Comercial Alfa Fel S.A.',
            'legal_name' => 'Comercial Alfa Guatemala S.A.',
            'tax_id' => '10293847-5',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Central Alfa',
            'code' => 'ALFA-01',
            'is_main' => true,
        ]);
        $this->userA = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'branch_id' => $branchA->id,
            'status' => 'active',
            'is_owner' => true,
        ]);
        Subscription::create([
            'tenant_id' => $this->tenantA->id,
            'plan_id' => 'enterprise',
            'status' => 'active',
            'starts_at' => now(),
        ]);
        $this->customerA = Customer::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLI-ALFA-01',
            'name' => 'Distribuidora Global S.A.',
            'tax_id' => '9876543-2',
            'email' => 'compras@distribuidoraglobal.gt',
            'address' => 'Zona 10, Ciudad de Guatemala',
        ]);

        // Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-fel-gt-b',
            'commercial_name' => 'Empresa Beta Ltda.',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'name' => 'Central Beta',
            'code' => 'BETA-01',
            'is_main' => true,
        ]);
        $this->userB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'branch_id' => $branchB->id,
            'status' => 'active',
            'is_owner' => true,
        ]);
        Subscription::create([
            'tenant_id' => $this->tenantB->id,
            'plan_id' => 'enterprise',
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'FEL_GT');
        $moduleManager->activateModule($this->tenantB, 'FEL_GT');

        // Configuración inicial de Tenant A
        CompanyFelConfig::create([
            'tenant_id' => $this->tenantA->id,
            'environment' => 'sandbox',
            'infile_signing_url' => 'https://feel.com.gt/sign',
            'infile_certifying_url' => 'https://feel.com.gt/certify',
            'infile_prefijo_ws' => 'DEMO_EMPRESA_A',
            'infile_llave_firma' => 'KEY_FIRMA_SECRET_TEST_123',
            'infile_llave_api' => 'KEY_API_SECRET_TEST_456',
            'nit_emisor' => '102938475',
            'nombre_emisor' => 'Comercial Alfa Guatemala S.A.',
            'nombre_comercial' => 'Alfa FEL',
            'afiliacion_iva' => 'GEN',
            'codigo_establecimiento' => '1',
            'correo_emisor' => 'facturacion@alfa.com.gt',
            'direccion' => 'Avenida Reforma 12-01, Zona 10',
            'codigo_postal' => '01010',
            'municipio' => 'GUATEMALA',
            'departamento' => 'GUATEMALA',
            'pais' => 'GT',
            'frases_config' => [
                ['tipo_frase' => '1', 'codigo_escenario' => '1'],
            ],
            'is_active' => true,
        ]);
    }

    public function test_can_save_and_retrieve_fel_config_with_encrypted_keys(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->getJson('/api/v1/fiscal/fel/config');

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.nit_emisor', '102938475');
        $response->assertJsonPath('data.has_llave_firma', true);
        $response->assertJsonPath('data.has_llave_api', true);
        $this->assertArrayNotHasKey('infile_llave_firma', $response->json('data'));

        // Actualizar configuración
        $updateResp = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->putJson('/api/v1/fiscal/fel/config', [
                'nit_emisor' => '102938475',
                'nombre_emisor' => 'Alfa Guatemala Renovado S.A.',
                'nombre_comercial' => 'Alfa Renovado',
                'afiliacion_iva' => 'PEQ',
                'infile_llave_firma' => 'NUEVA_LLAVE_FIRMA_SECRET_789',
            ]);

        $updateResp->assertOk();
        $config = CompanyFelConfig::where('tenant_id', $this->tenantA->id)->first();
        $this->assertEquals('PEQ', $config->afiliacion_iva);
        $this->assertEquals('NUEVA_LLAVE_FIRMA_SECRET_789', $config->infile_llave_firma);
    }

    public function test_can_issue_and_certify_fact_document_with_12_percent_iva(): void
    {
        Http::fake([
            'https://feel.com.gt/sign' => Http::response([
                'resultado' => true,
                'descripcion' => 'Firma realizada con éxito',
                'archivo' => base64_encode('<signedXml>SAT_TEST_SIGNATURE</signedXml>'),
            ], 200),
            'https://feel.com.gt/certify' => Http::response([
                'resultado' => true,
                'fecha' => '2026-11-20T17:00:00-06:00',
                'origen' => 'CERTIFICADOR',
                'descripcion' => 'Documento certificado con éxito',
                'uuid' => 'B2C3D4E5-F6A7-8901-BCDE-2345678901BC',
                'serie' => 'B2C3D4E5',
                'numero' => '987654321',
                'xml_certificado' => base64_encode('<certifiedXml>SAT_CERTIFIED_FACT</certifiedXml>'),
            ], 200),
        ]);

        $payload = [
            'tipo_dte' => 'FACT',
            'internal_code' => 'FAC-TEST-001',
            'receiver_tax_id' => '9876543-2',
            'receiver_name' => 'Distribuidora Global S.A.',
            'receiver_email' => 'compras@distribuidoraglobal.gt',
            'items' => [
                [
                    'bien_o_servicio' => 'S',
                    'cantidad' => 1,
                    'descripcion' => 'Servicio de Consultoría CRM Empresarial',
                    'precio_unitario' => 1120.00,
                    'descuento' => 0.00,
                ],
            ],
        ];

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/fiscal/fel/documents/issue', $payload);

        $response->assertCreated();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.estado', 'certified');
        $response->assertJsonPath('data.uuid_autorizacion', 'B2C3D4E5-F6A7-8901-BCDE-2345678901BC');
        $response->assertJsonPath('data.serie', 'B2C3D4E5');
        $response->assertJsonPath('data.numero_dte', '987654321');
        $response->assertJsonPath('data.total', 1120);
        $response->assertJsonPath('data.tax_total', 120);

        $doc = FelDocument::where('internal_code', 'FAC-TEST-001')->first();
        $this->assertNotNull($doc);
        $this->assertStringContainsString('Tipo="FACT"', $doc->xml_unsigned);
        $this->assertStringContainsString('<dte:Impuestos>', $doc->xml_unsigned);
        $this->assertStringContainsString('<dte:TotalImpuestos>', $doc->xml_unsigned);
        $this->assertStringContainsString('TipoFrase="1"', $doc->xml_unsigned);
    }

    public function test_can_issue_and_certify_fpeq_document_without_iva_and_with_exemption_phrase(): void
    {
        Http::fake([
            'https://feel.com.gt/sign' => Http::response([
                'resultado' => true,
                'archivo' => base64_encode('<signedXml>PEQ_SIGN</signedXml>'),
            ], 200),
            'https://feel.com.gt/certify' => Http::response([
                'resultado' => true,
                'uuid' => 'C3D4E5F6-A7B8-9012-CDEF-3456789012CD',
                'serie' => 'C3D4E5F6',
                'numero' => '876543210',
                'xml_certificado' => base64_encode('<certifiedXml>PEQ_CERT</certifiedXml>'),
            ], 200),
        ]);

        $payload = [
            'tipo_dte' => 'FPEQ',
            'internal_code' => 'PEQ-TEST-001',
            'receiver_tax_id' => 'CF',
            'receiver_name' => 'Consumidor Final',
            'items' => [
                [
                    'bien_o_servicio' => 'B',
                    'cantidad' => 2,
                    'descripcion' => 'Producto Artesanal Sin IVA',
                    'precio_unitario' => 150.00,
                    'descuento' => 0.00,
                ],
            ],
        ];

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/fiscal/fel/documents/issue', $payload);

        $response->assertCreated();
        $response->assertJsonPath('data.estado', 'certified');
        $response->assertJsonPath('data.total', 300);
        $response->assertJsonPath('data.tax_total', 0);

        $doc = FelDocument::where('internal_code', 'PEQ-TEST-001')->first();
        $this->assertStringContainsString('Tipo="FPEQ"', $doc->xml_unsigned);
        $this->assertStringContainsString('AfiliacionIVA="PEQ"', $doc->xml_unsigned);
        $this->assertStringNotContainsString('<dte:Impuestos>', $doc->xml_unsigned);
        $this->assertStringNotContainsString('<dte:TotalImpuestos>', $doc->xml_unsigned);
        $this->assertStringContainsString('TipoFrase="3"', $doc->xml_unsigned);
        $this->assertStringContainsString('CodigoEscenario="1"', $doc->xml_unsigned);
    }

    public function test_can_issue_and_certify_fcam_document_with_abonos_complement(): void
    {
        Http::fake([
            'https://feel.com.gt/sign' => Http::response([
                'resultado' => true,
                'archivo' => base64_encode('<signedXml>FCAM_SIGN</signedXml>'),
            ], 200),
            'https://feel.com.gt/certify' => Http::response([
                'resultado' => true,
                'uuid' => 'D4E5F6A7-B8C9-0123-DEFA-4567890123DE',
                'serie' => 'D4E5F6A7',
                'numero' => '765432109',
                'xml_certificado' => base64_encode('<certifiedXml>FCAM_CERT</certifiedXml>'),
            ], 200),
        ]);

        $payload = [
            'tipo_dte' => 'FCAM',
            'internal_code' => 'FCAM-TEST-001',
            'receiver_tax_id' => '9876543-2',
            'receiver_name' => 'Distribuidora Global S.A.',
            'items' => [
                [
                    'cantidad' => 1,
                    'descripcion' => 'Venta a crédito con cuotas',
                    'precio_unitario' => 2000.00,
                ],
            ],
            'complemento_data' => [
                'abonos' => [
                    [
                        'numero_abono' => 1,
                        'fecha_vencimiento' => '2026-12-20',
                        'monto' => 1000.00,
                    ],
                    [
                        'numero_abono' => 2,
                        'fecha_vencimiento' => '2027-01-20',
                        'monto' => 1000.00,
                    ],
                ],
            ],
        ];

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/fiscal/fel/documents/issue', $payload);

        $response->assertCreated();
        $response->assertJsonPath('data.estado', 'certified');

        $doc = FelDocument::where('internal_code', 'FCAM-TEST-001')->first();
        $this->assertStringContainsString('Tipo="FCAM"', $doc->xml_unsigned);
        $this->assertStringContainsString('IDComplemento="AbonosFacturaCambiaria"', $doc->xml_unsigned);
        $this->assertStringContainsString('<cfc:NumeroAbono>1</cfc:NumeroAbono>', $doc->xml_unsigned);
        $this->assertStringContainsString('<cfc:NumeroAbono>2</cfc:NumeroAbono>', $doc->xml_unsigned);
    }

    public function test_can_issue_and_certify_ncre_with_referencias_nota_complement_and_no_frases(): void
    {
        Http::fake([
            'https://feel.com.gt/sign' => Http::response([
                'resultado' => true,
                'archivo' => base64_encode('<signedXml>NCRE_SIGN</signedXml>'),
            ], 200),
            'https://feel.com.gt/certify' => Http::response([
                'resultado' => true,
                'uuid' => 'E5F6A7B8-C9D0-1234-EFAB-5678901234EF',
                'serie' => 'E5F6A7B8',
                'numero' => '654321098',
                'xml_certificado' => base64_encode('<certifiedXml>NCRE_CERT</certifiedXml>'),
            ], 200),
        ]);

        $payload = [
            'tipo_dte' => 'NCRE',
            'internal_code' => 'NC-TEST-001',
            'receiver_tax_id' => '9876543-2',
            'receiver_name' => 'Distribuidora Global S.A.',
            'items' => [
                [
                    'cantidad' => 1,
                    'descripcion' => 'Descuento por pronto pago sobre factura',
                    'precio_unitario' => 200.00,
                ],
            ],
            'complemento_data' => [
                'referencia_origen' => [
                    'numero_autorizacion_documento_origen' => 'B2C3D4E5-F6A7-8901-BCDE-2345678901BC',
                    'numero_documento_origen' => '987654321',
                    'serie_documento_origen' => 'B2C3D4E5',
                    'fecha_emision_documento_origen' => '2026-11-20',
                    'motivo_ajuste' => 'Descuento comercial posterior',
                ],
            ],
        ];

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/fiscal/fel/documents/issue', $payload);

        $response->assertCreated();
        $response->assertJsonPath('data.estado', 'certified');

        $doc = FelDocument::where('internal_code', 'NC-TEST-001')->first();
        $this->assertStringContainsString('Tipo="NCRE"', $doc->xml_unsigned);
        $this->assertStringNotContainsString('<dte:Frases>', $doc->xml_unsigned);
        $this->assertStringContainsString('IDComplemento="ReferenciasNota"', $doc->xml_unsigned);
        $this->assertStringContainsString('B2C3D4E5-F6A7-8901-BCDE-2345678901BC', $doc->xml_unsigned);
    }

    public function test_can_annul_certified_document_with_gt_anulacion_xml(): void
    {
        $doc = FelDocument::create([
            'tenant_id' => $this->tenantA->id,
            'tipo_dte' => 'FACT',
            'estado' => 'certified',
            'internal_code' => 'FAC-TO-ANNUL',
            'uuid_autorizacion' => 'F6A7B8C9-D0E1-2345-FABC-6789012345FA',
            'serie' => 'F6A7B8C9',
            'numero_dte' => '543210987',
            'fecha_emision' => now(),
            'fecha_certificacion' => now(),
            'receiver_tax_id' => 'CF',
            'receiver_name' => 'Consumidor Final',
            'total' => 500,
        ]);

        Http::fake([
            'https://feel.com.gt/sign' => Http::response([
                'resultado' => true,
                'archivo' => base64_encode('<signedXml>ANNUL_SIGN</signedXml>'),
            ], 200),
            'https://feel.com.gt/certify' => Http::response([
                'resultado' => true,
                'descripcion' => 'Anulación procesada exitosamente',
            ], 200),
        ]);

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson("/api/v1/fiscal/fel/documents/{$doc->id}/cancel", [
                'motivo_anulacion' => 'Error en nombre de razón social del cliente',
            ]);

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.estado', 'cancelled');
        $response->assertJsonPath('data.motivo_anulacion', 'Error en nombre de razón social del cliente');

        $doc->refresh();
        $this->assertEquals('cancelled', $doc->estado);
        $this->assertNotNull($doc->fecha_anulacion);
    }

    public function test_handles_infile_connection_failure_by_generating_9_digit_contingency(): void
    {
        Http::fake([
            'https://feel.com.gt/sign' => Http::response(['error' => 'Gateway Timeout'], 503),
        ]);

        $payload = [
            'tipo_dte' => 'FACT',
            'internal_code' => 'FAC-CONTINGENCY-01',
            'receiver_tax_id' => 'CF',
            'receiver_name' => 'Consumidor Final',
            'items' => [
                [
                    'cantidad' => 1,
                    'descripcion' => 'Item de emergencia',
                    'precio_unitario' => 100.00,
                ],
            ],
        ];

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/fiscal/fel/documents/issue', $payload);

        $this->assertTrue(in_array($response->status(), [500, 503]));

        $doc = FelDocument::where('internal_code', 'FAC-CONTINGENCY-01')->first();
        $this->assertNotNull($doc);
        $this->assertEquals('contingency', $doc->estado);
        $this->assertNotNull($doc->numero_acceso_contingencia);
        $this->assertEquals(9, strlen($doc->numero_acceso_contingencia));
        $this->assertTrue(is_numeric($doc->numero_acceso_contingencia));
    }

    public function test_multi_tenant_isolation_zero_leak(): void
    {
        $docA = FelDocument::create([
            'tenant_id' => $this->tenantA->id,
            'tipo_dte' => 'FACT',
            'estado' => 'certified',
            'internal_code' => 'FAC-TENANT-A-SECRET',
            'receiver_tax_id' => 'CF',
            'total' => 1000,
        ]);

        // Usuario B intenta consultar documento de Tenant A
        $response = $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->slug)
            ->getJson("/api/v1/fiscal/fel/documents/{$docA->id}");

        $response->assertNotFound();

        // Usuario B no ve documentos de Tenant A en listado
        $listResponse = $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->slug)
            ->getJson('/api/v1/fiscal/fel/documents');

        $listResponse->assertOk();
        $this->assertCount(0, $listResponse->json('data'));
    }
}
