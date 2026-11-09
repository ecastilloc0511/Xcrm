export type PaymentMethod = 'cash' | 'card' | 'transfer' | 'mixed';
export type PosOrderStatus = 'completed' | 'refunded' | 'cancelled';
export type ShiftStatus = 'open' | 'closed';

export interface PosCashShift {
  id: number;
  tenant_id: string;
  branch_id: string;
  branch_name?: string;
  user_id: number;
  user_name?: string;
  opened_at: string;
  closed_at?: string | null;
  opening_amount: number;
  closing_expected_amount: number;
  closing_counted_amount?: number | null;
  difference_amount: number;
  status: ShiftStatus;
  notes?: string | null;
}

export interface PosOrderItem {
  id?: number;
  product_id: number;
  description: string;
  quantity: number;
  unit_price: number;
  discount: number;
  subtotal: number;
  tax_amount: number;
  total: number;
}

export interface PosOrder {
  id: number;
  tenant_id: string;
  order_number: string;
  branch_id: string;
  branch_name?: string;
  customer_id?: string | null;
  customer_name?: string | null;
  user_id: number;
  user_name?: string;
  payment_method: PaymentMethod;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total: number;
  amount_received: number;
  change_returned: number;
  status: PosOrderStatus;
  items: PosOrderItem[];
  created_at: string;
}

export interface PosCheckoutDto {
  branch_id: string;
  customer_id?: string | null;
  payment_method: PaymentMethod;
  amount_received?: number;
  discount_total?: number;
  items: {
    product_id: number;
    quantity: number;
    unit_price?: number;
    discount?: number;
  }[];
}

export interface OpenShiftDto {
  branch_id: string;
  opening_amount: number;
  notes?: string;
}

export interface CloseShiftDto {
  shift_id: number;
  closing_counted_amount: number;
  notes?: string;
}

