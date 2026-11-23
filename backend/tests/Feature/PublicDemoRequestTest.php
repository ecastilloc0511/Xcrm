<?php

namespace Tests\Feature;

use App\Models\DemoRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicDemoRequestTest extends TestCase
{
    use RefreshDatabase;

    public function test_visitor_can_submit_valid_demo_request(): void
    {
        $payload = [
            'name' => 'Carlos Morales',
            'company_name' => 'Distribuidora del Valle S.A.',
            'email' => 'cmorales@distdelvalle.gt',
            'phone' => '+502 2345-6789',
            'employees_range' => '6-20',
            'notes' => 'Nos interesa cotizar el plan profesional con facturación FEL y 5 vendedores.',
        ];

        $response = $this->postJson('/api/v1/public/demo-requests', $payload);

        $response->assertCreated();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.name', 'Carlos Morales');
        $response->assertJsonPath('data.company_name', 'Distribuidora del Valle S.A.');

        $this->assertDatabaseHas('demo_requests', [
            'email' => 'cmorales@distdelvalle.gt',
            'company_name' => 'Distribuidora del Valle S.A.',
            'status' => 'pending',
            'employees_range' => '6-20',
        ]);
    }

    public function test_rejects_invalid_demo_request_without_required_fields(): void
    {
        $response = $this->postJson('/api/v1/public/demo-requests', [
            'name' => '',
            'email' => 'not-an-email',
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['name', 'company_name', 'email', 'phone']);
    }
}
