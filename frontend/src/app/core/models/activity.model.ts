export interface Activity {
  id: string;
  tenant_id: string;
  type: 'task' | 'call' | 'meeting' | 'note' | 'reminder';
  subject: string;
  description?: string;
  due_date?: string;
  status: 'pending' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  completed_at?: string;
  result?: string;
  customer_id?: string;
  customer?: {
    id: string;
    name: string;
    tax_id?: string;
  };
  lead_id?: string;
  lead?: {
    id: string;
    code: string;
    title: string;
  };
  opportunity_id?: string;
  opportunity?: {
    id: string;
    code: string;
    name: string;
  };
  assigned_user_id?: number;
  assigned_user?: {
    id: number;
    name: string;
  };
  created_at: string;
  updated_at: string;
}

export interface CreateActivityDto {
  type: 'task' | 'call' | 'meeting' | 'note' | 'reminder';
  subject: string;
  description?: string;
  due_date?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  customer_id?: string;
  lead_id?: string;
  opportunity_id?: string;
  assigned_user_id?: number;
}

