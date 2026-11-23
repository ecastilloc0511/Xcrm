<?php

use App\Core\Middleware\CheckModuleActive;
use App\Core\Middleware\EnsureTenantAccess;
use App\Core\Middleware\TenantResolutionMiddleware;
use App\Http\Middleware\CheckTenantQuota;
use App\Http\Middleware\SecurityHeadersMiddleware;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->prependToGroup('api', TenantResolutionMiddleware::class);
        $middleware->appendToGroup('api', SecurityHeadersMiddleware::class);
        $middleware->alias([
            'tenant.member' => EnsureTenantAccess::class,
            'module.active' => CheckModuleActive::class,
            'quota' => CheckTenantQuota::class,
            'platform.superadmin' => \App\Core\Middleware\EnsurePlatformSuperadmin::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
