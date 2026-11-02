export interface Tenant {
  id: string;
  slug: string;
  commercial_name: string;
  legal_name?: string;
  tax_id?: string;
  custom_domain?: string;
  status: 'active' | 'suspended' | 'trial' | 'cancelled';
  currency: string;
  timezone: string;
  settings?: Record<string, unknown>;
  trial_ends_at?: string;
}

export interface Branch {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  address?: string;
  phone?: string;
  is_main: boolean;
  status: 'active' | 'inactive';
}

