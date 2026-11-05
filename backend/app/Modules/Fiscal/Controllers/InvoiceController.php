<?php

namespace App\Modules\Fiscal\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Crm\Models\Quote;
use App\Modules\Fiscal\Models\Invoice;
use App\Modules\Fiscal\Models\InvoiceItem;
use App\Modules\Fiscal\Requests\CreateInvoiceRequest;
use App\Modules\Fiscal\Resources\InvoiceResource;
use App\Modules\Fiscal\Services\FelCertificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class InvoiceController extends Controller
{
    public function __construct(
        protected FelCertificationService $felService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Invoice::with(['customer', 'branch', 'quote'])
            ->latest();

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($dteType = $request->query('dte_type')) {
            $query->where('dte_type', $dteType);
        }

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('internal_code', 'like', "%{$search}%")
                  ->orWhere('dte_uuid', 'like', "%{$search}%")
                  ->orWhere('receiver_tax_id', 'like', "%{$search}%")
                  ->orWhere('receiver_name', 'like', "%{$search}%");
            });
        }

        $perPage = min((int)$request->query('per_page', 15), 100);
        $invoices = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => InvoiceResource::collection($invoices),
            'meta' => [
                'current_page' => $invoices->currentPage(),
                'last_page' => $invoices->lastPage(),
                'per_page' => $invoices->perPage(),
                'total' => $invoices->total(),
            ],
        ]);
    }

    public function store(CreateInvoiceRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $itemsData = $validated['items'];
        unset($validated['items']);

        $invoice = DB::transaction(function () use ($validated, $itemsData) {
            $tenantId = TenantContext::id();

            $invoice = Invoice::create([
                ...$validated,
                'tenant_id' => $tenantId,
                'user_id' => auth()->id(),
                'status' => 'draft',
                'issued_at' => now(),
            ]);

            foreach ($itemsData as $itemData) {
                $item = new InvoiceItem([
                    'tenant_id' => $tenantId,
                    'invoice_id' => $invoice->id,
                    'item_type' => $itemData['item_type'] ?? 'bien',
                    'description' => $itemData['description'],
                    'quantity' => $itemData['quantity'],
                    'unit_price' => $itemData['unit_price'],
                    'discount_amount' => $itemData['discount_amount'] ?? 0.00,
                    'tax_rate' => $itemData['tax_rate'] ?? 12.00,
                ]);

                $item->calculateAmounts();
                $item->save();
            }

            $invoice->load('items');
            $invoice->recalculateTotals();

            return $invoice;
        });

        $invoice->load(['customer', 'branch', 'quote', 'items']);

        return response()->json([
            'success' => true,
            'message' => 'Factura borrador creada exitosamente. Lista para certificación FEL.',
            'data' => new InvoiceResource($invoice),
        ], 201);
    }

    public function show(Invoice $invoice): JsonResponse
    {
        $invoice->load(['customer', 'branch', 'quote', 'items']);

        return response()->json([
            'success' => true,
            'data' => new InvoiceResource($invoice),
        ]);
    }

    public function certify(Invoice $invoice): JsonResponse
    {
        try {
            $certifiedInvoice = $this->felService->certifyInvoice($invoice);

            return response()->json([
                'success' => true,
                'message' => 'Documento Tributario Electrónico (DTE) certificado exitosamente ante la SAT.',
                'data' => new InvoiceResource($certifiedInvoice),
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'FEL_CERTIFICATION_FAILED',
                    'message' => $e->getMessage(),
                ],
            ], 422);
        }
    }

    public function annul(Request $request, Invoice $invoice): JsonResponse
    {
        $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        try {
            $annulledInvoice = $this->felService->annulInvoice($invoice, $request->input('reason'));

            return response()->json([
                'success' => true,
                'message' => 'Documento DTE anulado ante la SAT exitosamente.',
                'data' => new InvoiceResource($annulledInvoice),
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'FEL_ANNULMENT_FAILED',
                    'message' => $e->getMessage(),
                ],
            ], 422);
        }
    }

    public function fromQuote(Quote $quote): JsonResponse
    {
        $invoice = $this->felService->createFromQuote($quote);

        return response()->json([
            'success' => true,
            'message' => 'Factura creada exitosamente a partir de la cotización.',
            'data' => new InvoiceResource($invoice),
        ], 201);
    }
}
