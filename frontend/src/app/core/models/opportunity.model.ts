export interface Opportunity {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  customer_id: string;
  customer?: {
    id: string;
    name: string;
    commercial_name?: string;
    tax_id?: string;
    email?: string;
    phone?: string;
  };
  lead_id?: string;
  lead?: {
    id: string;
    code: string;
    title: string;
  };
  pipeline_id: string;
  pipeline?: {
    id: string;
    name: string;
  };
  pipeline_stage_id: string;
  stage?: {
    id: string;
    name: string;
    probability: number;
    color: string;
    is_won: boolean;
    is_lost: boolean;
  };
  assigned_user_id?: number;
  assigned_user?: {
    id: number;
    name: string;
    email: string;
  };
  amount: number;
  currency: 'GTQ' | 'USD';
  probability: number;
  expected_close_date?: string;
  status: 'open' | 'won' | 'lost' | 'cancelled';
  won_at?: string;
  lost_at?: string;
  lost_reason?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateOpportunityDto {
  code: string;
  name: string;
  customer_id: string;
  pipeline_id: string;
  pipeline_stage_id: string;
  lead_id?: string;
  assigned_user_id?: number;
  amount?: number;
  currency?: 'GTQ' | 'USD';
  probability?: number;
  expected_close_date?: string;
  notes?: string;
}

