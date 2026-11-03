import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModuleService } from '../../core/services/module.service';
import { TenantService } from '../../core/services/tenant.service';
import { ModuleItem } from '../../core/models/module.model';

@Component({
  selector: 'app-modules',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-slate-900 tracking-tight">Catálogo de Módulos & Suscripciones</h2>
          <p class="text-xs text-slate-500 mt-1">
            Gestión y activación modular de capacidades para 
            <strong class="text-slate-800">{{ tenantService.currentTenant()?.commercial_name }}</strong>.
          </p>
        </div>

        <button
          (click)="moduleService.fetchModules().subscribe()"
          class="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer self-start sm:self-auto flex items-center gap-2 shadow-xs"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
          </svg>
          Sincronizar Catálogo
        </button>
      </div>

      <!-- Messages -->
      @if (actionMessage()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
          <span>{{ actionMessage() }}</span>
          <button (click)="actionMessage.set(null)" class="text-emerald-600 hover:text-emerald-900 cursor-pointer font-bold">&times;</button>
        </div>
      }

      @if (errorMessage()) {
        <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <span>{{ errorMessage() }}</span>
          <button (click)="errorMessage.set(null)" class="text-rose-600 hover:text-rose-900 cursor-pointer font-bold">&times;</button>
        </div>
      }

      <!-- Modules Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        @for (mod of moduleService.modules(); track mod.id) {
          <div
            class="bg-white rounded-xl border p-5 shadow-xs flex flex-col justify-between transition"
            [class.border-indigo-300]="mod.is_active"
            [class.border-slate-200]="!mod.is_active"
          >
            <div>
              <!-- Top Badges -->
              <div class="flex items-center justify-between gap-2 mb-3">
                <span
                  class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border"
                  [class.bg-blue-50]="mod.tier_minimum === 'starter'"
                  [class.text-blue-700]="mod.tier_minimum === 'starter'"
                  [class.border-blue-200]="mod.tier_minimum === 'starter'"
                  [class.bg-amber-50]="mod.tier_minimum === 'pro'"
                  [class.text-amber-700]="mod.tier_minimum === 'pro'"
                  [class.border-amber-200]="mod.tier_minimum === 'pro'"
                  [class.bg-purple-50]="mod.tier_minimum === 'enterprise'"
                  [class.text-purple-700]="mod.tier_minimum === 'enterprise'"
                  [class.border-purple-200]="mod.tier_minimum === 'enterprise'"
                >
                  Plan {{ mod.tier_minimum }}
                </span>

                @if (mod.is_core) {
                  <span class="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                    Núcleo Base
                  </span>
                } @else if (mod.is_active) {
                  <span class="inline-flex items-center gap-1.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Activo
                  </span>
                } @else {
                  <span class="text-[10px] font-semibold bg-slate-100 text-slate-500 px-2 py-0.5 rounded">
                    Inactivo
                  </span>
                }
              </div>

              <!-- Module Info -->
              <h3 class="text-sm font-bold text-slate-900 mb-0.5">{{ mod.name }}</h3>
              <p class="text-[11px] font-mono font-medium text-indigo-600 mb-2">{{ mod.code }} &bull; v{{ mod.version }}</p>
              <p class="text-xs text-slate-600 leading-relaxed mb-4">{{ mod.description }}</p>

              <!-- Dependencies List -->
              @if (mod.dependencies && mod.dependencies.length > 0) {
                <div class="mb-4 pt-3 border-t border-slate-100">
                  <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Dependencias Requeridas:
                  </span>
                  <div class="flex flex-wrap gap-1.5">
                    @for (dep of mod.dependencies; track dep) {
                      <span class="text-[10px] font-mono bg-slate-50 px-2 py-0.5 rounded text-slate-600 border border-slate-200">
                        {{ dep }}
                      </span>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Action Button -->
            <div class="pt-4 border-t border-slate-100 mt-2">
              @if (mod.is_core) {
                <span class="block text-center text-xs text-slate-400 py-1.5 italic font-medium">
                  Módulo central permanente
                </span>
              } @else if (mod.is_active) {
                <button
                  (click)="toggleModule(mod)"
                  [disabled]="busyCode() === mod.code"
                  class="w-full py-2 px-3 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  {{ busyCode() === mod.code ? 'Desactivando...' : 'Desactivar Módulo' }}
                </button>
              } @else {
                <button
                  (click)="toggleModule(mod)"
                  [disabled]="busyCode() === mod.code"
                  class="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50 shadow-xs"
                >
                  {{ busyCode() === mod.code ? 'Activando...' : 'Activar Módulo' }}
                </button>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class ModulesComponent implements OnInit {
  readonly moduleService = inject(ModuleService);
  readonly tenantService = inject(TenantService);

  readonly busyCode = signal<string | null>(null);
  readonly actionMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.moduleService.fetchModules().subscribe();
  }

  toggleModule(mod: ModuleItem): void {
    this.busyCode.set(mod.code);
    this.actionMessage.set(null);
    this.errorMessage.set(null);

    if (mod.is_active) {
      this.moduleService.deactivateModule(mod.code).subscribe({
        next: (res) => {
          this.busyCode.set(null);
          if (res.success) {
            this.actionMessage.set(res.message ?? 'Módulo desactivado correctamente.');
          }
        },
        error: (err) => {
          this.busyCode.set(null);
          this.errorMessage.set(err.error?.error?.message ?? 'No se pudo desactivar el módulo.');
        },
      });
    } else {
      this.moduleService.activateModule(mod.code).subscribe({
        next: (res) => {
          this.busyCode.set(null);
          if (res.success) {
            this.actionMessage.set(res.message ?? 'Módulo activado exitosamente.');
          }
        },
        error: (err) => {
          this.busyCode.set(null);
          this.errorMessage.set(err.error?.error?.message ?? 'No se pudo activar el módulo.');
        },
      });
    }
  }
}
