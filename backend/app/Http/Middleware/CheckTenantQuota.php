<?php

namespace App\Http\Middleware;

use App\Core\Services\SubscriptionManager;
use App\Core\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckTenantQuota
{
    public function __construct(
        protected SubscriptionManager $subscriptionManager
    ) {}

    public function handle(Request $request, Closure $next, string $resource): Response
    {
        $tenant = TenantContext::get();
        if (!$tenant) {
            return $next($request);
        }

        $allowed = match ($resource) {
            'branches' => $this->subscriptionManager->canAddBranch($tenant),
            'users' => $this->subscriptionManager->canAddUser($tenant),
            'customers' => $this->subscriptionManager->canAddCustomer($tenant),
            default => true,
        };

        if (!$allowed) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'PLAN_LIMIT_REACHED',
                    'message' => "Has alcanzado el límite de '{$resource}' permitido por tu plan actual. Realiza un upgrade para ampliar tus cuotas.",
                ],
            ], 403);
        }

        return $next($request);
    }
}

