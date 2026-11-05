export interface Plan {
  id: string;
  name: string;
  description: string;
  price_monthly: number;
  price_annual: number;
  currency: string;
  max_users: number;
  max_branches: number;
  max_customers: number;
  max_storage_mb: number;
  included_modules: string[];
  is_active: boolean;
  is_popular: boolean;
  sort_order: number;
}

export interface QuotaMetric {
  current: number;
  max: number;
  unlimited: boolean;
  percentage: number;
}

export interface SubscriptionUsage {
  plan: {
    id: string;
    name: string;
    status: 'trialing' | 'active' | 'past_due' | 'cancelled' | 'expired';
    billing_cycle: 'monthly' | 'annual';
    renews_at?: string;
    trial_ends_at?: string;
    amount: number;
    currency: string;
  };
  quotas: {
    users: QuotaMetric;
    branches: QuotaMetric;
    customers: QuotaMetric;
  };
}

