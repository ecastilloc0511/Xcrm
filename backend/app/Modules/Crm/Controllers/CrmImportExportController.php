<?php

namespace App\Modules\Crm\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Crm\Services\CrmCsvDataService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CrmImportExportController extends Controller
{
    public function __construct(
        protected CrmCsvDataService $csvService
    ) {}

    public function preview(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt|max:5120',
        ]);

        $result = $this->csvService->previewCsv($request->file('file'));

        return response()->json([
            'success' => true,
            'data' => $result,
        ]);
    }

    public function importCustomers(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt|max:10240',
            'mappings' => 'required|array',
            'skip_duplicates' => 'nullable|boolean',
        ]);

        $tenant = TenantContext::get();
        $mappings = $request->input('mappings', []);
        $skipDuplicates = filter_var($request->input('skip_duplicates', true), FILTER_VALIDATE_BOOLEAN);

        $result = $this->csvService->importCustomers($tenant, $request->file('file'), $mappings, $skipDuplicates);

        return response()->json([
            'success' => true,
            'message' => "Proceso de importación completado: {$result['imported']} registros importados.",
            'data' => $result,
        ]);
    }

    public function exportCustomers(): StreamedResponse
    {
        $tenant = TenantContext::get();
        return $this->csvService->exportCustomers($tenant);
    }

    public function importLeads(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt|max:10240',
            'mappings' => 'required|array',
            'skip_duplicates' => 'nullable|boolean',
        ]);

        $tenant = TenantContext::get();
        $mappings = $request->input('mappings', []);
        $skipDuplicates = filter_var($request->input('skip_duplicates', true), FILTER_VALIDATE_BOOLEAN);

        $result = $this->csvService->importLeads($tenant, $request->file('file'), $mappings, $skipDuplicates);

        return response()->json([
            'success' => true,
            'message' => "Proceso de importación de prospectos completado: {$result['imported']} registros importados.",
            'data' => $result,
        ]);
    }

    public function exportLeads(): StreamedResponse
    {
        $tenant = TenantContext::get();
        return $this->csvService->exportLeads($tenant);
    }
}
