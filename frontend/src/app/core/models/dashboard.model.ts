export interface FinancialMetrics {
  total_sales: number;
  total_expenses: number;
  net_profit: number;
  operating_margin: number;
}

export interface PipelineMetrics {
  total_opportunities: number;
  won_count: number;
  active_count: number;
  lost_count: number;
  won_pipeline_value: number;
  active_pipeline_value: number;
  average_deal_size: number;
  conversion_rate: number;
}

export interface MonthlyEvolutionItem {
  month: string;
  year: string;
  sales: number;
  expenses: number;
  net: number;
}

export interface OriginItem {
  name: string;
  count: number;
  percentage: number;
  color: string;
}

export interface FunnelStageItem {
  stage: string;
  count: number;
  percentage: number;
}

export interface RecentTransactionItem {
  id: string;
  title: string;
  customer_name: string;
  amount: number;
  status: string;
  date: string;
}

export interface AdvisorPerformanceItem {
  id: string;
  name: string;
  email: string;
  won_deals: number;
  total_amount: number;
}

export interface ExecutiveDashboardData {
  period: {
    name: string;
    start_date: string;
    end_date: string;
  };
  currency: string;
  financials: FinancialMetrics;
  pipeline: PipelineMetrics;
  evolution: MonthlyEvolutionItem[];
  origins: OriginItem[];
  funnel: FunnelStageItem[];
  recent_transactions: RecentTransactionItem[];
  advisors: AdvisorPerformanceItem[];
}

export interface AdminPackage {
  id: string;
  name: string;
  description?: string;
  price_monthly: number;
  price_annual: number;
  currency: string;
  max_users: number;
  max_branches: number;
  max_customers: number;
  included_modules: string[];
  subscriptions_count?: number;
}

export interface AddonModule {
  id: string;
  code: string;
  name: string;
  description?: string;
  category: string;
  addon_price_monthly: number;
  addon_price_annual: number;
  requires_approval: boolean;
  active_tenants_count?: number;
  pending_requests_count?: number;
}

export interface ModuleActivationRequest {
  id: string;
  tenant_id: string;
  module_id: string;
  status: 'pending_approval' | 'active' | 'rejected' | 'suspended';
  addon_price_applied: number;
  requested_at: string;
  notes?: string;
  tenant?: {
    id: string;
    commercial_name: string;
    legal_name?: string;
    currency: string;
  };
  module?: {
    id: string;
    code: string;
    name: string;
    addon_price_monthly: number;
  };
}

