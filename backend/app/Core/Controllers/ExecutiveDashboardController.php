<?php

namespace App\Core\Controllers;

use App\Core\Services\ExecutiveDashboardService;
use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExecutiveDashboardController extends Controller
{
    public function __construct(
        protected ExecutiveDashboardService $dashboardService
    ) {}

    /**
     * Get executive dashboard KPIs, charts, and financial analytics.
     */
    public function metrics(Request $request): JsonResponse
    {
        $tenant = TenantContext::getTenant();

        $filters = [
            'branch_id' => $request->query('branch_id'),
            'period' => $request->query('period', 'month'),
            'start_date' => $request->query('start_date'),
            'end_date' => $request->query('end_date'),
        ];

        $data = $this->dashboardService->getExecutiveMetrics($tenant, $filters);

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }
}

