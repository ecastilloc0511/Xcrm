export type ProductType = 'product' | 'service';
export type MovementType = 'entry' | 'exit' | 'adjustment' | 'sale' | 'transfer_in' | 'transfer_out';

export interface ProductCategory {
  id: number;
  tenant_id: string;
  name: string;
  code?: string;
  description?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface BranchStock {
  branch_id: string;
  branch_name: string;
  current_stock: number;
  reserved_stock: number;
}

export interface Product {
  id: number;
  tenant_id: string;
  category_id?: number | null;
  category_name?: string | null;
  sku: string;
  barcode?: string | null;
  name: string;
  description?: string | null;
  type: ProductType;
  unit_of_measure: string;
  cost_price: number;
  sale_price: number;
  tax_rate: number;
  min_stock_alert: number;
  is_active: boolean;
  total_stock: number;
  stocks_by_branch?: BranchStock[];
  created_at?: string;
  updated_at?: string;
}

export interface InventoryMovement {
  id: number;
  tenant_id: string;
  product_id: number;
  branch_id: string;
  branch_name?: string;
  user_id?: number | null;
  user_name?: string | null;
  type: MovementType;
  quantity: number;
  unit_cost: number;
  stock_before: number;
  stock_after: number;
  reference_type?: string | null;
  reference_id?: number | null;
  notes?: string | null;
  created_at: string;
}

export interface CreateProductDto {
  name: string;
  sku: string;
  barcode?: string;
  category_id?: number | null;
  description?: string;
  type: ProductType;
  unit_of_measure?: string;
  cost_price: number;
  sale_price: number;
  tax_rate?: number;
  min_stock_alert?: number;
  initial_stock?: number;
  initial_branch_id?: string;
}

export interface AdjustStockDto {
  branch_id: string;
  type: 'entry' | 'exit' | 'adjustment';
  quantity: number;
  notes?: string;
}

