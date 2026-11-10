<?php

namespace App\Core\Controllers;

use App\Core\Requests\UpdateBrandingRequest;
use App\Core\Requests\UploadBrandingAssetRequest;
use App\Core\Resources\TenantBrandingResource;
use App\Core\Services\TenantBrandingService;
use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TenantBrandingController extends Controller
{
    public function __construct(
        protected TenantBrandingService $brandingService
    ) {}

    public function show(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $branding = $this->brandingService->getBranding($tenantId);

        return response()->json([
            'success' => true,
            'data' => new TenantBrandingResource($branding),
        ]);
    }

    public function update(UpdateBrandingRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $branding = $this->brandingService->updateBranding($tenantId, $request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Configuración de marca actualizada exitosamente.',
            'data' => new TenantBrandingResource($branding),
        ]);
    }

    public function uploadAsset(UploadBrandingAssetRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $file = $request->file('file');
        $assetType = $request->validated('asset_type');
        $userId = $request->user()?->id;

        $asset = $this->brandingService->uploadAsset($tenantId, $file, $assetType, $userId);
        $branding = $this->brandingService->getBranding($tenantId);

        return response()->json([
            'success' => true,
            'message' => 'Activo de marca subido y asociado correctamente.',
            'data' => [
                'asset' => $asset,
                'branding' => new TenantBrandingResource($branding),
            ],
        ], 201);
    }

    public function reset(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $branding = $this->brandingService->resetToDefault($tenantId);

        return response()->json([
            'success' => true,
            'message' => 'La identidad de marca ha sido restaurada a los valores predeterminados corporativos.',
            'data' => new TenantBrandingResource($branding),
        ]);
    }

    public function publicBranding(string $identifier): JsonResponse
    {
        $data = $this->brandingService->getPublicBranding($identifier);

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }
}

