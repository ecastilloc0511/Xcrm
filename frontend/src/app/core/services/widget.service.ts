import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/api-response.model';
import { WebWidget, SaveWidgetPayload, WidgetSession } from '../models/widget.model';

@Injectable({
  providedIn: 'root',
})
export class WidgetService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = '/api/v1/widgets';
  private readonly PUBLIC_API_URL = '/api/v1/public/widget';

  getWidgets(): Observable<ApiResponse<WebWidget[]>> {
    return this.http.get<ApiResponse<WebWidget[]>>(this.API_URL);
  }

  getWidget(id: number): Observable<ApiResponse<WebWidget>> {
    return this.http.get<ApiResponse<WebWidget>>(`${this.API_URL}/${id}`);
  }

  createWidget(payload: SaveWidgetPayload): Observable<ApiResponse<WebWidget>> {
    return this.http.post<ApiResponse<WebWidget>>(this.API_URL, payload);
  }

  updateWidget(id: number, payload: SaveWidgetPayload): Observable<ApiResponse<WebWidget>> {
    return this.http.put<ApiResponse<WebWidget>>(`${this.API_URL}/${id}`, payload);
  }

  toggleWidget(id: number): Observable<ApiResponse<WebWidget>> {
    return this.http.post<ApiResponse<WebWidget>>(`${this.API_URL}/${id}/toggle`, {});
  }

  deleteWidget(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.API_URL}/${id}`);
  }

  getWidgetSessions(id: number): Observable<ApiResponse<WidgetSession[]>> {
    return this.http.get<ApiResponse<WidgetSession[]>>(`${this.API_URL}/${id}/sessions`);
  }

  // Endpoints públicos para simulador interactivo
  getPublicConfig(widgetKey: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.PUBLIC_API_URL}/${widgetKey}/config`);
  }

  initPublicSession(widgetKey: string, sessionToken?: string): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.PUBLIC_API_URL}/${widgetKey}/init`, {
      session_token: sessionToken,
    });
  }

  sendPublicMessage(
    widgetKey: string,
    payload: {
      session_token: string;
      message: string;
      visitor_name?: string;
      visitor_email?: string;
      visitor_phone?: string;
    }
  ): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.PUBLIC_API_URL}/${widgetKey}/message`, payload);
  }
}

