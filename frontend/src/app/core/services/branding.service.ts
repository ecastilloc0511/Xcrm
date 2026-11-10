import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { ApiResponse } from '../models/api-response.model';
import { TenantBranding, UpdateBrandingPayload } from '../models/branding.model';

@Injectable({
  providedIn: 'root',
})
export class BrandingService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = '/api/v1/branding';

  readonly currentBranding = signal<TenantBranding | null>(null);

  getBranding(): Observable<ApiResponse<TenantBranding>> {
    return this.http.get<ApiResponse<TenantBranding>>(this.API_URL).pipe(
      tap((res) => {
        if (res.data) {
          this.currentBranding.set(res.data);
          this.applyBrandingTheme(res.data);
        }
      })
    );
  }

  updateBranding(payload: UpdateBrandingPayload): Observable<ApiResponse<TenantBranding>> {
    return this.http.put<ApiResponse<TenantBranding>>(this.API_URL, payload).pipe(
      tap((res) => {
        if (res.data) {
          this.currentBranding.set(res.data);
          this.applyBrandingTheme(res.data);
        }
      })
    );
  }

  uploadAsset(file: File, assetType: string): Observable<ApiResponse<{ asset: any; branding: TenantBranding }>> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('asset_type', assetType);

    return this.http.post<ApiResponse<{ asset: any; branding: TenantBranding }>>(`${this.API_URL}/assets`, formData).pipe(
      tap((res) => {
        if (res.data?.branding) {
          this.currentBranding.set(res.data.branding);
          this.applyBrandingTheme(res.data.branding);
        }
      })
    );
  }

  resetBranding(): Observable<ApiResponse<TenantBranding>> {
    return this.http.post<ApiResponse<TenantBranding>>(`${this.API_URL}/reset`, {}).pipe(
      tap((res) => {
        if (res.data) {
          this.currentBranding.set(res.data);
          this.applyBrandingTheme(res.data);
        }
      })
    );
  }

  applyBrandingTheme(branding: TenantBranding): void {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    root.style.setProperty('--brand-primary', branding.primary_color || '#2B7BFF');
    root.style.setProperty('--brand-secondary', branding.secondary_color || '#0A1024');
    root.style.setProperty('--brand-accent', branding.accent_color || '#10B981');
    root.style.setProperty('--brand-sidebar', branding.sidebar_color || '#0A1024');

    if (branding.font_family) {
      root.style.setProperty('--brand-font', branding.font_family);
    }

    if (branding.favicon_url) {
      let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'shortcut icon';
        document.head.appendChild(link);
      }
      link.href = branding.favicon_url;
    }
  }
}

