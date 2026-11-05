<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeadersMiddleware
{
    /**
     * Aplica cabeceras de seguridad HTTP de grado bancario/empresarial a todas las respuestas.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // Protección contra Clickjacking
        $response->headers->set('X-Frame-Options', 'DENY');

        // Prevención de MIME Sniffing
        $response->headers->set('X-Content-Type-Options', 'nosniff');

        // Protección contra Cross-Site Scripting (XSS)
        $response->headers->set('X-XSS-Protection', '1; mode=block');

        // Control estricto de fuga de Referrer
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');

        // Restricción de permisos del navegador y sensores
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');

        // HSTS (HTTP Strict Transport Security) en entornos de producción HTTPS
        if ($request->isSecure()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
        }

        return $response;
    }
}

