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
          <h2 class="text-xl font-bold text-white tracking-tight">Sucursales Empresariales</h2>
          <p class="text-xs text-slate-400 mt-1">
            Gestión de ubicaciones y puntos de atención para 
            <strong class="text-slate-300">{{ tenantService.currentTenant()?.commercial_name }}</strong>
          </p>
        </div>

        <button
          (click)="showCreateModal.set(true)"
          class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition shadow-sm flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
          </svg>
          Nueva Sucursal
        </button>
      </div>

      <!-- Alert Message -->
      @if (successMessage()) {
        <div class="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm flex items-center justify-between">
          <span>{{ successMessage() }}</span>
          <button (click)="successMessage.set(null)" class="text-emerald-400 hover:text-white cursor-pointer">&times;</button>
        </div>
      }

      @if (errorMessage()) {
        <div class="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-center justify-between">
          <span>{{ errorMessage() }}</span>
          <button (click)="errorMessage.set(null)" class="text-rose-400 hover:text-white cursor-pointer">&times;</button>
        </div>
      }

      <!-- Branches Table -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-slate-300">
            <thead class="bg-slate-800/60 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th class="px-6 py-3.5">Código</th>
                <th class="px-6 py-3.5">Nombre</th>
                <th class="px-6 py-3.5">Dirección</th>
                <th class="px-6 py-3.5">Teléfono</th>
                <th class="px-6 py-3.5">Tipo</th>
                <th class="px-6 py-3.5">Estado</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/80">
              @if (loading()) {
                <tr>
                  <td colspan="6" class="px-6 py-8 text-center text-slate-500">
                    Cargando sucursales de la empresa...
                  </td>
                </tr>
              } @else if (branches().length === 0) {
                <tr>
                  <td colspan="6" class="px-6 py-8 text-center text-slate-500">
                    No hay sucursales registradas para esta empresa.
                  </td>
                </tr>
              } @else {
                @for (branch of branches(); track branch.id) {
                  <tr class="hover:bg-slate-800/40 transition">
                    <td class="px-6 py-4 font-mono text-xs font-semibold text-indigo-400">
                      {{ branch.code }}
                    </td>
                    <td class="px-6 py-4 font-medium text-white">
                      {{ branch.name }}
                    </td>
                    <td class="px-6 py-4 text-xs text-slate-400">
                      {{ branch.address ?? 'Sin dirección' }}
                    </td>
                    <td class="px-6 py-4 text-xs text-slate-400 font-mono">
                      {{ branch.phone ?? 'N/A' }}
                    </td>
                    <td class="px-6 py-4">
                      @if (branch.is_main) {
                        <span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                          Principal
                        </span>
                      } @else {
                        <span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-400">
                          Secundaria
                        </span>
                      }
                    </td>
                    <td class="px-6 py-4">
                      <span class="inline-flex items-center gap-1.5 text-xs text-emerald-400">
                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                        Activa
                      </span>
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
        <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div class="bg-slate-900 border border-slate-800 rounded-xl max-w-lg w-full p-6 shadow-2xl">
            <div class="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
              <h3 class="text-lg font-bold text-white">Registrar Nueva Sucursal</h3>
              <button (click)="showCreateModal.set(false)" class="text-slate-400 hover:text-white cursor-pointer">&times;</button>
            </div>

            <form [formGroup]="form" (ngSubmit)="onCreateBranch()" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Código Único (Interno)</label>
                <input
                  type="text"
                  formControlName="code"
                  placeholder="ej. SUC-02"
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Nombre Comercial</label>
                <input
                  type="text"
                  formControlName="name"
                  placeholder="ej. Sucursal Carretera a El Salvador"
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Dirección</label>
                <input
                  type="text"
                  formControlName="address"
                  placeholder="ej. Km 14.5 Carretera a El Salvador"
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Teléfono</label>
                <input
                  type="text"
                  formControlName="phone"
                  placeholder="+502 2300-4400"
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div class="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="is_main"
                  formControlName="is_main"
                  class="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-indigo-500"
                />
                <label for="is_main" class="text-xs text-slate-300 cursor-pointer">Definir como Sucursal Principal</label>
              </div>

              <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-800 mt-6">
                <button
                  type="button"
                  (click)="showCreateModal.set(false)"
                  class="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-sm transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="form.invalid || creating()"
                  class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium transition cursor-pointer"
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

