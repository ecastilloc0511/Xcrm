<?php

use App\Http\Controllers\Api\V1\Auth\AuthController;
use App\Http\Controllers\Api\V1\Core\BranchController;
use App\Http\Controllers\Api\V1\Core\ModuleController;
use App\Http\Controllers\Api\V1\Core\TenantController;
use App\Modules\Crm\Controllers\CustomerController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Rutas públicas de autenticación
    Route::post('/auth/login', [AuthController::class, 'login']);

    // Rutas autenticadas globales
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // Rutas bajo el alcance obligatorio del Tenant
        Route::middleware('tenant.member')->group(function () {
            Route::get('/tenants/current', [TenantController::class, 'current']);
            Route::get('/branches', [BranchController::class, 'index']);
            Route::post('/branches', [BranchController::class, 'store']);

            // Catálogo y gestión de módulos
            Route::get('/modules', [ModuleController::class, 'index']);
            Route::post('/modules/{code}/activate', [ModuleController::class, 'activate']);
            Route::post('/modules/{code}/deactivate', [ModuleController::class, 'deactivate']);

            // Módulo CRM Core: Clientes y Contactos (Gated by CRM_CLIENTS)
            Route::middleware('module.active:CRM_CLIENTS')->group(function () {
                Route::apiResource('crm/customers', CustomerController::class);
            });

            // Endpoint de demostración de cotizaciones (Gated by CRM_QUOTES)
            Route::middleware('module.active:CRM_QUOTES')->group(function () {
                Route::get('/crm/quotes-preview', [ModuleController::class, 'sampleProtectedResource']);
            });
        });
    });
});
