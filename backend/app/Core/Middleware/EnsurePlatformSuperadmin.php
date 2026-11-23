<?php

namespace App\Core\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePlatformSuperadmin
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user || !$user->isSuperadmin()) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'PLATFORM_ACCESS_DENIED',
                    'message' => 'Acceso denegado: esta operación requiere privilegios de superadministrador de la plataforma.',
                ],
            ], 403);
        }

        return $next($request);
    }
}
