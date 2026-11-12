export interface WebWidget {
  id: number;
  tenant_id: string;
  widget_key: string;
  name: string;
  title: string;
  subtitle: string;
  welcome_message: string;
  avatar_url: string | null;
  primary_color: string;
  position: 'bottom-right' | 'bottom-left';
  theme_mode: 'light' | 'dark' | 'system';
  allowed_domains: string[];
  require_contact_info: boolean;
  is_active: boolean;
  total_conversations: number;
  total_messages: number;
  embed_script: string;
  created_at?: string;
  updated_at?: string;
}

export interface SaveWidgetPayload {
  name: string;
  title?: string;
  subtitle?: string;
  welcome_message?: string;
  avatar_url?: string | null;
  primary_color?: string;
  position?: 'bottom-right' | 'bottom-left';
  theme_mode?: 'light' | 'dark' | 'system';
  allowed_domains?: string[];
  require_contact_info?: boolean;
  is_active?: boolean;
}

export interface WidgetSession {
  id: number;
  widget_id: number;
  session_token: string;
  visitor_ip: string | null;
  visitor_origin: string | null;
  visitor_name: string | null;
  visitor_email: string | null;
  visitor_phone: string | null;
  customer_id: string | null;
  lead_id: string | null;
  status: string;
  last_activity_at: string;
  created_at: string;
  messages?: { id: number; sender_type: string; message: string; created_at: string }[];
}

