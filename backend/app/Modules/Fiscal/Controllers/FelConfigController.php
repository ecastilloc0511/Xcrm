<?php

namespace App\Modules\Fiscal\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Fiscal\Requests\SaveFelConfigRequest;
use App\Services\Fel\FelService;
use Illuminate\Http\JsonResponse;

class FelConfigController extends Controller
{
    public function __construct(
        protected FelService $felService
    ) {}

    public function show(): JsonResponse
    {
        $tenant = TenantContext::get();
        $config = $this->felService->getConfig($tenant);

        if (!$config) {
            return response()->json([
                'success' => true,
                'data' => null,
                'message' => 'Configuración FEL no inicializada para esta empresa.',
            ]);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $config->id,
                'tenant_id' => $config->tenant_id,
                'environment' => $config->environment,
                'infile_signing_url' => $config->infile_signing_url,
                'infile_certifying_url' => $config->infile_certifying_url,
                'infile_prefijo_ws' => $config->infile_prefijo_ws,
                'has_llave_firma' => !empty($config->infile_llave_firma),
                'has_llave_api' => !empty($config->infile_llave_api),
                'nit_emisor' => $config->nit_emisor,
                'nombre_emisor' => $config->nombre_emisor,
                'nombre_comercial' => $config->nombre_comercial,
                'afiliacion_iva' => $config->afiliacion_iva,
                'codigo_establecimiento' => $config->codigo_establecimiento,
                'correo_emisor' => $config->correo_emisor,
                'direccion' => $config->direccion,
                'codigo_postal' => $config->codigo_postal,
                'municipio' => $config->municipio,
                'departamento' => $config->departamento,
                'pais' => $config->pais,
                'frases_config' => $config->frases_config,
                'is_active' => $config->is_active,
                'created_at' => $config->created_at,
                'updated_at' => $config->updated_at,
            ],
        ]);
    }

    public function storeOrUpdate(SaveFelConfigRequest $request): JsonResponse
    {
        $tenant = TenantContext::get();
        $config = $this->felService->saveConfig($tenant, $request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Configuración FEL guardada exitosamente.',
            'data' => [
                'id' => $config->id,
                'environment' => $config->environment,
                'infile_prefijo_ws' => $config->infile_prefijo_ws,
                'nit_emisor' => $config->nit_emisor,
                'nombre_emisor' => $config->nombre_emisor,
                'afiliacion_iva' => $config->afiliacion_iva,
                'is_active' => $config->is_active,
            ],
        ]);
    }

    public function testConnection(): JsonResponse
    {
        $tenant = TenantContext::get();
        $result = $this->felService->testConnection($tenant);

        $status = $result['success'] ? 200 : 422;
        return response()->json($result, $status);
    }
}
