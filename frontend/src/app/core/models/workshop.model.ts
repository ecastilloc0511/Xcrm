export type WorkshopAssetType = 'vehicle' | 'machinery' | 'electronic' | 'appliance';

export type WorkshopStatus =
  | 'reception'
  | 'diagnosing'
  | 'waiting_approval'
  | 'in_progress'
  | 'ready'
  | 'delivered'
  | 'cancelled';

export interface WorkshopAsset {
  id: number;
  customer_id: string;
  customer_name?: string;
  asset_type: WorkshopAssetType;
  brand: string;
  model: string;
  year?: number | null;
  identifier: string; // Placa / VIN / Serie
  color?: string | null;
  notes?: string | null;
  created_at?: string;
}

export interface WorkshopOrderItem {
  id: number;
  type: 'labor' | 'part';
  product_id?: number | null;
  product_sku?: string | null;
  description: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface WorkshopOrder {
  id: number;
  branch_id: string;
  branch_name?: string;
  customer_id: string;
  customer_name?: string;
  asset_id: number;
  asset?: WorkshopAsset | null;
  technician_id?: number | null;
  technician_name?: string | null;
  order_number: string;
  status: WorkshopStatus;
  entry_mileage?: number | null;
  fuel_level?: string | null;
  customer_complaint: string;
  diagnostic?: string | null;
  internal_notes?: string | null;
  labor_total: number;
  parts_total: number;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  received_at?: string;
  promised_at?: string | null;
  completed_at?: string | null;
  delivered_at?: string | null;
  items?: WorkshopOrderItem[];
  created_at?: string;
}

