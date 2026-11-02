import { Injectable, signal } from '@angular/core';
import { Tenant } from '../models/tenant.model';

@Injectable({
  providedIn: 'root',
})
export class TenantService {
  private readonly STORAGE_KEY = 'xcrm_active_tenant';

  readonly currentTenant = signal<Tenant | null>(this.getInitialTenant());

  setTenant(tenant: Tenant | null): void {
    this.currentTenant.set(tenant);
    if (tenant) {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(tenant));
    } else {
      localStorage.removeItem(this.STORAGE_KEY);
    }
  }

  getTenantId(): string | null {
    return this.currentTenant()?.id ?? null;
  }

  private getInitialTenant(): Tenant | null {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }
}

