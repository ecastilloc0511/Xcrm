export interface RestaurantOrderItem {
  id: number;
  product_id?: number | null;
  name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  kitchen_notes?: string | null;
  kitchen_status: 'pending' | 'cooking' | 'ready' | 'served';
}

export interface RestaurantOrder {
  id: number;
  branch_id: string;
  table_id: number;
  table_number?: string;
  area?: string;
  customer_id?: string | null;
  customer_name?: string | null;
  waiter_id: number;
  waiter_name?: string | null;
  order_number: string;
  diners_count: number;
  status: 'open' | 'in_kitchen' | 'billed' | 'cancelled';
  notes?: string | null;
  subtotal: number;
  tax_amount: number;
  tip_amount: number;
  total_amount: number;
  opened_at?: string;
  closed_at?: string | null;
  items?: RestaurantOrderItem[];
  created_at?: string;
}

export interface RestaurantTable {
  id: number;
  branch_id: string;
  area: string;
  table_number: string;
  capacity: number;
  status: 'available' | 'occupied' | 'reserved' | 'maintenance';
  is_active: boolean;
  current_order?: RestaurantOrder | null;
  created_at?: string;
  updated_at?: string;
}

