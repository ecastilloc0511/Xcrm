<?php

namespace App\Modules\Inventory\Controllers;

use App\Core\Models\Branch;
use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Inventory\Models\InventoryMovement;
use App\Modules\Inventory\Models\Product;
use App\Modules\Inventory\Models\ProductCategory;
use App\Modules\Inventory\Requests\AdjustStockRequest;
use App\Modules\Inventory\Requests\StoreCategoryRequest;
use App\Modules\Inventory\Requests\StoreProductRequest;
use App\Modules\Inventory\Requests\UpdateProductRequest;
use App\Modules\Inventory\Resources\InventoryMovementResource;
use App\Modules\Inventory\Resources\ProductResource;
use App\Modules\Inventory\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class ProductController extends Controller
{
    public function __construct(
        protected InventoryService $inventoryService
    ) {}

    /**
     * Display a listing of products.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Product::with(['category', 'stocks.branch']);

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('sku', 'like', "%{$search}%")
                  ->orWhere('barcode', 'like', "%{$search}%");
            });
        }

        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        if ($categoryId = $request->query('category_id')) {
            $query->where('category_id', $categoryId);
        }

        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->query('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        $perPage = min((int) ($request->query('per_page', 20)), 100);

        return ProductResource::collection($query->latest()->paginate($perPage));
    }

    /**
     * Store a newly created product in storage.
     */
    public function store(StoreProductRequest $request): JsonResponse
    {
        $product = DB::transaction(function () use ($request) {
            $data = $request->validated();
            $data['tenant_id'] = TenantContext::id();

            $initialStock = $data['initial_stock'] ?? 0;
            $initialBranchId = $data['initial_branch_id'] ?? null;
            unset($data['initial_stock'], $data['initial_branch_id']);

            /** @var Product $product */
            $product = Product::create($data);

            if ($initialStock > 0 && $initialBranchId) {
                $branch = Branch::where('id', $initialBranchId)->firstOrFail();
                $this->inventoryService->recordMovement(
                    product: $product,
                    branch: $branch,
                    type: 'entry',
                    quantity: (float) $initialStock,
                    unitCost: (float) $product->cost_price,
                    referenceType: 'initial_stock',
                    notes: 'Inventario inicial al crear producto',
                    user: $request->user()
                );
            }

            return $product;
        });

        return (new ProductResource($product->load(['category', 'stocks.branch'])))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Display the specified product.
     */
    public function show(string|int $id): ProductResource
    {
        $product = Product::with(['category', 'stocks.branch'])->findOrFail($id);

        return new ProductResource($product);
    }

    /**
     * Update the specified product.
     */
    public function update(UpdateProductRequest $request, string|int $id): ProductResource
    {
        $product = Product::findOrFail($id);
        $product->update($request->validated());

        return new ProductResource($product->load(['category', 'stocks.branch']));
    }

    /**
     * Remove the specified product from storage (SoftDelete).
     */
    public function destroy(string|int $id): JsonResponse
    {
        $product = Product::findOrFail($id);
        $product->delete();

        return response()->json([
            'message' => 'Producto eliminado correctamente.',
        ]);
    }

    /**
     * Record stock adjustment or transfer for a product.
     */
    public function adjustStock(AdjustStockRequest $request, string|int $id): JsonResponse
    {
        $product = Product::findOrFail($id);
        $branch = Branch::where('id', $request->branch_id)->firstOrFail();

        $movement = $this->inventoryService->recordMovement(
            product: $product,
            branch: $branch,
            type: $request->type,
            quantity: (float) $request->quantity,
            notes: $request->notes,
            user: $request->user()
        );

        return response()->json([
            'message' => 'Movimiento de inventario registrado con éxito.',
            'movement' => new InventoryMovementResource($movement->load(['branch', 'user'])),
        ]);
    }

    /**
     * Retrieve the Kardex audit trail for a product.
     */
    public function kardex(string|int $id): AnonymousResourceCollection
    {
        $product = Product::findOrFail($id);

        $movements = InventoryMovement::with(['branch', 'user'])
            ->where('product_id', $product->id)
            ->latest('id')
            ->paginate(25);

        return InventoryMovementResource::collection($movements);
    }

    /**
     * List all categories for the tenant.
     */
    public function categories(): JsonResponse
    {
        $categories = ProductCategory::where('is_active', true)->orderBy('name')->get();

        return response()->json(['data' => $categories]);
    }

    /**
     * Create a new category for the tenant.
     */
    public function storeCategory(StoreCategoryRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['tenant_id'] = TenantContext::id();

        $category = ProductCategory::create($data);

        return response()->json([
            'data' => $category,
            'message' => 'Categoría creada con éxito.',
        ], 201);
    }
}
