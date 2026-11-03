import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { TenantService } from '../../core/services/tenant.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      <!-- Sidebar -->
      <aside class="w-full md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0">
        <!-- Brand -->
        <div class="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
          <div class="w-8 h-8 rounded bg-indigo-600 flex items-center justify-center font-bold text-white text-sm shadow">
            X
          </div>
          <div>
            <span class="font-bold text-base tracking-tight text-white">XPERTS CRM</span>
            <span class="block text-[10px] text-slate-400 font-medium">Enterprise SaaS</span>
          </div>
        </div>

        <!-- Tenant Active Selector -->
        <div class="p-4 border-b border-slate-800/80 bg-slate-900/50">
          <label class="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Empresa Activa
          </label>
          <div class="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-800 border border-slate-700/80">
            <div class="truncate">
              <span class="block text-xs font-semibold text-white truncate">
                {{ tenantService.currentTenant()?.commercial_name ?? 'Sin empresa' }}
              </span>
              <span class="text-[10px] text-indigo-400 font-mono">
                ID: {{ tenantService.currentTenant()?.slug ?? '-' }}
              </span>
            </div>
            <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              {{ tenantService.currentTenant()?.currency ?? 'GTQ' }}
            </span>
          </div>
        </div>

        <!-- Navigation Links -->
        <nav class="flex-1 p-4 space-y-1 overflow-y-auto">
          <a
            routerLink="/dashboard"
            routerLinkActive="bg-indigo-600 text-white font-medium"
            [routerLinkActiveOptions]="{ exact: true }"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
            </svg>
            <span>Panel Principal</span>
          </a>

          <a
            routerLink="/branches"
            routerLinkActive="bg-indigo-600 text-white font-medium"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
            </svg>
            <span>Sucursales</span>
          </a>

          <a
            routerLink="/modules"
            routerLinkActive="bg-indigo-600 text-white font-medium"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path>
            </svg>
            <span>Módulos & Planes</span>
          </a>

          <div class="pt-4 pb-1">
            <span class="px-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">Módulos CRM Core</span>
          </div>

          <div class="space-y-1 text-slate-400">
            <a
              routerLink="/crm/customers"
              routerLinkActive="bg-indigo-600 text-white font-medium"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
              </svg>
              <span>Clientes & Contactos</span>
            </a>

            <a
              routerLink="/crm/leads"
              routerLinkActive="bg-indigo-600 text-white font-medium"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
              </svg>
              <span>Prospectos (Leads)</span>
            </a>

            <a
              routerLink="/crm/opportunities"
              routerLinkActive="bg-indigo-600 text-white font-medium"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <span>Oportunidades</span>
            </a>

            <a
              routerLink="/crm/activities"
              routerLinkActive="bg-indigo-600 text-white font-medium"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
              </svg>
              <span>Tareas y Actividades</span>
            </a>

            <span class="flex items-center justify-between px-3.5 py-2 rounded-lg text-sm text-slate-400 opacity-60 cursor-not-allowed">
              <span class="flex items-center gap-3">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                </svg>
                Cotizaciones
              </span>
              <span class="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded">Fase 4</span>
            </span>
          </div>
        </nav>

        <!-- User Footer & Logout -->
        <div class="p-4 border-t border-slate-800 flex items-center justify-between bg-slate-900">
          <div class="truncate">
            <span class="block text-xs font-semibold text-white truncate">
              {{ authService.currentUser()?.name ?? 'Usuario' }}
            </span>
            <span class="text-[11px] text-slate-400 truncate block">
              {{ authService.currentUser()?.email ?? '' }}
            </span>
          </div>
          <button
            (click)="authService.logout()"
            title="Cerrar sesión"
            class="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition cursor-pointer"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
            </svg>
          </button>
        </div>
      </aside>

      <!-- Main Content Area -->
      <main class="flex-1 flex flex-col overflow-hidden">
        <header class="h-16 bg-slate-900/60 backdrop-blur border-b border-slate-800 flex items-center justify-between px-8">
          <div class="text-xs text-slate-400">
            Entorno Seguro Multiempresa &bull; <span class="text-emerald-400 font-medium">Tenant Isolation Activo</span>
          </div>
          <div class="flex items-center gap-3">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <span class="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
              API v1 Conectada
            </span>
          </div>
        </header>

        <section class="flex-1 p-8 overflow-y-auto">
          <router-outlet></router-outlet>
        </section>
      </main>
    </div>
  `,
})
export class MainLayoutComponent {
  readonly authService = inject(AuthService);
  readonly tenantService = inject(TenantService);
}

