import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { ModuleItem } from '../models/module.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root',
})
export class ModuleService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = '/api/v1/modules';

  readonly modules = signal<ModuleItem[]>([]);
  readonly loading = signal<boolean>(false);

  fetchModules(): Observable<ApiResponse<ModuleItem[]>> {
    this.loading.set(true);
    return this.http.get<ApiResponse<ModuleItem[]>>(this.API_URL).pipe(
      tap({
        next: (res) => {
          this.loading.set(false);
          if (res.success && res.data) {
            this.modules.set(res.data);
          }
        },
        error: () => this.loading.set(false),
      })
    );
  }

  activateModule(code: string): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(`${this.API_URL}/${code}/activate`, {}).pipe(
      tap((res) => {
        if (res.success) {
          this.fetchModules().subscribe();
        }
      })
    );
  }

  deactivateModule(code: string): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(`${this.API_URL}/${code}/deactivate`, {}).pipe(
      tap((res) => {
        if (res.success) {
          this.fetchModules().subscribe();
        }
      })
    );
  }

  isModuleActive(code: string): boolean {
    if (code === 'CORE') return true;
    const mod = this.modules().find((m) => m.code === code);
    return mod?.is_active ?? false;
  }
}

