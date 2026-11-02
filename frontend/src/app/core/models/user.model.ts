import { Tenant } from './tenant.model';

export interface User {
  id: number;
  name: string;
  email: string;
  current_tenant?: Tenant | null;
  roles: string[];
  permissions: string[];
  available_tenants: Tenant[];
  created_at?: string;
}

export interface AuthSession {
  token: string;
  token_type: string;
  user: User;
}

