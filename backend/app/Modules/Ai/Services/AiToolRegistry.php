<?php

namespace App\Modules\Ai\Services;

use App\Modules\Ai\Models\AiAgentKnowledgeItem;
use App\Modules\Crm\Models\Lead;
use App\Modules\Crm\Models\Quote;
use App\Modules\Crm\Models\QuoteItem;
use App\Modules\Inventory\Models\Product;
use Illuminate\Support\Str;
use InvalidArgumentException;

class AiToolRegistry
{
    /**
     * Search tenant products by keyword, category, or SKU.
     */
    public function searchProducts(string $tenantId, string $query, int $limit = 5): array
    {
        $q = trim($query);

        $products = Product::where('tenant_id', $tenantId)
            ->where('is_active', true)
            ->where(function ($sub) use ($q) {
                $sub->where('name', 'like', "%{$q}%")
                    ->orWhere('sku', 'like', "%{$q}%")
                    ->orWhere('description', 'like', "%{$q}%");
            })
            ->limit($limit)
            ->get();

        return $products->map(function ($product) {
            return [
                'id' => $product->id,
                'name' => $product->name,
                'sku' => $product->sku,
                'sale_price' => (float) $product->sale_price,
                'tax_rate' => (float) $product->tax_rate,
                'total_stock' => (float) ($product->total_stock ?? 0),
                'unit' => $product->unit_of_measure ?? 'unidad',
            ];
        })->toArray();
    }

    /**
     * Check inventory stock for a product.
     */
    public function checkInventory(string $tenantId, int $productId, ?string $branchId = null): array
    {
        $product = Product::where('tenant_id', $tenantId)
            ->where('id', $productId)
            ->with(['stocks' => function ($q) use ($branchId) {
                if ($branchId) {
                    $q->where('branch_id', $branchId);
                }
            }])
            ->first();

        if (!$product) {
            return [
                'found' => false,
                'message' => 'Producto no encontrado en el inventario de la empresa.',
            ];
        }

        $stockDetails = $product->stocks->map(function ($stock) {
            return [
                'branch_id' => $stock->branch_id,
                'warehouse_id' => $stock->warehouse_id,
                'quantity' => (float) $stock->quantity,
                'reserved' => (float) ($stock->reserved_quantity ?? 0),
                'available' => (float) max(0, $stock->quantity - ($stock->reserved_quantity ?? 0)),
            ];
        })->toArray();

        $totalAvailable = array_sum(array_column($stockDetails, 'available'));

        return [
            'found' => true,
            'product_id' => $product->id,
            'name' => $product->name,
            'sku' => $product->sku,
            'total_available' => $totalAvailable,
            'min_stock_alert' => (float) $product->min_stock_alert,
            'branches_stock' => $stockDetails,
        ];
    }

    /**
     * Automatically capture a Lead in the CRM.
     */
    public function createLead(string $tenantId, array $data): array
    {
        $firstName = trim($data['first_name'] ?? '');
        $lastName = trim($data['last_name'] ?? '');

        if (empty($firstName) && !empty($data['name'])) {
            $parts = explode(' ', trim($data['name']), 2);
            $firstName = $parts[0];
            $lastName = $parts[1] ?? 'Contacto';
        }

        if (empty($firstName)) {
            $firstName = 'Prospecto';
            $lastName = 'IA';
        }

        $code = 'LEAD-AI-' . strtoupper(Str::random(6));

        $lead = Lead::create([
            'tenant_id' => $tenantId,
            'code' => $code,
            'title' => $data['title'] ?? 'Oportunidad capturada por Agente IA',
            'first_name' => $firstName,
            'last_name' => $lastName,
            'company_name' => $data['company_name'] ?? null,
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'source' => $data['source'] ?? 'ai_agent',
            'status' => 'new',
            'rating' => $data['rating'] ?? 'warm',
            'estimated_value' => $data['estimated_value'] ?? 0.00,
            'notes' => $data['notes'] ?? 'Lead calificado y registrado automáticamente mediante conversación con IA.',
        ]);

        return [
            'success' => true,
            'lead_id' => $lead->id,
            'code' => $lead->code,
            'first_name' => $lead->first_name,
            'last_name' => $lead->last_name,
            'email' => $lead->email,
            'phone' => $lead->phone,
            'status' => $lead->status,
        ];
    }

