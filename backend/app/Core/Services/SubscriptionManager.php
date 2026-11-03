<?php

namespace App\Core\Services;

use App\Core\Models\Plan;
use App\Core\Models\Subscription;
use App\Core\Models\SubscriptionEvent;
use App\Core\Models\Tenant;
use App\Modules\Crm\Models\Customer;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class SubscriptionManager
{
    public function __construct(
        protected ModuleManager $moduleManager
    ) {}

    /**
     * Retorna el catálogo de planes activos.
     */
    public function getAvailablePlans(): Collection
    {
        return Plan::where('is_active', true)
            ->orderBy('sort_order')
            ->get();
    }

    /**
     * Obtiene la suscripción del tenant o asigna el plan starter por defecto si es nuevo.
     */
    public function getTenantSubscription(Tenant $tenant): Subscription
    {
        $subscription = Subscription::where('tenant_id', $tenant->id)
            ->with('plan')
            ->latest()
            ->first();

        if (!$subscription) {
            $defaultPlan = Plan::where('id', 'starter')->first() ?? Plan::first();

            if (!$defaultPlan) {
                $defaultPlan = Plan::create([
                    'id' => 'starter',
                    'name' => 'Starter Comercial',
                    'price_monthly' => 299,
                    'price_annual' => 2990,
                    'max_users' => 10,
                    'max_branches' => 5,
                    'max_customers' => 1000,
                    'included_modules' => ['CORE', 'CRM_CLIENTS', 'CRM_LEADS', 'CRM_ACTIVITIES'],
                ]);
            }

            $subscription = Subscription::create([
                'tenant_id' => $tenant->id,
                'plan_id' => $defaultPlan->id,
                'billing_cycle' => 'monthly',
                'status' => 'trialing',
                'amount' => $defaultPlan->price_monthly ?? 0,
                'currency' => $tenant->currency ?? 'GTQ',
                'starts_at' => now(),
                'renews_at' => now()->addMonth(),
                'trial_ends_at' => now()->addDays(14),
            ]);

            SubscriptionEvent::create([
                'tenant_id' => $tenant->id,
                'subscription_id' => $subscription->id,
                'event_type' => 'subscription_created',
                'payload' => [
                    'plan_id' => $subscription->plan_id,
                    'status' => $subscription->status,
                ],
                'user_id' => auth()->id(),
            ]);
        }

        return $subscription;
    }

    /**
     * Calcula el consumo actual de cuotas del inquilino en tiempo real.
     */
    public function getTenantUsage(Tenant $tenant): array
    {
        $subscription = $this->getTenantSubscription($tenant);
        $plan = $subscription->plan;

        $maxUsers = $subscription->getEffectiveQuota('max_users', $plan?->max_users ?? 3);
        $maxBranches = $subscription->getEffectiveQuota('max_branches', $plan?->max_branches ?? 1);
        $maxCustomers = $subscription->getEffectiveQuota('max_customers', $plan?->max_customers ?? 250);

        $currentUsers = $tenant->tenantUsers()->where('status', 'active')->count();
        $currentBranches = $tenant->branches()->count();
        $currentCustomers = Customer::where('tenant_id', $tenant->id)->count();

        return [
            'plan' => [
                'id' => $plan?->id,
                'name' => $plan?->name,
                'status' => $subscription->status,
                'billing_cycle' => $subscription->billing_cycle,
                'renews_at' => $subscription->renews_at?->toISOString(),
                'trial_ends_at' => $subscription->trial_ends_at?->toISOString(),
                'amount' => (float)$subscription->amount,
                'currency' => $subscription->currency,
            ],
            'quotas' => [
                'users' => [
                    'current' => $currentUsers,
                    'max' => $maxUsers,
                    'unlimited' => $maxUsers === -1,
                    'percentage' => $maxUsers === -1 ? 0 : min(100, round(($currentUsers / max(1, $maxUsers)) * 100)),
                ],
                'branches' => [
                    'current' => $currentBranches,
                    'max' => $maxBranches,
                    'unlimited' => $maxBranches === -1,
                    'percentage' => $maxBranches === -1 ? 0 : min(100, round(($currentBranches / max(1, $maxBranches)) * 100)),
                ],
                'customers' => [
                    'current' => $currentCustomers,
                    'max' => $maxCustomers,
                    'unlimited' => $maxCustomers === -1,
                    'percentage' => $maxCustomers === -1 ? 0 : min(100, round(($currentCustomers / max(1, $maxCustomers)) * 100)),
                ],
            ],
        ];
    }

    public function canAddUser(Tenant $tenant): bool
    {
        $subscription = $this->getTenantSubscription($tenant);
        $max = $subscription->getEffectiveQuota('max_users', 3);
        if ($max === -1) return true;

        return $tenant->tenantUsers()->where('status', 'active')->count() < $max;
    }

    public function canAddBranch(Tenant $tenant): bool
    {
        $subscription = $this->getTenantSubscription($tenant);
        $max = $subscription->getEffectiveQuota('max_branches', 1);
        if ($max === -1) return true;

        return $tenant->branches()->count() < $max;
    }

    public function canAddCustomer(Tenant $tenant): bool
    {
        $subscription = $this->getTenantSubscription($tenant);
        $max = $subscription->getEffectiveQuota('max_customers', 250);
        if ($max === -1) return true;

        return Customer::where('tenant_id', $tenant->id)->count() < $max;
    }

    /**
     * Realiza el cambio de plan de suscripción de forma atómica.
     */
    public function changePlan(Tenant $tenant, string $planId, string $billingCycle = 'monthly', ?int $userId = null): Subscription
    {
        $plan = Plan::where('id', $planId)->where('is_active', true)->first();
        if (!$plan) {
            throw new InvalidArgumentException("El plan '{$planId}' no existe o no está activo.");
        }

        if (!in_array($billingCycle, ['monthly', 'annual'], true)) {
            $billingCycle = 'monthly';
        }

        return DB::transaction(function () use ($tenant, $plan, $billingCycle, $userId) {
            $amount = $billingCycle === 'annual' ? $plan->price_annual : $plan->price_monthly;
            $renewsAt = $billingCycle === 'annual' ? now()->addYear() : now()->addMonth();

            $subscription = Subscription::updateOrCreate(
                ['tenant_id' => $tenant->id],
                [
                    'plan_id' => $plan->id,
                    'billing_cycle' => $billingCycle,
                    'status' => 'active',
                    'amount' => $amount,
                    'currency' => $plan->currency ?? 'GTQ',
                    'starts_at' => now(),
                    'renews_at' => $renewsAt,
                    'trial_ends_at' => null,
                ]
            );

            // Registrar evento de auditoría
            SubscriptionEvent::create([
                'tenant_id' => $tenant->id,
                'subscription_id' => $subscription->id,
                'event_type' => 'plan_upgraded',
                'payload' => [
                    'plan_id' => $plan->id,
                    'billing_cycle' => $billingCycle,
                    'amount' => (float)$amount,
                ],
                'user_id' => $userId ?? auth()->id(),
            ]);

            // Auto-activar módulos incluidos en el nuevo plan si están satisfechas sus dependencias
            if (!empty($plan->included_modules)) {
                foreach ($plan->included_modules as $modCode) {
                    if ($modCode === 'CORE') continue;
                    try {
                        $this->moduleManager->activateModule($tenant, $modCode);
                    } catch (\Exception $e) {
                        // Si falta dependencia temporal, continúa con los siguientes
                    }
                }
            }

            return $subscription;
        });
    }

    public function cancelSubscription(Tenant $tenant, ?int $userId = null): Subscription
    {
        $subscription = $this->getTenantSubscription($tenant);

        $subscription->update([
            'status' => 'cancelled',
        ]);

        SubscriptionEvent::create([
            'tenant_id' => $tenant->id,
            'subscription_id' => $subscription->id,
            'event_type' => 'cancelled',
            'payload' => [
                'cancelled_at' => now()->toISOString(),
            ],
            'user_id' => $userId ?? auth()->id(),
        ]);

        return $subscription;
    }
}
