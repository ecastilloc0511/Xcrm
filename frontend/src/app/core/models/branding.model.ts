export interface TenantBranding {
  id: number;
  tenant_id: string;
  logo_url: string | null;
  logo_dark_url: string | null;
  favicon_url: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  sidebar_color: string;
  theme_mode: 'light' | 'dark' | 'system';
  font_family: string;
  invoice_footer_text: string | null;
  quote_disclaimer: string | null;
  custom_css: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface UpdateBrandingPayload {
  primary_color?: string;
  secondary_color?: string;
  accent_color?: string;
  sidebar_color?: string;
  theme_mode?: 'light' | 'dark' | 'system';
  font_family?: string;
  invoice_footer_text?: string | null;
  quote_disclaimer?: string | null;
  custom_css?: string | null;
}

