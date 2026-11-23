<?php

use App\Http\Controllers\Api\V1\Auth\AuthController;
use App\Http\Controllers\Api\V1\Core\BranchController;
use App\Http\Controllers\Api\V1\Core\ModuleController;
use App\Http\Controllers\Api\V1\Core\SubscriptionController;
use App\Http\Controllers\Api\V1\Core\TenantController;
use App\Modules\Crm\Controllers\ActivityController;
use App\Modules\Crm\Controllers\CustomerController;
use App\Modules\Crm\Controllers\CrmImportExportController;
use App\Modules\Crm\Controllers\LeadController;
use App\Modules\Crm\Controllers\OpportunityController;
use App\Modules\Crm\Controllers\PipelineController;
use App\Modules\Crm\Controllers\QuoteController;
use App\Modules\Fiscal\Controllers\FelConfigController;
use App\Modules\Fiscal\Controllers\FelDocumentController;
use App\Modules\Fiscal\Controllers\InvoiceController;
use App\Modules\Inventory\Controllers\ProductController;
use App\Modules\Comms\Controllers\WhatsAppController;
use App\Modules\Ai\Controllers\AiController;
use App\Modules\Ai\Controllers\AiAgentController;
use App\Modules\Pos\Controllers\PosController;
use App\Modules\Appointments\Controllers\AppointmentController;
use App\Modules\Restaurant\Controllers\RestaurantController;
use App\Modules\Workshop\Controllers\WorkshopController;
use App\Modules\Clinic\Controllers\ClinicController;
use App\Modules\Purchases\Controllers\PurchaseController;
use App\Modules\Finance\Controllers\FinanceController;
use App\Modules\HR\Controllers\HRController;
use App\Modules\Integrations\Controllers\IntegrationController;
use App\Core\Controllers\TenantBrandingController;
use App\Core\Controllers\NotificationTemplateController;
use App\Core\Controllers\WebWidgetController;
use App\Core\Controllers\PublicWidgetController;
use App\Http\Controllers\PublicDemoRequestController;
use App\Core\Controllers\ExecutiveDashboardController;
use App\Core\Controllers\AdminPackageModuleController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Rutas públicas de autenticación (Rate-limited: 6 intentos por minuto para prevenir fuerza bruta)
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:6,1');

    // Branding público por empresa (para logins dinámicos, widgets web externos y cotizaciones públicas)
    Route::get('/branding/public/{identifier}', [TenantBrandingController::class, 'publicBranding']);

    // Webhook público para proveedores externos
    Route::post('/integrations/webhooks/{provider}', [IntegrationController::class, 'webhook'])->middleware('throttle:60,1');

    // Rutas públicas de Web Widget Embebible (Rate-limited: 60 peticiones/minuto por IP)
    Route::prefix('public/widget')->middleware('throttle:60,1')->group(function () {
        Route::get('{widget_key}/config', [PublicWidgetController::class, 'config']);
        Route::post('{widget_key}/init', [PublicWidgetController::class, 'init']);
        Route::post('{widget_key}/message', [PublicWidgetController::class, 'message']);
    });
    Route::get('/widget.js', [PublicWidgetController::class, 'script']);

    // Solicitud pública de Demostración Comercial (Landing page, Rate-limited: 5 peticiones cada 10 minutos)
    Route::post('/public/demo-requests', [PublicDemoRequestController::class, 'store'])->middleware('throttle:5,10');

    // Rutas autenticadas globales
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // Rutas bajo el alcance obligatorio del Tenant
        Route::middleware('tenant.member')->group(function () {
            Route::get('/tenants/current', [TenantController::class, 'current']);

            // Dashboard Corporativo & Ejecutivo (Multi-sucursal, Ventas, Gastos, Pipeline y Funnel)
            Route::get('/dashboard/executive', [ExecutiveDashboardController::class, 'metrics']);

            Route::get('/branches', [BranchController::class, 'index']);
            Route::post('/branches', [BranchController::class, 'store'])->middleware('quota:branches');

            // Suscripciones y planes
            Route::get('/subscriptions/current', [SubscriptionController::class, 'current']);
            Route::get('/subscriptions/plans', [SubscriptionController::class, 'plans']);
            Route::post('/subscriptions/change-plan', [SubscriptionController::class, 'changePlan']);
            Route::post('/subscriptions/cancel', [SubscriptionController::class, 'cancel']);

            // Catálogo y gestión de módulos
            Route::get('/modules', [ModuleController::class, 'index']);
            Route::post('/modules/request-activation', [AdminPackageModuleController::class, 'requestActivation']);
            Route::post('/modules/{code}/activate', [ModuleController::class, 'activate']);
            Route::post('/modules/{code}/deactivate', [ModuleController::class, 'deactivate']);

            // Gestión Superadmin: Precios de Paquetes y Autorización de Módulos Adicionales (Gated by platform.superadmin)
            Route::prefix('admin')->middleware('platform.superadmin')->group(function () {
                Route::get('/packages', [AdminPackageModuleController::class, 'getPackages']);
                Route::put('/packages/{id}', [AdminPackageModuleController::class, 'updatePackagePrice']);
                Route::get('/modules', [AdminPackageModuleController::class, 'getAddonModules']);
                Route::put('/modules/{id}/price', [AdminPackageModuleController::class, 'updateModulePrice']);
                Route::get('/modules/requests', [AdminPackageModuleController::class, 'getPendingRequests']);
                Route::post('/modules/{tenantModuleId}/authorize', [AdminPackageModuleController::class, 'authorizeActivation']);
                Route::post('/modules/{tenantModuleId}/reject', [AdminPackageModuleController::class, 'rejectActivation']);
            });

            // Módulo CRM Core: Clientes y Contactos (Gated by CRM_CLIENTS)
            Route::middleware('module.active:CRM_CLIENTS')->group(function () {
                Route::post('crm/customers/import/preview', [CrmImportExportController::class, 'preview']);
                Route::post('crm/customers/import', [CrmImportExportController::class, 'importCustomers']);
                Route::get('crm/customers/export', [CrmImportExportController::class, 'exportCustomers']);
                Route::get('crm/customers/{customer}/full-profile', [CustomerController::class, 'fullProfile']);
                Route::apiResource('crm/customers', CustomerController::class);
            });

            // Módulo CRM Core: Prospectos (Gated by CRM_LEADS)
            Route::middleware('module.active:CRM_LEADS')->group(function () {
                Route::post('crm/leads/import/preview', [CrmImportExportController::class, 'preview']);
                Route::post('crm/leads/import', [CrmImportExportController::class, 'importLeads']);
                Route::get('crm/leads/export', [CrmImportExportController::class, 'exportLeads']);
                Route::post('crm/leads/{lead}/convert', [LeadController::class, 'convert']);
                Route::apiResource('crm/leads', LeadController::class);
            });

            // Módulo CRM Core: Embudos de Venta (Gated by CRM_PIPELINES)
            Route::middleware('module.active:CRM_PIPELINES')->group(function () {
                Route::get('crm/pipelines', [PipelineController::class, 'index']);
            });

            // Módulo CRM Core: Oportunidades de Venta (Gated by CRM_OPPORTUNITIES)
            Route::middleware('module.active:CRM_OPPORTUNITIES')->group(function () {
                Route::post('crm/opportunities/{opportunity}/won', [OpportunityController::class, 'won']);
                Route::post('crm/opportunities/{opportunity}/lost', [OpportunityController::class, 'lost']);
                Route::post('crm/opportunities/{opportunity}/move-stage', [OpportunityController::class, 'moveStage']);
                Route::apiResource('crm/opportunities', OpportunityController::class);
            });

            // Módulo CRM Core: Tareas y Actividades (Gated by CRM_ACTIVITIES)
            Route::middleware('module.active:CRM_ACTIVITIES')->group(function () {
                Route::post('crm/activities/{activity}/complete', [ActivityController::class, 'complete']);
                Route::apiResource('crm/activities', ActivityController::class);
            });

            // Módulo CRM Core: Cotizaciones y Propuestas (Gated by CRM_QUOTES)
            Route::middleware('module.active:CRM_QUOTES')->group(function () {
                Route::get('/crm/quotes-preview', [ModuleController::class, 'sampleProtectedResource']);
                Route::post('crm/quotes/{quote}/send', [QuoteController::class, 'send']);
                Route::post('crm/quotes/{quote}/accept', [QuoteController::class, 'accept']);
                Route::post('crm/quotes/{quote}/reject', [QuoteController::class, 'reject']);
                Route::apiResource('crm/quotes', QuoteController::class);
            });

            // Módulo Fiscal: Facturación Electrónica SAT Guatemala (Gated by FEL_GT)
            Route::middleware('module.active:FEL_GT')->group(function () {
                // Configuración FEL INFILE
                Route::get('fiscal/fel/config', [FelConfigController::class, 'show']);
                Route::put('fiscal/fel/config', [FelConfigController::class, 'storeOrUpdate']);
                Route::post('fiscal/fel/test-connection', [FelConfigController::class, 'testConnection']);

                // Gestión de Documentos FEL DTE
                Route::get('fiscal/fel/documents', [FelDocumentController::class, 'index']);
                Route::post('fiscal/fel/documents/issue', [FelDocumentController::class, 'issue']);
                Route::get('fiscal/fel/documents/{id}', [FelDocumentController::class, 'show']);
                Route::get('fiscal/fel/documents/{id}/xml', [FelDocumentController::class, 'getXml']);
                Route::post('fiscal/fel/documents/{id}/cancel', [FelDocumentController::class, 'cancel']);
                Route::post('fiscal/fel/documents/{id}/retry', [FelDocumentController::class, 'retry']);

                // Facturas internas y emisión directa
                Route::post('fiscal/invoices/{invoice}/certify', [InvoiceController::class, 'certify']);
                Route::post('fiscal/invoices/{invoice}/annul', [InvoiceController::class, 'annul']);
                Route::post('fiscal/invoices/from-quote/{quote}', [InvoiceController::class, 'fromQuote']);
                Route::apiResource('fiscal/invoices', InvoiceController::class);
            });

            // Módulo Inventario: Catálogo de Productos y Existencias Multialmacén (Gated by INVENTORY)
            Route::middleware('module.active:INVENTORY')->group(function () {
                Route::get('inventory/categories', [ProductController::class, 'categories']);
                Route::post('inventory/categories', [ProductController::class, 'storeCategory']);
                Route::post('inventory/products/{product}/adjust-stock', [ProductController::class, 'adjustStock']);
                Route::get('inventory/products/{product}/kardex', [ProductController::class, 'kardex']);
                Route::apiResource('inventory/products', ProductController::class);
            });

            // Módulo Comunicaciones: Integración WhatsApp Business API (Gated by WHATSAPP)
            Route::middleware('module.active:WHATSAPP')->group(function () {
                Route::get('comms/whatsapp/conversations', [WhatsAppController::class, 'conversations']);
                Route::get('comms/whatsapp/conversations/{conversation}/messages', [WhatsAppController::class, 'messages']);
                Route::post('comms/whatsapp/send', [WhatsAppController::class, 'send']);
                Route::post('comms/whatsapp/send-template', [WhatsAppController::class, 'sendTemplate']);
                Route::get('comms/whatsapp/templates', [WhatsAppController::class, 'templates']);
                Route::post('comms/whatsapp/templates', [WhatsAppController::class, 'storeTemplate']);
                Route::post('comms/whatsapp/simulate-inbound', [WhatsAppController::class, 'simulateInbound']);
            });

            // Módulo Inteligencia Artificial: Agente Comercial Autónomo (Gated by AI_AGENT)
            Route::middleware('module.active:AI_AGENT')->group(function () {
                Route::post('ai/chat', [AiController::class, 'chat']);
                Route::get('ai/conversations', [AiController::class, 'conversations']);
                Route::get('ai/conversations/{conversation}/messages', [AiController::class, 'messages']);
                Route::get('ai/usage', [AiController::class, 'usage']);

                // Motor de Agentes IA (Orquestación, Prompts vX, RAG y Herramientas Seguras)
                Route::get('ai/agents', [AiAgentController::class, 'index']);
                Route::post('ai/agents', [AiAgentController::class, 'store']);
                Route::get('ai/agents/{id}', [AiAgentController::class, 'show']);
                Route::put('ai/agents/{id}', [AiAgentController::class, 'update']);
                Route::delete('ai/agents/{id}', [AiAgentController::class, 'destroy']);
                Route::get('ai/agents/{id}/prompts', [AiAgentController::class, 'getPrompts']);
                Route::post('ai/agents/{id}/prompts', [AiAgentController::class, 'publishPrompt']);
                Route::post('ai/agents/{id}/prompts/{version}/restore', [AiAgentController::class, 'restorePrompt']);
                Route::get('ai/agents/{id}/knowledge', [AiAgentController::class, 'getKnowledge']);
                Route::post('ai/agents/{id}/knowledge', [AiAgentController::class, 'storeKnowledge']);
                Route::delete('ai/agents/{id}/knowledge/{itemId}', [AiAgentController::class, 'destroyKnowledge']);
                Route::post('ai/agents/{id}/test-chat', [AiAgentController::class, 'testChat']);
                Route::get('ai/agents/{id}/usage', [AiAgentController::class, 'getUsage']);
            });

            // Módulo Punto de Venta: POS y Turnos de Caja (Gated by POS)
            Route::middleware('module.active:POS')->group(function () {
                Route::get('pos/active-shift', [PosController::class, 'activeShift']);
                Route::post('pos/open-shift', [PosController::class, 'openShift']);
                Route::post('pos/close-shift', [PosController::class, 'closeShift']);
                Route::get('pos/orders', [PosController::class, 'orders']);
                Route::get('pos/orders/{order}', [PosController::class, 'show']);
                Route::post('pos/checkout', [PosController::class, 'checkout']);
            });

            // Módulo Operaciones: Agenda y Citas Especializadas (Gated by APPOINTMENTS)
            Route::middleware('module.active:APPOINTMENTS')->group(function () {
                Route::get('appointments', [AppointmentController::class, 'index']);
                Route::post('appointments', [AppointmentController::class, 'store']);
                Route::get('appointments/{appointment}', [AppointmentController::class, 'show']);
                Route::post('appointments/{appointment}/status', [AppointmentController::class, 'updateStatus']);
                Route::post('appointments/{appointment}/send-reminder', [AppointmentController::class, 'sendReminder']);
            });

            // Módulo Gastronomía: Restaurante, Mesas y Comandas (Gated by RESTAURANT)
            Route::middleware('module.active:RESTAURANT')->group(function () {
                Route::get('restaurant/tables', [RestaurantController::class, 'indexTables']);
                Route::post('restaurant/tables', [RestaurantController::class, 'storeTable']);
                Route::post('restaurant/orders/open', [RestaurantController::class, 'openOrder']);
                Route::post('restaurant/orders/{order}/items', [RestaurantController::class, 'addItems']);
                Route::post('restaurant/items/{item}/kitchen-status', [RestaurantController::class, 'updateKitchenStatus']);
                Route::post('restaurant/orders/{order}/bill', [RestaurantController::class, 'billOrder']);
            });

            // Módulo Taller Mecánico, Reparaciones y Órdenes de Trabajo (Gated by WORKSHOP)
            Route::middleware('module.active:WORKSHOP')->group(function () {
                Route::get('workshop/orders', [WorkshopController::class, 'indexOrders']);
                Route::post('workshop/orders', [WorkshopController::class, 'storeOrder']);
                Route::get('workshop/orders/{order}', [WorkshopController::class, 'showOrder']);
                Route::post('workshop/orders/{order}/items', [WorkshopController::class, 'addItems']);
                Route::post('workshop/orders/{order}/status', [WorkshopController::class, 'updateStatus']);
                Route::post('workshop/assets', [WorkshopController::class, 'storeAsset']);
                Route::get('workshop/customers/{customer}/assets', [WorkshopController::class, 'customerAssets']);
            });

            // Módulo Clínicas, Expedientes Médicos y Recetas Digitales (Gated by CLINIC)
            Route::middleware('module.active:CLINIC')->group(function () {
                Route::get('clinic/consultations', [ClinicController::class, 'indexConsultations']);
                Route::post('clinic/consultations', [ClinicController::class, 'storeConsultation']);
                Route::get('clinic/consultations/{consultation}', [ClinicController::class, 'showConsultation']);
                Route::post('clinic/records', [ClinicController::class, 'storeRecord']);
                Route::get('clinic/records/{customer}', [ClinicController::class, 'showRecord']);
            });

            // Módulo Compras, Proveedores y Recepción de Mercancía (Gated by PURCHASES)
            Route::middleware('module.active:PURCHASES')->group(function () {
                Route::get('purchases/suppliers', [PurchaseController::class, 'indexSuppliers']);
                Route::post('purchases/suppliers', [PurchaseController::class, 'storeSupplier']);
                Route::get('purchases/orders', [PurchaseController::class, 'indexOrders']);
                Route::post('purchases/orders', [PurchaseController::class, 'storeOrder']);
                Route::get('purchases/orders/{order}', [PurchaseController::class, 'showOrder']);
                Route::post('purchases/orders/{order}/approve', [PurchaseController::class, 'approveOrder']);
                Route::post('purchases/orders/{order}/receive', [PurchaseController::class, 'receiveOrder']);
            });

            // Módulo Finanzas, Tesorería, CxC y CxP (Gated by FINANCE)
            Route::middleware('module.active:FINANCE')->group(function () {
                Route::get('finance/accounts', [FinanceController::class, 'accounts']);
                Route::post('finance/accounts', [FinanceController::class, 'storeAccount']);
                Route::get('finance/receivables', [FinanceController::class, 'receivables']);
                Route::post('finance/receivables', [FinanceController::class, 'storeReceivable']);
                Route::post('finance/receivables/{id}/payments', [FinanceController::class, 'recordReceivablePayment']);
                Route::get('finance/payables', [FinanceController::class, 'payables']);
                Route::post('finance/payables', [FinanceController::class, 'storePayable']);
                Route::post('finance/payables/{id}/payments', [FinanceController::class, 'recordPayablePayment']);
                Route::get('finance/cash-flow', [FinanceController::class, 'cashFlow']);
                Route::post('finance/cash-flow', [FinanceController::class, 'recordDirectCashFlow']);
                Route::get('finance/summary', [FinanceController::class, 'summary']);
            });

            // Módulo Recursos Humanos, Empleados y Planilla (Gated by HUMAN_RESOURCES)
            Route::middleware('module.active:HUMAN_RESOURCES')->group(function () {
                Route::get('hr/employees', [HRController::class, 'employees']);
                Route::post('hr/employees', [HRController::class, 'storeEmployee']);
                Route::get('hr/payrolls', [HRController::class, 'payrolls']);
                Route::post('hr/payrolls/generate', [HRController::class, 'generatePayroll']);
                Route::post('hr/payrolls/{id}/approve', [HRController::class, 'approvePayroll']);
                Route::post('hr/payrolls/{id}/disburse', [HRController::class, 'disbursePayroll']);
                Route::post('hr/attendance', [HRController::class, 'storeAttendance']);
                Route::get('hr/summary', [HRController::class, 'summary']);
            });

            // Integration Hub (Catálogo central y gestión de conectores por tenant)
            Route::get('integrations/providers', [IntegrationController::class, 'providers']);
            Route::get('integrations/connections', [IntegrationController::class, 'connections']);
            Route::post('integrations/connections', [IntegrationController::class, 'connect']);
            Route::post('integrations/connections/{id}/test', [IntegrationController::class, 'test']);
            Route::delete('integrations/connections/{id}', [IntegrationController::class, 'disconnect']);

            // Tenant Branding Engine (Identidad visual, logotipo, colores y temas)
            Route::get('branding', [TenantBrandingController::class, 'show']);
            Route::put('branding', [TenantBrandingController::class, 'update']);
            Route::post('branding/assets', [TenantBrandingController::class, 'uploadAsset']);
            Route::post('branding/reset', [TenantBrandingController::class, 'reset']);

            // Sistema de Plantillas y Notificaciones Multicanal
            Route::get('templates', [NotificationTemplateController::class, 'index']);
            Route::get('templates/dispatches', [NotificationTemplateController::class, 'dispatches']);
            Route::get('templates/{code}', [NotificationTemplateController::class, 'show']);
            Route::put('templates/{code}', [NotificationTemplateController::class, 'update']);
            Route::post('templates/{code}/preview', [NotificationTemplateController::class, 'preview']);
            Route::post('templates/{code}/send-test', [NotificationTemplateController::class, 'sendTest']);
            Route::post('templates/{code}/reset', [NotificationTemplateController::class, 'reset']);

            // Widget Web Embebible (Constructor y gestión de widgets)
            Route::apiResource('widgets', WebWidgetController::class);
            Route::post('widgets/{id}/toggle', [WebWidgetController::class, 'toggle']);
            Route::get('widgets/{id}/sessions', [WebWidgetController::class, 'sessions']);
        });
    });
});
