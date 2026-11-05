<?php

namespace App\Http\Controllers\Api\V1\Core;

use App\Core\Services\SubscriptionManager;
use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

class SubscriptionController extends Controller
{
    public function __construct(
        protected SubscriptionManager $subscriptionManager
    ) {}

    public function current(Request $request): JsonResponse
    {
        $tenant = TenantContext::get();
        $usage = $this->subscriptionManager->getTenantUsage($tenant);

        return response()->json([
            'success' => true,
            'data' => $usage,
        ]);
    }

    public function plans(): JsonResponse
    {
        $plans = $this->subscriptionManager->getAvailablePlans();

        return response()->json([
            'success' => true,
            'data' => $plans,
        ]);
    }

    public function changePlan(Request $request): JsonResponse
    {
        $request->validate([
            'plan_id' => ['required', 'string', 'exists:plans,id'],
            'billing_cycle' => ['nullable', 'string', 'in:monthly,annual'],
        ]);

        $tenant = TenantContext::get();

        try {
            $subscription = $this->subscriptionManager->changePlan(
                $tenant,
                $request->input('plan_id'),
                $request->input('billing_cycle', 'monthly')
            );

            return response()->json([
                'success' => true,
                'message' => 'Plan actualizado exitosamente.',
                'data' => [
                    'plan_id' => $subscription->plan_id,
                    'status' => $subscription->status,
                    'billing_cycle' => $subscription->billing_cycle,
                    'amount' => (float)$subscription->amount,
                    'renews_at' => $subscription->renews_at?->toISOString(),
                ],
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'PLAN_CHANGE_FAILED',
                    'message' => $e->getMessage(),
                ],
            ], 422);
        }
    }

    public function cancel(Request $request): JsonResponse
    {
        $tenant = TenantContext::get();
        $subscription = $this->subscriptionManager->cancelSubscription($tenant);

        return response()->json([
            'success' => true,
            'message' => 'Suscripción cancelada. Permanecerá activa hasta el fin del ciclo de facturación.',
            'data' => [
                'status' => $subscription->status,
            ],
        ]);
    }
}

