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
    <div class="min-h-screen bg-slate-50 text-slate-800 flex flex-col md:flex-row font-sans">
      <!-- Sidebar -->
      <aside class="w-full md:w-64 bg-[#0A1024] text-[#B8C2DA] flex flex-col shrink-0 border-r border-[#172347]">
        <!-- Brand Header -->
        <div class="h-16 flex items-center px-6 border-b border-[#172347] gap-3">
          <img src="logo-symbol.svg" alt="XPERTS CRM Logo" class="w-9 h-9 rounded-xl object-contain shadow-xs" />
          <div>
            <div class="flex items-center gap-1 leading-none">
              <span class="font-black text-base tracking-tight text-white font-sans">XPERTS</span>
              <span class="font-black text-base tracking-tight text-[#2B7BFF]">CRM</span>
            </div>
            <span class="text-[9px] text-[#8C9BBF] font-semibold uppercase tracking-wider block mt-1">Enterprise Platform</span>
          </div>
        </div>

        <!-- Active Tenant Callout -->
        <div class="p-3.5 border-b border-[#172347] bg-[#070B1A]">
          <div class="text-[10px] font-bold uppercase tracking-wider text-[#8C9BBF] mb-1.5 flex items-center justify-between">
            <span>Empresa Activa</span>
            <span class="px-1.5 py-0.2 rounded text-[9px] font-mono font-medium bg-[#2B7BFF]/15 text-[#2B7BFF] border border-[#2B7BFF]/30">
              {{ tenantService.currentTenant()?.currency ?? 'GTQ' }}
            </span>
          </div>
          <div class="px-3 py-2 rounded-lg bg-[#131B36] border border-[#1E2B52]">
            <span class="block text-xs font-semibold text-white truncate">
              {{ tenantService.currentTenant()?.commercial_name ?? 'Cargando empresa...' }}
            </span>
            <span class="text-[10px] text-[#8C9BBF] font-mono block mt-0.5">
              Slug: {{ tenantService.currentTenant()?.slug ?? '-' }}
            </span>
          </div>
        </div>

        <!-- Navigation Links -->
        <nav class="flex-1 p-3.5 space-y-1 overflow-y-auto">
          <div class="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#627096]">
            General
          </div>

          <a
            routerLink="/dashboard"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            [routerLinkActiveOptions]="{ exact: true }"
            class="flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
            </svg>
            <span>Panel Principal</span>
          </a>

          <a
            routerLink="/branches"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
            </svg>
            <span>Sucursales</span>
          </a>

          <a
            routerLink="/modules"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path>
            </svg>
            <span>Módulos & Suscripción</span>
          </a>

          <div class="px-3 pt-4 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#627096]">
            Comercial (CRM Core)
          </div>

          <a
            routerLink="/crm/customers"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
            </svg>
            <span>Clientes & Contactos</span>
          </a>

          <a
            routerLink="/crm/leads"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
            </svg>
            <span>Prospectos (Leads)</span>
          </a>

          <a
            routerLink="/crm/opportunities"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <span>Oportunidades (Deals)</span>
          </a>

          <a
            routerLink="/crm/activities"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
            </svg>
            <span>Tareas & Actividades</span>
          </a>

          <div class="px-3 pt-4 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#627096]">
            Facturación & Ventas
          </div>

          <a
            routerLink="/crm/quotes"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
            <span>Cotizaciones</span>
          </a>

          <a
            routerLink="/inventory/products"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path>
              </svg>
              <span>Productos & Inventario</span>
            </span>
            <span class="text-[9px] bg-[#102A43] text-[#38BDF8] px-1.5 py-0.5 rounded font-mono font-semibold">Stock</span>
          </a>

          <a
            routerLink="/fiscal/invoices"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2zM10 8.5a.5.5 0 11-1 0 .5.5 0 011 0zm5 5a.5.5 0 11-1 0 .5.5 0 011 0z"></path>
              </svg>
              <span>Facturación SAT (FEL)</span>
            </span>
            <span class="text-[9px] bg-[#102A43] text-[#38BDF8] px-1.5 py-0.5 rounded font-mono font-semibold">DTE</span>
          </a>
        </nav>

        <!-- User Profile Footer -->
        <div class="p-3.5 border-t border-[#172347] bg-[#070B1A] flex items-center justify-between">
          <div class="truncate">
            <span class="block text-xs font-semibold text-white truncate">
              {{ authService.currentUser()?.name ?? 'Usuario' }}
            </span>
            <span class="text-[10px] text-[#8C9BBF] truncate block">
              {{ authService.currentUser()?.email ?? '' }}
            </span>
          </div>
          <button
            (click)="authService.logout()"
            title="Cerrar sesión"
            class="p-1.5 text-[#8C9BBF] hover:text-[#FF3347] hover:bg-[#131B36] rounded-lg transition cursor-pointer"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
            </svg>
          </button>
        </div>
      </aside>

      <!-- Main Content Stage -->
      <main class="flex-1 flex flex-col min-w-0 overflow-hidden">
        <!-- Top Executive Navbar -->
        <header class="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0 shadow-2xs">
          <div class="flex items-center gap-3">
            <span class="text-xs font-medium text-slate-500">
              Ambiente de Trabajo Multi-Tenant:
            </span>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.8 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Aislamiento Activo
            </span>
          </div>

          <div class="flex items-center gap-4">
            <div class="text-right hidden sm:block">
              <span class="text-xs font-semibold text-slate-800 block">
                {{ tenantService.currentTenant()?.commercial_name }}
              </span>
              <span class="text-[10px] text-slate-500 font-mono block">
                Moneda Base: {{ tenantService.currentTenant()?.currency ?? 'GTQ' }}
              </span>
            </div>
            <div class="w-9 h-9 rounded-full bg-[#EBF2FF] border border-[#2B7BFF]/30 text-[#2B7BFF] font-bold flex items-center justify-center text-xs shadow-2xs">
              {{ (authService.currentUser()?.name?.charAt(0) || 'U') | uppercase }}
            </div>
          </div>
        </header>

        <!-- Route View Container -->
        <section class="flex-1 p-6 lg:p-8 overflow-y-auto">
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
