<?php

namespace App\Modules\Crm\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Crm\Models\Quote;
use App\Modules\Crm\Models\QuoteItem;
use App\Modules\Crm\Requests\CreateQuoteRequest;
use App\Modules\Crm\Requests\UpdateQuoteRequest;
use App\Modules\Crm\Resources\QuoteResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuoteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Quote::with(['customer', 'opportunity', 'branch'])
            ->latest();

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('quote_number', 'like', "%{$search}%")
                  ->orWhere('title', 'like', "%{$search}%")
                  ->orWhereHas('customer', function ($cq) use ($search) {
                      $cq->where('name', 'like', "%{$search}%")
                         ->orWhere('commercial_name', 'like', "%{$search}%")
                         ->orWhere('tax_id', 'like', "%{$search}%");
                  });
            });
        }

        $perPage = min((int)$request->query('per_page', 15), 100);
        $quotes = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => QuoteResource::collection($quotes),
            'meta' => [
                'current_page' => $quotes->currentPage(),
                'last_page' => $quotes->lastPage(),
                'per_page' => $quotes->perPage(),
                'total' => $quotes->total(),
            ],
        ]);
    }

    public function store(CreateQuoteRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $itemsData = $validated['items'];
        unset($validated['items']);

        $quote = DB::transaction(function () use ($validated, $itemsData) {
            $tenantId = TenantContext::id();

            $quote = Quote::create([
                ...$validated,
                'tenant_id' => $tenantId,
                'user_id' => auth()->id(),
                'status' => 'draft',
            ]);

            foreach ($itemsData as $itemData) {
                $item = new QuoteItem([
                    'tenant_id' => $tenantId,
                    'quote_id' => $quote->id,
                    'description' => $itemData['description'],
                    'quantity' => $itemData['quantity'],
                    'unit_price' => $itemData['unit_price'],
                    'discount_percent' => $itemData['discount_percent'] ?? 0.00,
                    'tax_rate' => $itemData['tax_rate'] ?? 12.00,
                ]);

                $item->calculateAmounts();
                $item->save();
            }

            // Refrescar y recalcular totales de la cotización
            $quote->load('items');
            $quote->recalculateTotals();

            return $quote;
        });

        $quote->load(['customer', 'opportunity', 'branch', 'items']);

        return response()->json([
            'success' => true,
            'message' => 'Cotización creada exitosamente.',
            'data' => new QuoteResource($quote),
        ], 201);
    }

    public function show(Quote $quote): JsonResponse
    {
        $quote->load(['customer', 'opportunity', 'branch', 'items']);

        return response()->json([
            'success' => true,
            'data' => new QuoteResource($quote),
        ]);
    }

    public function update(UpdateQuoteRequest $request, Quote $quote): JsonResponse
    {
        $validated = $request->validated();
        $itemsData = $validated['items'] ?? null;
        unset($validated['items']);

        DB::transaction(function () use ($quote, $validated, $itemsData) {
            $quote->update($validated);

            if ($itemsData !== null) {
                // Eliminar items previos y recrear
                $quote->items()->delete();
                $tenantId = TenantContext::id();

                foreach ($itemsData as $itemData) {
                    $item = new QuoteItem([
                        'tenant_id' => $tenantId,
                        'quote_id' => $quote->id,
                        'description' => $itemData['description'],
                        'quantity' => $itemData['quantity'],
                        'unit_price' => $itemData['unit_price'],
                        'discount_percent' => $itemData['discount_percent'] ?? 0.00,
                        'tax_rate' => $itemData['tax_rate'] ?? 12.00,
                    ]);

                    $item->calculateAmounts();
                    $item->save();
                }

                $quote->load('items');
                $quote->recalculateTotals();
            }
        });

        $quote->load(['customer', 'opportunity', 'branch', 'items']);

        return response()->json([
            'success' => true,
            'message' => 'Cotización actualizada correctamente.',
            'data' => new QuoteResource($quote),
        ]);
    }

    public function destroy(Quote $quote): JsonResponse
    {
        $quote->delete();

        return response()->json([
            'success' => true,
            'message' => 'Cotización eliminada correctamente.',
        ]);
    }

    public function send(Quote $quote): JsonResponse
    {
        $quote->markAsSent();

        return response()->json([
            'success' => true,
            'message' => 'Cotización marcada como enviada al cliente.',
            'data' => new QuoteResource($quote->fresh(['customer', 'items'])),
        ]);
    }

    public function accept(Quote $quote): JsonResponse
    {
        $quote->markAsAccepted();

        return response()->json([
            'success' => true,
            'message' => 'Cotización aceptada por el cliente exitosamente.',
            'data' => new QuoteResource($quote->fresh(['customer', 'opportunity', 'items'])),
        ]);
    }

    public function reject(Quote $quote): JsonResponse
    {
        $quote->markAsRejected();

        return response()->json([
            'success' => true,
            'message' => 'Cotización registrada como rechazada.',
            'data' => new QuoteResource($quote->fresh(['customer', 'items'])),
        ]);
    }
}

