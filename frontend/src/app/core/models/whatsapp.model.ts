export type MessageDirection = 'inbound' | 'outbound';
export type MessageType = 'text' | 'template' | 'document' | 'image' | 'interactive';
export type MessageStatus = 'queued' | 'sent' | 'delivered' | 'read' | 'failed';

export interface WhatsAppConversation {
  id: number;
  tenant_id: string;
  customer_id?: string | null;
  customer_name?: string | null;
  contact_phone: string;
  contact_name?: string | null;
  last_message_at?: string | null;
  last_message_preview?: string | null;
  unread_count: number;
  status: 'open' | 'closed' | 'archived';
  created_at: string;
}

export interface WhatsAppMessage {
  id: number;
  tenant_id: string;
  conversation_id: number;
  user_id?: number | null;
  user_name?: string | null;
  direction: MessageDirection;
  message_type: MessageType;
  body: string;
  meta_message_id?: string | null;
  status: MessageStatus;
  metadata?: any;
  created_at: string;
}

export interface WhatsAppTemplate {
  id: number;
  tenant_id: string;
  name: string;
  category: 'marketing' | 'utility' | 'authentication';
  language: string;
  body_text: string;
  variables_sample?: string[] | null;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  created_at: string;
}

export interface SendMessageDto {
  phone: string;
  body: string;
  customer_id?: string | null;
}

export interface SendTemplateDto {
  phone: string;
  template_id: number;
  params?: string[];
  customer_id?: string | null;
}