    /**
     * Create a draft Quote in the CRM.
     */
    public function createQuoteDraft(string $tenantId, array $data): array
    {
        $quoteNumber = 'COT-AI-' . date('Ymd') . '-' . strtoupper(Str::random(4));
        $items = $data['items'] ?? [];

        $subtotal = 0.00;
        $taxTotal = 0.00;
        $lineItems = [];

        foreach ($items as $idx => $item) {
            $productId = $item['product_id'] ?? null;
            $product = null;

            if ($productId) {
                $product = Product::where('tenant_id', $tenantId)->where('id', $productId)->first();
            }

            $description = $item['description'] ?? ($product?->name ?? "Item #" . ($idx + 1));
            $quantity = max(1, (float) ($item['quantity'] ?? 1));
            $unitPrice = (float) ($item['unit_price'] ?? ($product?->sale_price ?? 0.00));
            $taxRate = (float) ($item['tax_rate'] ?? ($product?->tax_rate ?? 12.00)); // Default 12% IVA SAT

            $lineSubtotal = round($quantity * $unitPrice, 2);
            $lineTax = round($lineSubtotal * ($taxRate / 100), 2);
            $lineTotal = round($lineSubtotal + $lineTax, 2);

            $subtotal += $lineSubtotal;
            $taxTotal += $lineTax;

            $lineItems[] = [
                'product_id' => $product?->id,
                'description' => $description,
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
                'discount' => 0.00,
                'tax_rate' => $taxRate,
                'tax_amount' => $lineTax,
                'subtotal' => $lineSubtotal,
                'total' => $lineTotal,
            ];
        }

        $total = $subtotal + $taxTotal;

        $quote = Quote::create([
            'tenant_id' => $tenantId,
            'customer_id' => $data['customer_id'] ?? null,
            'branch_id' => $data['branch_id'] ?? null,
            'quote_number' => $quoteNumber,
            'title' => $data['title'] ?? 'Borrador de Cotización IA',
            'status' => 'draft',
            'currency' => $data['currency'] ?? 'GTQ',
            'exchange_rate' => 1.00,
            'subtotal' => $subtotal,
            'discount_total' => 0.00,
            'tax_total' => $taxTotal,
            'total' => $total,
            'issued_date' => now()->toDateString(),
            'due_date' => now()->addDays(15)->toDateString(),
            'notes' => $data['notes'] ?? 'Generada automáticamente por el Agente Comercial IA.',
            'terms_and_conditions' => 'Precios incluyen IVA (12%). Válida por 15 días calendario.',
        ]);

        foreach ($lineItems as $itemRow) {
            QuoteItem::create(array_merge($itemRow, [
                'quote_id' => $quote->id,
            ]));
        }

        return [
            'success' => true,
            'quote_id' => $quote->id,
            'quote_number' => $quote->quote_number,
            'currency' => $quote->currency,
            'subtotal' => $quote->subtotal,
            'tax_total' => $quote->tax_total,
            'total' => $quote->total,
            'status' => $quote->status,
            'items_count' => count($lineItems),
        ];
    }

    /**
     * Search knowledge base items associated with this agent and tenant.
     */
    public function searchKnowledge(string $tenantId, int $agentId, string $query): array
    {
        $q = trim($query);

        $items = AiAgentKnowledgeItem::where('tenant_id', $tenantId)
            ->where('agent_id', $agentId)
            ->where('is_active', true)
            ->where(function ($sub) use ($q) {
                $sub->where('title', 'like', "%{$q}%")
                    ->orWhere('content', 'like', "%{$q}%");
            })
            ->limit(4)
            ->get();

        return $items->map(function ($item) {
            return [
                'id' => $item->id,
                'title' => $item->title,
                'type' => $item->type,
                'content' => $item->content,
            ];
        })->toArray();
    }
}

