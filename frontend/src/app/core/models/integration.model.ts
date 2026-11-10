export interface IntegrationProvider {
  id: number;
  code: string;
  name: string;
  category: 'messaging' | 'calendar' | 'email' | 'payments' | 'automation' | 'ecommerce';
  description: string;
  icon?: string | null;
  auth_type: 'api_key' | 'oauth2' | 'webhook';
  required_permissions: string[];
  supported_capabilities: string[];
  status: 'active' | 'coming_soon' | 'deprecated';
}

export interface TenantIntegration {
  id: number;
  provider_id: number;
  provider_code: string;
  provider_name: string;
  provider_category: string;
  provider_icon?: string | null;
  name: string;
  status: 'connected' | 'disconnected' | 'error' | 'pending';
  metadata: Record<string, any>;
  last_sync_at?: string | null;
  last_error?: string | null;
  created_at?: string;
}

export interface ConnectProviderDto {
  provider_id: number;
  name: string;
  credentials: Record<string, string>;
}

