import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { User, AuthSession } from '../models/user.model';
import { ApiResponse } from '../models/api-response.model';
import { TenantService } from './tenant.service';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly tenantService = inject(TenantService);

  private readonly TOKEN_KEY = 'xcrm_auth_token';
  private readonly USER_KEY = 'xcrm_auth_user';
  private readonly API_URL = '/api/v1';

  readonly token = signal<string | null>(localStorage.getItem(this.TOKEN_KEY));
  readonly currentUser = signal<User | null>(this.getInitialUser());
  readonly isAuthenticated = computed(() => !!this.token());

  login(credentials: { email: string; password: string }): Observable<ApiResponse<AuthSession>> {
    return this.http.post<ApiResponse<AuthSession>>(`${this.API_URL}/auth/login`, credentials).pipe(
      tap((response) => {
        if (response.success && response.data) {
          const { token, user } = response.data;
          this.setSession(token, user);

          // Auto-select first available tenant if none selected
          if (!this.tenantService.currentTenant() && user.available_tenants?.length > 0) {
            this.tenantService.setTenant(user.available_tenants[0]);
          }
        }
      })
    );
  }

  logout(): void {
    if (this.token()) {
      this.http.post(`${this.API_URL}/auth/logout`, {}).subscribe({
        complete: () => this.clearSession(),
        error: () => this.clearSession(),
      });
    } else {
      this.clearSession();
    }
  }

  fetchProfile(): Observable<ApiResponse<User>> {
    return this.http.get<ApiResponse<User>>(`${this.API_URL}/auth/me`).pipe(
      tap((response) => {
        if (response.success && response.data) {
          this.currentUser.set(response.data);
          localStorage.setItem(this.USER_KEY, JSON.stringify(response.data));
        }
      })
    );
  }

  hasPermission(permissionCode: string): boolean {
    const user = this.currentUser();
    return user?.permissions?.includes(permissionCode) ?? false;
  }

  private setSession(token: string, user: User): void {
    this.token.set(token);
    this.currentUser.set(user);
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }

  private clearSession(): void {
    this.token.set(null);
    this.currentUser.set(null);
    this.tenantService.setTenant(null);
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.router.navigate(['/login']);
  }

  private getInitialUser(): User | null {
    try {
      const stored = localStorage.getItem(this.USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }
}

