export interface InvoiceItem {
  id?: string;
  item_type: 'bien' | 'servicio';
  description: string;
  quantity: number;
  unit_price: number;
  discount_amount?: number;
  tax_rate: number;
  tax_amount?: number;
  line_total?: number;
}

export interface Invoice {
  id: string;
  internal_code: string;
  dte_type: 'FACT' | 'FCAM' | 'FPEQ' | 'NCRE';
  status: 'draft' | 'certified' | 'annulled';
  dte_uuid?: string;
  dte_series?: string;
  dte_number?: string;
  receiver_tax_id: string;
  receiver_name: string;
  receiver_address?: string;
  receiver_email?: string;
  currency: string;
  exchange_rate: number;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total: number;
  issued_at: string;
  certified_at?: string;
  annulled_at?: string;
  annulment_reason?: string;
  xml_signed?: string;
  customer?: {
    id: string;
    name: string;
    commercial_name?: string;
    tax_id?: string;
  };
  branch?: {
    id: string;
    name: string;
    code: string;
  };
  quote?: {
    id: string;
    quote_number: string;
  };
  items?: InvoiceItem[];
  items_count?: number;
  created_at: string;
}
