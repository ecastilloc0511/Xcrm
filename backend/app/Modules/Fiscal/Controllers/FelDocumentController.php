<?php

namespace App\Modules\Fiscal\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Fiscal\Models\FelDocument;
use App\Modules\Fiscal\Models\Invoice;
use App\Modules\Fiscal\Requests\CancelFelDocumentRequest;
use App\Modules\Fiscal\Requests\IssueFelDocumentRequest;
use App\Services\Fel\FelService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class FelDocumentController extends Controller
{
    public function __construct(
        protected FelService $felService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();

        $query = FelDocument::where('tenant_id', $tenantId)
            ->with(['invoice', 'user'])
            ->latest();

        if ($tipo = $request->query('tipo_dte')) {
            $query->where('tipo_dte', strtoupper($tipo));
        }

        if ($estado = $request->query('estado')) {
            $query->where('estado', $estado);
        }

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('internal_code', 'like', "%{$search}%")
                  ->orWhere('uuid_autorizacion', 'like', "%{$search}%")
                  ->orWhere('numero_dte', 'like', "%{$search}%")
                  ->orWhere('receiver_tax_id', 'like', "%{$search}%")
                  ->orWhere('receiver_name', 'like', "%{$search}%");
            });
        }

        $perPage = min((int)$request->query('per_page', 15), 100);
        $docs = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $docs->items(),
            'meta' => [
                'current_page' => $docs->currentPage(),
                'last_page' => $docs->lastPage(),
                'per_page' => $docs->perPage(),
                'total' => $docs->total(),
            ],
        ]);
    }

    public function issue(IssueFelDocumentRequest $request): JsonResponse
    {
        $tenant = TenantContext::get();
        $validated = $request->validated();
        $async = (bool)($validated['async'] ?? false);

        $invoice = null;
        if (!empty($validated['invoice_id'])) {
            $invoice = Invoice::where('tenant_id', $tenant->id)->find($validated['invoice_id']);
        }

        try {
            $doc = $this->felService->issueDocument($tenant, $validated, $invoice, $async);
        } catch (\Throwable $e) {
            $status = in_array((int)$e->getCode(), [422, 500, 503]) ? (int)$e->getCode() : 500;
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], $status);
        }

        return response()->json([
            'success' => true,
            'message' => $async ? 'Documento puesto en cola para certificación FEL.' : 'Documento certificado con éxito ante la SAT.',
            'data' => $doc,
        ], 201);
    }

    public function show(string $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $doc = FelDocument::where('tenant_id', $tenantId)
            ->with(['invoice', 'user'])
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $doc,
        ]);
    }

    public function getXml(string $id): Response
    {
        $tenantId = TenantContext::id();
        $doc = FelDocument::where('tenant_id', $tenantId)->findOrFail($id);

        $xml = $doc->xml_certified ?: ($doc->xml_signed ?: $doc->xml_unsigned);
        if (!$xml) {
            abort(404, 'No se encontró XML generado para este documento.');
        }

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=utf-8',
            'Content-Disposition' => 'inline; filename="fel-' . ($doc->uuid_autorizacion ?: $doc->internal_code) . '.xml"',
        ]);
    }

    public function cancel(string $id, CancelFelDocumentRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $doc = FelDocument::where('tenant_id', $tenantId)->findOrFail($id);

        $validated = $request->validated();
        $cancelledDoc = $this->felService->cancelDocument($doc, $validated['motivo_anulacion']);

        return response()->json([
            'success' => true,
            'message' => 'Documento FEL anulado exitosamente ante la SAT.',
            'data' => $cancelledDoc,
        ]);
    }

    public function retry(string $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $doc = FelDocument::where('tenant_id', $tenantId)->findOrFail($id);

        $retriedDoc = $this->felService->retryCertification($doc);

        return response()->json([
            'success' => true,
            'message' => 'Documento procesado exitosamente.',
            'data' => $retriedDoc,
        ]);
    }
}
