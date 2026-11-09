import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  WhatsAppConversation,
  WhatsAppMessage,
  WhatsAppTemplate,
  SendMessageDto,
  SendTemplateDto,
} from '../models/whatsapp.model';

export interface ConversationListResponse {
  data: WhatsAppConversation[];
  meta?: {
    current_page: number;
    last_page: number;
    total: number;
  };
}

export interface MessageListResponse {
  data: WhatsAppMessage[];
}

export interface TemplateListResponse {
  data: WhatsAppTemplate[];
}

export interface SingleMessageResponse {
  data: WhatsAppMessage;
}

@Injectable({
  providedIn: 'root',
})
export class WhatsAppService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/comms/whatsapp';

  getConversations(search?: string): Observable<ConversationListResponse> {
    const params: any = {};
    if (search) params.search = search;
    return this.http.get<ConversationListResponse>(`${this.baseUrl}/conversations`, { params });
  }

  getMessages(conversationId: number): Observable<MessageListResponse> {
    return this.http.get<MessageListResponse>(`${this.baseUrl}/conversations/${conversationId}/messages`);
  }

  sendMessage(dto: SendMessageDto): Observable<SingleMessageResponse> {
    return this.http.post<SingleMessageResponse>(`${this.baseUrl}/send`, dto);
  }

  sendTemplate(dto: SendTemplateDto): Observable<SingleMessageResponse> {
    return this.http.post<SingleMessageResponse>(`${this.baseUrl}/send-template`, dto);
  }

  getTemplates(): Observable<TemplateListResponse> {
    return this.http.get<TemplateListResponse>(`${this.baseUrl}/templates`);
  }

  createTemplate(payload: { name: string; category: string; language?: string; body_text: string }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/templates`, payload);
  }

  simulateInbound(phone: string, body: string, contactName?: string): Observable<SingleMessageResponse> {
    return this.http.post<SingleMessageResponse>(`${this.baseUrl}/simulate-inbound`, {
      phone,
      body,
      contact_name: contactName,
    });
  }
}
