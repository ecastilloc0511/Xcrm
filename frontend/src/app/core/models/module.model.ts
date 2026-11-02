export interface ModuleItem {
  id: string;
  code: string;
  name: string;
  description?: string;
  category: 'core' | 'crm' | 'fiscal' | 'comms' | 'ai' | 'operations';
  tier_minimum: 'starter' | 'pro' | 'enterprise';
  version: string;
  is_core: boolean;
  dependencies: string[];
  permissions: string[];
  is_active: boolean;
  status: 'active' | 'trial' | 'suspended' | 'inactive' | 'unsubscribed';
  expires_at?: string;
}

