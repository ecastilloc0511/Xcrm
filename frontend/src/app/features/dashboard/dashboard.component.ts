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
    <div class="space-y-6 max-w-7xl mx-auto">
      <!-- Welcome Header Banner -->
      <div class="bg-white rounded-xl p-6 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 mb-1.5">
            <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              SaaS Multiempresa
            </span>
            <span class="text-xs text-slate-400 font-mono">
              XPERTS CRM Enterprise
            </span>
          </div>
          <h2 class="text-2xl font-bold text-slate-900 tracking-tight">
            Panel de Control General
          </h2>
          <p class="text-xs text-slate-500 mt-1">
            Empresa activa: <strong class="text-slate-800 font-semibold">{{ tenantService.currentTenant()?.commercial_name }}</strong>
            &bull; Usuario: <span class="text-slate-700">{{ authService.currentUser()?.name }}</span>
          </p>
        </div>

        <div class="flex items-center gap-2.5">
          <a
            routerLink="/crm/opportunities"
            class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <span>Ver Oportunidades</span>
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
            </svg>
          </a>
          <a
            routerLink="/branches"
            class="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition shadow-xs cursor-pointer"
          >
            Sucursales
          </a>
        </div>
      </div>

      <!-- KPI Summary Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Card 1: Tenant Status -->
        <div class="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Estado de Suscripción</div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-2xl font-bold text-slate-900 capitalize">
              {{ tenantService.currentTenant()?.status ?? 'Activo' }}
            </span>
            <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Operativo
            </span>
          </div>
          <p class="text-xs text-slate-400 mt-2">Licencia Starter empresarial activa</p>
        </div>

        <!-- Card 2: Currency -->
        <div class="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Moneda Contable Base</div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-2xl font-bold text-slate-900">
              {{ tenantService.currentTenant()?.currency ?? 'GTQ' }}
            </span>
            <span class="text-xs font-medium text-slate-500">Quetzales</span>
          </div>
          <p class="text-xs text-slate-400 mt-2">Soporte bimoneda GTQ y USD</p>
        </div>

        <!-- Card 3: Timezone -->
        <div class="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Zona Horaria Operativa</div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-lg font-bold text-slate-900 truncate">
              {{ tenantService.currentTenant()?.timezone ?? 'America/Guatemala' }}
            </span>
          </div>
          <p class="text-xs text-slate-400 mt-2">Sincronización horaria estándar UTC-6</p>
        </div>

        <!-- Card 4: Security Level -->
        <div class="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Aislamiento de Inquilino</div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-2xl font-bold text-indigo-600">Zero-Leak</span>
          </div>
          <p class="text-xs text-slate-400 mt-2">Eloquent Global Scope & Sanctum Scoped</p>
        </div>
      </div>

      <!-- Quick Access Module Shortcuts -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <a
          routerLink="/crm/customers"
          class="bg-white border border-slate-200/90 hover:border-indigo-400 rounded-xl p-4 shadow-xs transition group"
        >
          <div class="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm mb-3 group-hover:scale-105 transition">
            🏢
          </div>
          <h4 class="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition">Clientes & Contactos</h4>
          <p class="text-xs text-slate-500 mt-1">Directorio de cuentas corporativas, NIT y límites crediticios.</p>
        </a>

        <a
          routerLink="/crm/leads"
          class="bg-white border border-slate-200/90 hover:border-indigo-400 rounded-xl p-4 shadow-xs transition group"
        >
          <div class="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm mb-3 group-hover:scale-105 transition">
            🎯
          </div>
          <h4 class="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition">Prospectos Comerciales</h4>
          <p class="text-xs text-slate-500 mt-1">Calificación de leads y conversión atómica en clientes.</p>
        </a>

        <a
          routerLink="/crm/opportunities"
          class="bg-white border border-slate-200/90 hover:border-indigo-400 rounded-xl p-4 shadow-xs transition group"
        >
          <div class="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm mb-3 group-hover:scale-105 transition">
            💼
          </div>
          <h4 class="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition">Oportunidades (Deals)</h4>
          <p class="text-xs text-slate-500 mt-1">Pronóstico de cartera en GTQ/USD y control por etapas.</p>
        </a>

        <a
          routerLink="/crm/activities"
          class="bg-white border border-slate-200/90 hover:border-indigo-400 rounded-xl p-4 shadow-xs transition group"
        >
          <div class="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-sm mb-3 group-hover:scale-105 transition">
            📅
          </div>
          <h4 class="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition">Tareas & Agenda</h4>
          <p class="text-xs text-slate-500 mt-1">Control de llamadas, reuniones y compromisos comerciales.</p>
        </a>
      </div>

      <!-- Roadmap Architecture Progress -->
      <div class="bg-white border border-slate-200/90 rounded-xl p-6 shadow-xs">
        <h3 class="text-base font-bold text-slate-900 mb-4">Estado de Módulos del Sistema</h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-bold text-slate-700">Fase 1: Núcleo Multi-Tenant</span>
              <span class="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded">Completada</span>
            </div>
            <p class="text-xs text-slate-500">Resolución de inquilino, tokens Sanctum, sucursales y bitácoras.</p>
          </div>

          <div class="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-bold text-slate-700">Fase 2: Catálogo de Módulos</span>
              <span class="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded">Completada</span>
            </div>
            <p class="text-xs text-slate-500">Gestión de activación/desactivación granular por empresa.</p>
          </div>

          <div class="p-4 rounded-lg bg-indigo-50/50 border border-indigo-200">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-bold text-indigo-900">Fase 4: CRM Core</span>
              <span class="text-[10px] bg-indigo-600 text-white font-semibold px-2 py-0.5 rounded">En Progreso</span>
            </div>
            <p class="text-xs text-indigo-700">Clientes, Prospectos, Embudos, Oportunidades y Actividades activos.</p>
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
