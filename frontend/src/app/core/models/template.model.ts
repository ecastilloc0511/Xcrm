export interface NotificationTemplate {
  id: number;
  tenant_id: string | null;
  code: string;
  name: string;
  channel: 'email' | 'whatsapp' | 'sms' | 'internal';
  category: 'crm' | 'fiscal' | 'appointments' | 'auth' | 'support';
  subject: string | null;
  body_html: string;
  body_text: string | null;
  available_variables: string[];
  is_active: boolean;
  is_customized: boolean;
  version: number;
  created_at?: string;
  updated_at?: string;
}

export interface NotificationDispatch {
  id: number;
  tenant_id: string;
  template_code: string;
  channel: string;
  recipient: string;
  subject: string | null;
  content: string;
  status: 'pending' | 'sent' | 'failed';
  error_message: string | null;
  metadata: Record<string, any> | null;
  sent_at: string | null;
  created_at: string;
}

export interface TemplatePreview {
  template_code: string;
  name: string;
  channel: string;
  is_customized: boolean;
  subject: string | null;
  body_html: string;
  body_text: string | null;
  variables_used: Record<string, any>;
}

export interface SaveTemplatePayload {
  name?: string;
  subject?: string | null;
  body_html: string;
  body_text?: string | null;
  channel?: string;
  is_active?: boolean;
}

