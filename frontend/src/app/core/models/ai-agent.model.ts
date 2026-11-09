export type AiContextType = 'general' | 'customer' | 'lead' | 'opportunity' | 'quote';
export type AiRole = 'system' | 'user' | 'assistant' | 'tool';

export interface AiConversation {
  id: number;
  tenant_id: string;
  user_id: number;
  user_name?: string;
  title: string;
  context_type: AiContextType;
  context_id?: string | null;
  total_tokens: number;
  created_at: string;
  updated_at: string;
}

export interface AiMessage {
  id: number;
  tenant_id: string;
  conversation_id: number;
  role: AiRole;
  content: string;
  tokens: number;
  tool_calls?: any;
  created_at: string;
}

export interface AiQuotaUsage {
  monthly_token_limit: number;
  tokens_used_this_month: number;
  tokens_remaining: number;
  usage_percentage: number;
  reset_date: string;
}

export interface SendAiChatDto {
  prompt: string;
  conversation_id?: number | null;
  context_type?: AiContextType;
  context_id?: string | null;
}

export interface AiChatResponse {
  conversation: AiConversation;
  message: AiMessage;
  quota: {
    used: number;
    limit: number;
    remaining: number;
  };
}

