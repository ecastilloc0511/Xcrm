import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { TenantService } from '../../core/services/tenant.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="space-y-8 max-w-7xl mx-auto">
      <!-- Welcome Header -->
      <div class="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950/40 rounded-2xl p-6 border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              SaaS Multiempresa
            </span>
            <span class="text-xs text-slate-400 font-mono">
              v1.0.0
            </span>
          </div>
          <h2 class="text-2xl font-bold text-white tracking-tight">
            Bienvenido, {{ authService.currentUser()?.name }}
          </h2>
          <p class="text-sm text-slate-400 mt-1">
            Operando en: <strong class="text-slate-200">{{ tenantService.currentTenant()?.commercial_name }}</strong>
          </p>
        </div>

        <div class="flex items-center gap-3">
          <a
            routerLink="/branches"
            class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition shadow-sm cursor-pointer"
          >
            Ver Sucursales
          </a>
        </div>
      </div>

      <!-- KPI Summary Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Card 1: Tenant Status -->
        <div class="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Estado de Empresa</div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-xl font-bold text-emerald-400 capitalize">
              {{ tenantService.currentTenant()?.status ?? 'Activo' }}
            </span>
          </div>
          <p class="text-xs text-slate-500 mt-2">Licencia activa y verificada</p>
        </div>

        <!-- Card 2: Currency -->
        <div class="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Moneda Base</div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-2xl font-bold text-white">
              {{ tenantService.currentTenant()?.currency ?? 'GTQ' }}
            </span>
            <span class="text-xs text-slate-400">Quetzales</span>
          </div>
          <p class="text-xs text-slate-500 mt-2">Soporte multimoneda habilitado</p>
        </div>

        <!-- Card 3: Timezone -->
        <div class="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Zona Horaria</div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-base font-semibold text-white truncate">
              {{ tenantService.currentTenant()?.timezone ?? 'America/Guatemala' }}
            </span>
          </div>
          <p class="text-xs text-slate-500 mt-2">Sincronización horaria UTC-6</p>
        </div>

        <!-- Card 4: Security Level -->
        <div class="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Aislamiento de Datos</div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-xl font-bold text-indigo-400">Zero-Leak</span>
          </div>
          <p class="text-xs text-slate-500 mt-2">Global Scope & Sanctum Scoped</p>
        </div>
      </div>

      <!-- Roadmap Architecture Preview -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
        <h3 class="text-base font-bold text-white mb-4">Arquitectura Modular en Ejecución</h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="p-4 rounded-lg bg-slate-800/60 border border-slate-700/60">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-bold text-indigo-400">FASE 1 (Activa)</span>
              <span class="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">Completada</span>
            </div>
            <h4 class="text-sm font-semibold text-white">Núcleo SaaS Multiempresa</h4>
            <p class="text-xs text-slate-400 mt-1">Tenants, resolución automática, autenticación Sanctum y sucursales aisladas.</p>
          </div>

          <div class="p-4 rounded-lg bg-slate-800/30 border border-slate-700/40">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-bold text-slate-400">FASE 2</span>
              <span class="text-[10px] bg-slate-700 text-slate-300 px-2 py-0.5 rounded">Siguiente</span>
            </div>
            <h4 class="text-sm font-semibold text-white">Sistema de Módulos</h4>
            <p class="text-xs text-slate-400 mt-1">Catálogo dinámico, manifiestos module.json y middleware de activación por plan.</p>
          </div>

          <div class="p-4 rounded-lg bg-slate-800/30 border border-slate-700/40">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-bold text-slate-400">FASE 4</span>
              <span class="text-[10px] bg-slate-700 text-slate-300 px-2 py-0.5 rounded">Planificado</span>
            </div>
            <h4 class="text-sm font-semibold text-white">CRM Core</h4>
            <p class="text-xs text-slate-400 mt-1">Clientes, Contactos, Prospectos, Embudos de venta, Oportunidades y Cotizaciones.</p>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DashboardComponent {
  readonly authService = inject(AuthService);
  readonly tenantService = inject(TenantService);
}

