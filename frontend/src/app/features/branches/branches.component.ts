import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Branch } from '../../core/models/tenant.model';
import { ApiResponse } from '../../core/models/api-response.model';
import { TenantService } from '../../core/services/tenant.service';

@Component({
  selector: 'app-branches',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto">
      <!-- Header with Action -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-slate-900 tracking-tight">Sucursales Empresariales</h2>
          <p class="text-xs text-slate-500 mt-1">
            Gestión de sedes y puntos de atención para 
            <strong class="text-slate-800">{{ tenantService.currentTenant()?.commercial_name }}</strong>
          </p>
        </div>

        <button
          (click)="showCreateModal.set(true)"
          class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-xs flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
          </svg>
          Nueva Sucursal
        </button>
      </div>

      <!-- Alert Messages -->
      @if (successMessage()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
          <span>{{ successMessage() }}</span>
          <button (click)="successMessage.set(null)" class="text-emerald-600 hover:text-emerald-900 cursor-pointer font-bold">&times;</button>
        </div>
      }

      @if (errorMessage()) {
        <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <span>{{ errorMessage() }}</span>
          <button (click)="errorMessage.set(null)" class="text-rose-600 hover:text-rose-900 cursor-pointer font-bold">&times;</button>
        </div>
      }

      <!-- Branches Table -->
      <div class="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-slate-700">
            <thead class="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th class="px-5 py-3.5">Código</th>
                <th class="px-5 py-3.5">Nombre</th>
                <th class="px-5 py-3.5">Dirección</th>
                <th class="px-5 py-3.5">Teléfono</th>
                <th class="px-5 py-3.5 text-center">Tipo</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @if (loading()) {
                <tr>
                  <td colspan="5" class="px-6 py-12 text-center text-slate-400">
                    <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mb-2"></div>
                    <p>Cargando sucursales...</p>
                  </td>
                </tr>
              } @else if (branches().length === 0) {
                <tr>
                  <td colspan="5" class="px-6 py-12 text-center text-slate-400">
                    No hay sucursales registradas para esta empresa.
                  </td>
                </tr>
              } @else {
                @for (branch of branches(); track branch.id) {
                  <tr class="hover:bg-slate-50/80 transition">
                    <td class="px-5 py-3.5 font-mono font-medium text-indigo-600">
                      {{ branch.code }}
                    </td>
                    <td class="px-5 py-3.5 font-semibold text-slate-900">
                      {{ branch.name }}
                    </td>
                    <td class="px-5 py-3.5 text-slate-600">
                      {{ branch.address || '—' }}
                    </td>
                    <td class="px-5 py-3.5 text-slate-600 font-mono">
                      {{ branch.phone || '—' }}
                    </td>
                    <td class="px-5 py-3.5 text-center">
                      @if (branch.is_main) {
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Principal
                        </span>
                      } @else {
                        <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600">
                          Secundaria
                        </span>
                      }
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Create Branch Modal -->
      @if (showCreateModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs">
          <div class="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 p-6">
            <div class="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 class="text-base font-bold text-slate-900">Registrar Nueva Sucursal</h3>
              <button (click)="showCreateModal.set(false)" class="text-slate-400 hover:text-slate-600 cursor-pointer">
                &times;
              </button>
            </div>

            <form [formGroup]="form" (ngSubmit)="onCreateBranch()" class="mt-5 space-y-4">
              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Código *</label>
                <input
                  type="text"
                  formControlName="code"
                  placeholder="ej. SUC-02"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Nombre *</label>
                <input
                  type="text"
                  formControlName="name"
                  placeholder="ej. Sucursal Zona 10"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Dirección</label>
                <input
                  type="text"
                  formControlName="address"
                  placeholder="ej. Km 14.5 Carretera a El Salvador"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Teléfono</label>
                <input
                  type="text"
                  formControlName="phone"
                  placeholder="+502 2300-4400"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div class="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="is_main"
                  formControlName="is_main"
                  class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label for="is_main" class="text-xs text-slate-700 cursor-pointer">Definir como Sucursal Principal</label>
              </div>

              <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  (click)="showCreateModal.set(false)"
                  class="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="form.invalid || creating()"
                  class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer shadow-xs"
                >
                  {{ creating() ? 'Guardando...' : 'Guardar Sucursal' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class BranchesComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  readonly tenantService = inject(TenantService);

  readonly branches = signal<Branch[]>([]);
  readonly loading = signal(false);
  readonly creating = signal(false);
  readonly showCreateModal = signal(false);
  readonly successMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(30)]],
    name: ['', [Validators.required, Validators.maxLength(150)]],
    address: [''],
    phone: [''],
    is_main: [false],
  });

  ngOnInit(): void {
    this.loadBranches();
  }

  loadBranches(): void {
    this.loading.set(true);
    this.http.get<ApiResponse<Branch[]>>('/api/v1/branches').subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.branches.set(res.data);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.error?.message ?? 'Error al cargar las sucursales.');
      },
    });
  }

  onCreateBranch(): void {
    if (this.form.invalid) return;

    this.creating.set(true);
    this.errorMessage.set(null);

    this.http.post<ApiResponse<Branch>>('/api/v1/branches', this.form.value).subscribe({
      next: (res) => {
        this.creating.set(false);
        if (res.success && res.data) {
          this.successMessage.set('Sucursal creada exitosamente.');
          this.showCreateModal.set(false);
          this.form.reset({ is_main: false });
          this.loadBranches();
        }
      },
      error: (err) => {
        this.creating.set(false);
        this.errorMessage.set(err.error?.error?.message ?? 'Error al registrar la sucursal.');
      },
    });
  }
}
