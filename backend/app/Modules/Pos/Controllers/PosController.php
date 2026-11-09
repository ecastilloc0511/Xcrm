<?php

namespace App\Modules\Pos\Controllers;

use App\Core\Models\Branch;
use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Pos\Models\PosCashShift;
use App\Modules\Pos\Models\PosOrder;
use App\Modules\Pos\Requests\CloseShiftRequest;
use App\Modules\Pos\Requests\OpenShiftRequest;
use App\Modules\Pos\Requests\PosCheckoutRequest;
use App\Modules\Pos\Resources\PosCashShiftResource;
use App\Modules\Pos\Resources\PosOrderResource;
use App\Modules\Pos\Services\PosService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PosController extends Controller
{
    public function __construct(
        protected PosService $posService
    ) {}

    /**
     * List POS orders for the tenant.
     */
    public function orders(Request $request): AnonymousResourceCollection
    {
        $query = PosOrder::with(['customer', 'branch', 'user', 'items.product']);

        if ($branchId = $request->query('branch_id')) {
            $query->where('branch_id', $branchId);
        }

        if ($search = $request->query('search')) {
            $query->where('order_number', 'like', "%{$search}%");
        }

        $orders = $query->latest('id')->paginate(25);

        return PosOrderResource::collection($orders);
    }

    /**
     * Show a specific POS order.
     */
    public function show(string|int $id): PosOrderResource
    {
        $order = PosOrder::with(['customer', 'branch', 'user', 'items.product'])->findOrFail($id);

        return new PosOrderResource($order);
    }

    /**
     * Get the active shift for current user and branch.
     */
    public function activeShift(Request $request): JsonResponse
    {
        $tenant = TenantContext::getTenant();
        $branchId = $request->query('branch_id');

        if (!$branchId) {
            $branch = Branch::first();
        } else {
            $branch = Branch::findOrFail($branchId);
        }

        if (!$branch) {
            return response()->json(['data' => null]);
        }

        $shift = $this->posService->getActiveShift($tenant, $branch, $request->user());

        return response()->json([
            'data' => $shift ? new PosCashShiftResource($shift) : null,
        ]);
    }

    /**
     * Open a new cash drawer shift.
     */
    public function openShift(OpenShiftRequest $request): JsonResponse
    {
        $tenant = TenantContext::getTenant();
        $branch = Branch::findOrFail($request->branch_id);

        $shift = $this->posService->openShift(
            tenant: $tenant,
            branch: $branch,
            user: $request->user(),
            openingAmount: (float) $request->opening_amount,
            notes: $request->notes
        );

        return (new PosCashShiftResource($shift))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Close an active shift.
     */
    public function closeShift(CloseShiftRequest $request): JsonResponse
    {
        /** @var PosCashShift $shift */
        $shift = PosCashShift::findOrFail($request->shift_id);

        $closedShift = $this->posService->closeShift(
            shift: $shift,
            countedAmount: (float) $request->closing_counted_amount,
            notes: $request->notes
        );

        return response()->json([
            'message' => 'Turno de caja cerrado exitosamente.',
            'data' => new PosCashShiftResource($closedShift),
        ]);
    }

    /**
     * Process POS sale checkout.
     */
    public function checkout(PosCheckoutRequest $request): JsonResponse
    {
        $tenant = TenantContext::getTenant();
        $branch = Branch::findOrFail($request->branch_id);

        $order = $this->posService->checkout(
            tenant: $tenant,
            branch: $branch,
            user: $request->user(),
            orderData: $request->validated(),
            items: $request->items
        );

        return (new PosOrderResource($order))
            ->response()
            ->setStatusCode(201);
    }
}

