import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/api-response.model';
import {
  NotificationTemplate,
  NotificationDispatch,
  TemplatePreview,
  SaveTemplatePayload,
} from '../models/template.model';

@Injectable({
  providedIn: 'root',
})
export class TemplateService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = '/api/v1/templates';

  getTemplates(channel?: string, category?: string): Observable<ApiResponse<NotificationTemplate[]>> {
    let params = new HttpParams();
    if (channel) params = params.set('channel', channel);
    if (category) params = params.set('category', category);

    return this.http.get<ApiResponse<NotificationTemplate[]>>(this.API_URL, { params });
  }

  getTemplate(code: string, channel = 'email'): Observable<ApiResponse<NotificationTemplate>> {
    return this.http.get<ApiResponse<NotificationTemplate>>(`${this.API_URL}/${code}`, {
      params: { channel },
    });
  }

  saveOverride(code: string, payload: SaveTemplatePayload): Observable<ApiResponse<NotificationTemplate>> {
    return this.http.put<ApiResponse<NotificationTemplate>>(`${this.API_URL}/${code}`, payload);
  }

  preview(code: string, channel = 'email', variables: Record<string, any> = {}): Observable<ApiResponse<TemplatePreview>> {
    return this.http.post<ApiResponse<TemplatePreview>>(`${this.API_URL}/${code}/preview`, {
      channel,
      variables,
    });
  }

  sendTest(code: string, recipient: string, channel = 'email'): Observable<ApiResponse<NotificationDispatch>> {
    return this.http.post<ApiResponse<NotificationDispatch>>(`${this.API_URL}/${code}/send-test`, {
      recipient,
      channel,
    });
  }

  resetDefault(code: string, channel = 'email'): Observable<ApiResponse<NotificationTemplate>> {
    return this.http.post<ApiResponse<NotificationTemplate>>(`${this.API_URL}/${code}/reset`, {
      channel,
    });
  }

  getDispatches(): Observable<ApiResponse<NotificationDispatch[]>> {
    return this.http.get<ApiResponse<NotificationDispatch[]>>(`${this.API_URL}/dispatches`);
  }
}

