<?php

namespace App\Http\Controllers\Api\V1\Core;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Http\Resources\Core\TenantResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TenantController extends Controller
{
    public function current(Request $request): JsonResponse
    {
        $tenant = TenantContext::get();

        if (!$tenant) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'TENANT_NOT_RESOLVED',
                    'message' => 'No se ha resuelto ninguna empresa para esta solicitud.',
                ]
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => new TenantResource($tenant),
        ]);
    }
}

