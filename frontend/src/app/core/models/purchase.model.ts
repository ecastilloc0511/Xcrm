export type PurchaseOrderStatus = 'draft' | 'approved' | 'received' | 'cancelled';

export interface Supplier {
  id: string;
  code: string;
  name: string;
  tax_id?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  credit_days: number;
  status: string;
  notes?: string | null;
  created_at?: string;
}

export interface PurchaseOrderItem {
  id: number;
  product_id: number;
  product_name?: string;
  product_sku?: string;
  quantity: number;
  unit_cost: number;
  subtotal: number;
}

export interface PurchaseOrder {
  id: number;
  branch_id: string;
  branch_name?: string;
  supplier_id: string;
  supplier_name?: string;
  user_id: number;
  user_name?: string;
  order_number: string;
  status: PurchaseOrderStatus;
  payment_terms: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  ordered_at?: string;
  received_at?: string | null;
  supplier_invoice_number?: string | null;
  notes?: string | null;
  items?: PurchaseOrderItem[];
  created_at?: string;
}

