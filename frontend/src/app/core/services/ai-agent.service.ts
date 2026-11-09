import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AiConversation,
  AiMessage,
  AiQuotaUsage,
  SendAiChatDto,
  AiChatResponse,
} from '../models/ai-agent.model';

export interface ConversationListResponse {
  data: AiConversation[];
  meta?: {
    current_page: number;
    last_page: number;
    total: number;
  };
}

export interface MessageListResponse {
  data: AiMessage[];
}

@Injectable({
  providedIn: 'root',
})
export class AiAgentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/ai';

  chat(dto: SendAiChatDto): Observable<AiChatResponse> {
    return this.http.post<AiChatResponse>(`${this.baseUrl}/chat`, dto);
  }

  getConversations(): Observable<ConversationListResponse> {
    return this.http.get<ConversationListResponse>(`${this.baseUrl}/conversations`);
  }

  getMessages(conversationId: number): Observable<MessageListResponse> {
    return this.http.get<MessageListResponse>(`${this.baseUrl}/conversations/${conversationId}/messages`);
  }

  getUsage(): Observable<{ data: AiQuotaUsage }> {
    return this.http.get<{ data: AiQuotaUsage }>(`${this.baseUrl}/usage`);
  }
}

