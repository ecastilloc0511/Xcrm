<?php

namespace Tests\Feature;

use App\Core\Models\Permission;
use App\Core\Models\Role;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Models\WebWidget;
use App\Core\Models\WebWidgetSession;
use App\Core\Services\ModuleManager;
use App\Core\Services\SafeTemplateHtml;
use App\Core\Services\TemplateEngineService;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use App\Modules\Crm\Services\CrmCsvDataService;
use App\Modules\Fiscal\Models\Invoice;
use App\Modules\Integrations\Connectors\WhatsAppConnector;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\NotificationTemplateSeeder;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class SecurityRemediationTest extends TestCase
{
    use RefreshDatabase;

    private function tenant(string $slug): Tenant
    {
        return Tenant::create(['slug' => $slug, 'commercial_name' => $slug, 'status' => 'active', 'currency' => 'GTQ']);
    }

    private function grant(TenantUser $membership, string $code): void
    {
        $role = Role::create(['tenant_id' => $membership->tenant_id, 'slug' => 'limited-'.uniqid(), 'name' => 'Limited']);
        $permission = Permission::firstOrCreate(['code' => $code], ['name' => $code, 'module' => 'CORE']);
        $role->permissions()->attach($permission);
        $membership->roles()->attach($role);
    }

    public function test_members_without_permissions_cannot_administer_sensitive_tenant_resources(): void
    {
        $tenant = $this->tenant('limited');
        $user = User::factory()->create();
        TenantUser::create(['tenant_id' => $tenant->id, 'user_id' => $user->id, 'status' => 'active']);
        $this->actingAs($user)->withHeader('X-Tenant-ID', $tenant->id);
        foreach (['subscriptions/cancel', 'templates/welcome/preview', 'integrations/connections', 'hr/payrolls/generate'] as $path) {
            $this->postJson('/api/v1/'.$path, [])->assertForbidden();
        }
        $this->getJson('/api/v1/hr/employees')->assertForbidden();
        $this->getJson('/api/v1/finance/accounts')->assertForbidden();
    }

    public function test_read_permission_does_not_allow_writes_exports_or_transfer_to_another_tenant(): void
    {
        $this->seed(ModuleCatalogSeeder::class);
        $a = $this->tenant('permission-a');
        $b = $this->tenant('permission-b');
        app(ModuleManager::class)->activateModule($a, 'CRM_CLIENTS');
        app(ModuleManager::class)->activateModule($b, 'CRM_CLIENTS');
        $user = User::factory()->create();
        $ma = TenantUser::create(['tenant_id' => $a->id, 'user_id' => $user->id, 'status' => 'active']);
        $mb = TenantUser::create(['tenant_id' => $b->id, 'user_id' => $user->id, 'status' => 'active']);
        $this->grant($ma, 'crm.clients.view');
        $own = Customer::create(['tenant_id' => $a->id, 'code' => 'A', 'name' => 'Own']);
        Invoice::create([
            'tenant_id' => $a->id, 'customer_id' => $own->id, 'internal_code' => 'PRIVATE-INVOICE',
            'receiver_name' => 'Own', 'status' => 'certified', 'total' => 1234,
        ]);
        $other = Customer::create(['tenant_id' => $b->id, 'code' => 'B', 'name' => 'Secret']);
        $this->actingAs($user)->withHeader('X-Tenant-ID', $a->id);
        $this->getJson('/api/v1/crm/customers')->assertOk()->assertJsonMissing(['name' => 'Secret']);
        $this->getJson('/api/v1/crm/customers/'.$other->id)->assertNotFound();
        $this->postJson('/api/v1/crm/customers', ['code' => 'X', 'name' => 'Denied'])->assertForbidden();
        $this->deleteJson('/api/v1/crm/customers/'.$own->id)->assertForbidden();
        $this->getJson('/api/v1/crm/customers/export')->assertForbidden();
        $this->getJson('/api/v1/crm/customers/'.$own->id.'/full-profile')->assertOk()
            ->assertJsonPath('data.invoices', [])
            ->assertJsonPath('data.quotes', [])
            ->assertJsonPath('data.financial_summary.total_invoiced', null)
            ->assertJsonPath('data.next_action', null);
        $this->grant($ma, 'fiscal.fel.view');
        $this->getJson('/api/v1/crm/customers/'.$own->id.'/full-profile')->assertOk()
            ->assertJsonPath('data.invoices.0.internal_code', 'PRIVATE-INVOICE')
            ->assertJsonPath('data.financial_summary.total_invoiced', 1234);
        $this->withHeader('X-Tenant-ID', $b->id)->getJson('/api/v1/crm/customers')->assertForbidden();
        $this->grant($mb, 'crm.clients.view');
        $this->getJson('/api/v1/crm/customers')->assertOk()->assertJsonMissing(['name' => 'Own']);
    }

    public function test_explicit_create_permission_preserves_legitimate_customer_creation(): void
    {
        $this->seed(ModuleCatalogSeeder::class);
        $tenant = $this->tenant('writer');
        app(ModuleManager::class)->activateModule($tenant, 'CRM_CLIENTS');
        $user = User::factory()->create();
        $membership = TenantUser::create(['tenant_id' => $tenant->id, 'user_id' => $user->id, 'status' => 'active']);
        $this->grant($membership, 'crm.clients.create');
        $this->actingAs($user)->withHeader('X-Tenant-ID', $tenant->id)
            ->postJson('/api/v1/crm/customers', ['code' => 'OK', 'name' => 'Allowed'])->assertCreated();
        $this->assertDatabaseHas('customers', ['tenant_id' => $tenant->id, 'code' => 'OK']);
    }

    public function test_template_parser_removes_active_content_but_keeps_email_layout(): void
    {
        $safe = app(SafeTemplateHtml::class)->sanitize('<table><tr><td style="color:#123456;padding:12px;background:url(https://evil.test)">Hello</td></tr></table><svg onload="alert(1)"></svg><img src="jav&#x61;script:alert(1)" onerror="alert(1)"><a href="https://example.test">Safe</a><iframe srcdoc="bad"></iframe>');
        $this->assertStringContainsString('<table>', $safe);
        $this->assertStringContainsString('padding:12px', $safe);
        $this->assertStringContainsString('https://example.test', $safe);
        foreach (['onerror', 'onload', 'javascript:', '<svg', '<iframe', 'url('] as $unsafe) {
            $this->assertStringNotContainsString($unsafe, $safe);
        }
    }

    public function test_template_variables_cannot_inject_html_attributes_urls_or_css(): void
    {
        $this->seed(NotificationTemplateSeeder::class);
        $tenant = $this->tenant('html-safe');
        $engine = app(TemplateEngineService::class);
        $preview = $engine->renderPreview($tenant->id, 'quote_generated', [
            'customer_name' => '<img src=x onerror=alert(1)>',
            'company_logo' => 'https://example.test/logo.png" onerror="alert(1)',
            'action_url' => 'javascript:alert(1)',
            'primary_color' => 'red;background:url(https://evil.test)',
        ]);
        $dom = new \DOMDocument;
        @$dom->loadHTML($preview['body_html']);
        $xpath = new \DOMXPath($dom);
        $this->assertSame(0, $xpath->query('//*[@onerror or @onload]')->length);
        $this->assertStringContainsString('&lt;img', $preview['body_html']);
        $this->assertStringNotContainsString('href="javascript:', $preview['body_html']);
        $this->assertStringNotContainsString('url(', $preview['body_html']);
    }

    public function test_unsigned_unknown_and_tampered_webhooks_never_persist(): void
    {
        config(['services.webhooks.meta_app_secret' => 'test-secret']);
        $this->postJson('/api/v1/integrations/webhooks/meta_whatsapp', ['object' => 'whatsapp'])->assertUnauthorized();
        $this->postJson('/api/v1/integrations/webhooks/unknown', [])->assertNotFound();
        $this->postJson('/api/v1/integrations/webhooks/stripe_payments', [])->assertNotFound();
        $this->postJson('/api/v1/integrations/webhooks/meta_whatsapp', ['object' => 'changed'], ['X-Hub-Signature-256' => 'sha256='.hash_hmac('sha256', '{}', 'test-secret')])->assertUnauthorized();
        $this->assertDatabaseCount('integration_webhook_logs', 0);
    }

    public function test_signed_raw_webhook_is_accepted_once_without_trusting_tenant_header(): void
    {
        config(['services.webhooks.meta_app_secret' => 'test-secret']);
        $tenant = $this->tenant('forged-header');
        $body = '{ "object": "whatsapp_business_account", "entry": [] }';
        $headers = ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json',
            'HTTP_X_TENANT_ID' => $tenant->id,
            'HTTP_X_HUB_SIGNATURE_256' => 'sha256='.hash_hmac('sha256', $body, 'test-secret')];
        $this->call('POST', '/api/v1/integrations/webhooks/meta_whatsapp', [], [], [], $headers, $body)->assertOk()->assertJsonPath('result.status', 'processed');
        $this->call('POST', '/api/v1/integrations/webhooks/meta_whatsapp', [], [], [], $headers, $body)->assertOk()->assertJsonPath('result.status', 'duplicate');
        $this->assertDatabaseCount('integration_webhook_logs', 1);
        $this->assertDatabaseHas('integration_webhook_logs', ['tenant_id' => null, 'status' => 'processed']);
    }

    public function test_webhook_fails_closed_without_secret_and_rejects_oversize_body(): void
    {
        config(['services.webhooks.meta_app_secret' => null]);
        $this->postJson('/api/v1/integrations/webhooks/meta_whatsapp', [])->assertStatus(503);
        $this->postJson('/api/v1/integrations/webhooks/meta_whatsapp', ['data' => str_repeat('x', 262145)])->assertStatus(413);
        $this->assertDatabaseCount('integration_webhook_logs', 0);
    }

    public function test_disabled_widget_and_expired_or_closed_sessions_cannot_receive_messages(): void
    {
        $tenant = $this->tenant('widget-safe');
        $widget = WebWidget::create(['tenant_id' => $tenant->id, 'name' => 'Safe widget', 'is_active' => true]);
        $url = '/api/v1/public/widget/'.$widget->widget_key;
        $token = $this->postJson($url.'/init')->assertOk()->json('data.session_token');
        $widget->update(['is_active' => false]);
        $this->postJson($url.'/init')->assertForbidden();
        $this->postJson($url.'/message', ['session_token' => $token, 'message' => 'blocked'])->assertForbidden();
        $widget->update(['is_active' => true]);
        $session = WebWidgetSession::where('session_token', $token)->firstOrFail();
        $session->update(['last_activity_at' => now()->subDays(2)]);
        $this->postJson($url.'/init', ['session_token' => $token])->assertForbidden();
        $this->postJson($url.'/message', ['session_token' => $token, 'message' => 'blocked'])->assertForbidden();
        $session->update(['last_activity_at' => now(), 'status' => 'closed']);
        $this->postJson($url.'/message', ['session_token' => $token, 'message' => 'blocked'])->assertForbidden();
        $this->assertDatabaseCount('web_widget_messages', 0);
    }

    public function test_csv_export_neutralizes_formula_cells_without_losing_regular_text(): void
    {
        $tenant = $this->tenant('export-safe');
        Customer::create(['tenant_id' => $tenant->id, 'code' => 'CSV', 'name' => '=1+1', 'phone' => '+50255551234']);
        $response = app(CrmCsvDataService::class)->exportCustomers($tenant);
        ob_start();
        $response->sendContent();
        $csv = ob_get_clean();
        $this->assertStringContainsString("'=1+1", $csv);
        $this->assertStringContainsString("'+50255551234", $csv);
        $this->assertStringContainsString('CSV', $csv);
    }

    public function test_production_mock_token_is_not_accepted_as_a_successful_connection(): void
    {
        $this->app->instance('env', 'production');
        Http::fake(['*' => Http::response([], 401)]);
        $result = (new WhatsAppConnector)->testConnection(['access_token' => 'mock_fake', 'phone_number_id' => '123']);
        $this->assertFalse($result['success']);
        Http::assertSentCount(1);
    }

    public function test_webhook_does_not_process_unsigned_query_parameters(): void
    {
        config(['services.webhooks.meta_app_secret' => 'test-secret']);
        $body = '{"entry":[]}';
        $this->call('POST', '/api/v1/integrations/webhooks/meta_whatsapp?object=forged', [], [], [], [
            'CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => 'sha256='.hash_hmac('sha256', $body, 'test-secret'),
        ], $body)->assertOk();
        $this->assertDatabaseHas('integration_webhook_logs', ['event_type' => 'event']);
        $this->assertDatabaseMissing('integration_webhook_logs', ['event_type' => 'forged']);
    }

    public function test_seeded_sales_role_can_read_pipelines_but_not_manage_subscriptions(): void
    {
        $this->seed([PermissionSeeder::class, RoleSeeder::class, ModuleCatalogSeeder::class]);
        $tenant = $this->tenant('sales-role');
        app(ModuleManager::class)->activateModule($tenant, 'CRM_PIPELINES');
        $user = User::factory()->create();
        $membership = TenantUser::create(['tenant_id' => $tenant->id, 'user_id' => $user->id, 'status' => 'active']);
        $membership->roles()->attach(Role::where('slug', 'sales-agent')->firstOrFail());
        $this->actingAs($user)->withHeader('X-Tenant-ID', $tenant->id)
            ->getJson('/api/v1/crm/pipelines')->assertOk();
        $this->postJson('/api/v1/subscriptions/cancel')->assertForbidden();
        $this->getJson('/api/v1/hr/employees')->assertForbidden();
    }

    public function test_role_from_another_tenant_cannot_grant_access_even_if_pivot_is_misassigned(): void
    {
        $a = $this->tenant('role-owner');
        $b = $this->tenant('role-target');
        $user = User::factory()->create();
        $ma = TenantUser::create(['tenant_id' => $a->id, 'user_id' => $user->id, 'status' => 'active']);
        $mb = TenantUser::create(['tenant_id' => $b->id, 'user_id' => $user->id, 'status' => 'active']);
        $this->grant($ma, 'tenant.settings.update');
        $mb->roles()->attach($ma->roles()->firstOrFail());
        $this->actingAs($user)->withHeader('X-Tenant-ID', $b->id)
            ->postJson('/api/v1/subscriptions/cancel')->assertForbidden();
    }

    public function test_widget_origin_and_shared_quota_are_checked_on_public_operations(): void
    {
        $tenant = $this->tenant('origin-safe');
        $widget = WebWidget::create(['tenant_id' => $tenant->id, 'name' => 'Restricted', 'is_active' => true, 'allowed_domains' => ['allowed.example']]);
        $url = '/api/v1/public/widget/'.$widget->widget_key;
        $this->postJson($url.'/init')->assertForbidden();
        $token = $this->postJson($url.'/init', [], ['Origin' => 'https://allowed.example'])->assertOk()->json('data.session_token');
        $this->postJson($url.'/message', ['session_token' => $token, 'message' => 'no'], ['Origin' => 'https://evil.example'])->assertForbidden();
        for ($i = 0; $i < 120; $i++) {
            RateLimiter::hit('public-widget:'.$widget->id, 60);
        }
        $this->postJson($url.'/init', [], ['Origin' => 'https://allowed.example'])->assertStatus(429);
        $this->assertDatabaseCount('web_widget_sessions', 1);
        $this->assertDatabaseCount('web_widget_messages', 0);
    }

    public function test_platform_privilege_is_not_mass_assignable(): void
    {
        $user = User::create(['name' => 'Member', 'email' => 'member@example.test', 'password' => 'test-password', 'is_superadmin' => true]);
        $this->assertFalse($user->fresh()->isSuperadmin());
    }
}
