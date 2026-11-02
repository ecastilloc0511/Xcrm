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
          <h2 class="text-xl font-bold text-white tracking-tight">Catálogo de Módulos & Licenciamiento</h2>
          <p class="text-xs text-slate-400 mt-1">
            Activa o desactiva capacidades según las necesidades de 
            <strong class="text-slate-200">{{ tenantService.currentTenant()?.commercial_name }}</strong>.
          </p>
        </div>

        <button
          (click)="moduleService.fetchModules().subscribe()"
          class="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer self-start sm:self-auto flex items-center gap-2"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
          </svg>
          Actualizar Catálogo
        </button>
      </div>

      <!-- Messages -->
      @if (actionMessage()) {
        <div class="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm flex items-center justify-between">
          <span>{{ actionMessage() }}</span>
          <button (click)="actionMessage.set(null)" class="text-emerald-400 hover:text-white cursor-pointer">&times;</button>
        </div>
      }

      @if (errorMessage()) {
        <div class="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-center justify-between">
          <span>{{ errorMessage() }}</span>
          <button (click)="errorMessage.set(null)" class="text-rose-400 hover:text-white cursor-pointer">&times;</button>
        </div>
      }

      <!-- Modules Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        @for (mod of moduleService.modules(); track mod.id) {
          <div
            class="bg-slate-900 rounded-xl border p-5 shadow-sm flex flex-col justify-between transition"
            [class.border-indigo-500/40]="mod.is_active"
            [class.bg-gradient-to-b]="mod.is_active"
            [class.from-slate-900]="mod.is_active"
            [class.to-indigo-950/20]="mod.is_active"
            [class.border-slate-800]="!mod.is_active"
          >
            <div>
              <!-- Top Badges -->
              <div class="flex items-center justify-between gap-2 mb-3">
                <span
                  class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border"
                  [class.bg-indigo-500/10]="mod.tier_minimum === 'starter'"
                  [class.text-indigo-400]="mod.tier_minimum === 'starter'"
                  [class.border-indigo-500/20]="mod.tier_minimum === 'starter'"
                  [class.bg-amber-500/10]="mod.tier_minimum === 'pro'"
                  [class.text-amber-400]="mod.tier_minimum === 'pro'"
                  [class.border-amber-500/20]="mod.tier_minimum === 'pro'"
                  [class.bg-purple-500/10]="mod.tier_minimum === 'enterprise'"
                  [class.text-purple-400]="mod.tier_minimum === 'enterprise'"
                  [class.border-purple-500/20]="mod.tier_minimum === 'enterprise'"
                >
                  Plan {{ mod.tier_minimum }}
                </span>

                @if (mod.is_core) {
                  <span class="text-[10px] font-semibold bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                    Núcleo Base
                  </span>
                } @else if (mod.is_active) {
                  <span class="inline-flex items-center gap-1 text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                    Activo
                  </span>
                } @else {
                  <span class="text-[10px] font-semibold bg-slate-800/80 text-slate-500 px-2 py-0.5 rounded">
                    Inactivo
                  </span>
                }
              </div>

              <!-- Module Info -->
              <h3 class="text-base font-bold text-white mb-1">{{ mod.name }}</h3>
              <p class="text-xs font-mono text-indigo-400 mb-2">{{ mod.code }} &bull; v{{ mod.version }}</p>
              <p class="text-xs text-slate-400 leading-relaxed mb-4">{{ mod.description }}</p>

              <!-- Dependencies List -->
              @if (mod.dependencies && mod.dependencies.length > 0) {
                <div class="mb-4 pt-3 border-t border-slate-800/80">
                  <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block mb-1.5">
                    Dependencias Requeridas:
                  </span>
                  <div class="flex flex-wrap gap-1.5">
                    @for (dep of mod.dependencies; track dep) {
                      <span class="text-[10px] font-mono bg-slate-800 px-2 py-0.5 rounded text-slate-300 border border-slate-700/50">
                        {{ dep }}
                      </span>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Action Button -->
            <div class="pt-4 border-t border-slate-800/80 mt-2">
              @if (mod.is_core) {
                <span class="block text-center text-xs text-slate-500 py-2 italic">
                  Módulo central permanente
                </span>
              } @else if (mod.is_active) {
                <button
                  (click)="toggleModule(mod)"
                  [disabled]="busyCode() === mod.code"
                  class="w-full py-2 px-3 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  {{ busyCode() === mod.code ? 'Desactivando...' : 'Desactivar Módulo' }}
                </button>
              } @else {
                <button
                  (click)="toggleModule(mod)"
                  [disabled]="busyCode() === mod.code"
                  class="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50 shadow-sm"
                >
                  {{ busyCode() === mod.code ? 'Activando...' : 'Activar para esta Empresa' }}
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

