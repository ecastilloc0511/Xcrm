import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { TenantService } from '../../core/services/tenant.service';
import { BrandingService } from '../../core/services/branding.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen bg-slate-50 text-slate-800 flex flex-col md:flex-row font-sans relative">
      <!-- Mobile Backdrop Overlay -->
      @if (mobileMenuOpen()) {
        <div
          class="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs md:hidden transition-opacity"
          (click)="closeMobileMenu()"
        ></div>
      }

      <!-- Sidebar (Static on desktop, off-canvas drawer on mobile) -->
      <aside
        class="text-[#B8C2DA] flex flex-col shrink-0 border-r border-[#172347] transition-transform duration-300 ease-in-out z-50
               fixed inset-y-0 left-0 w-72 max-w-[85vw] md:static md:w-64 md:translate-x-0"
        [class.-translate-x-full]="!mobileMenuOpen()"
        [class.translate-x-0]="mobileMenuOpen()"
        [style.backgroundColor]="brandingService.currentBranding()?.sidebar_color || '#0A1024'"
      >
        <!-- Brand Header -->
        <div class="h-16 flex items-center justify-between px-5 border-b border-[#172347]">
          <div class="flex items-center gap-3">
            @if (brandingService.currentBranding()?.logo_url) {
              <img [src]="brandingService.currentBranding()?.logo_url" alt="Logo Empresa" class="w-9 h-9 rounded-xl object-contain shadow-xs bg-white p-0.5" />
            } @else {
              <img src="logo-symbol.svg" alt="XPERTS CRM Logo" class="w-9 h-9 rounded-xl object-contain shadow-xs" />
            }
            <div>
              <div class="flex items-center gap-1 leading-none">
                <span class="font-black text-base tracking-tight text-white font-sans">
                  {{ tenantService.currentTenant()?.commercial_name ? (tenantService.currentTenant()?.commercial_name | slice:0:10) : 'XPERTS' }}
                </span>
                <span class="font-black text-base tracking-tight text-[#2B7BFF]">CRM</span>
              </div>
              <span class="text-[9px] text-[#8C9BBF] font-semibold uppercase tracking-wider block mt-1">Enterprise Platform</span>
            </div>
          </div>

          <!-- Close button for mobile drawer -->
          <button
            (click)="closeMobileMenu()"
            class="md:hidden p-1.5 text-slate-400 hover:text-white hover:bg-[#131B36] rounded-lg transition cursor-pointer"
            title="Cerrar menú"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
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
        <nav (click)="closeMobileMenu()" class="flex-1 p-3.5 space-y-1 overflow-y-auto">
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

          <a
            routerLink="/branding"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"></path>
              </svg>
              <span>Identidad & Marca</span>
            </span>
            <span class="text-[9px] bg-pink-950/60 text-pink-300 px-1.5 py-0.5 rounded font-mono font-semibold">CSS</span>
          </a>

          <a
            routerLink="/templates"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
              </svg>
              <span>Plantillas & Mensajes</span>
            </span>
            <span class="text-[9px] bg-amber-950/60 text-amber-300 px-1.5 py-0.5 rounded font-mono font-semibold">TPL</span>
          </a>

          <a
            routerLink="/integrations"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"></path>
              </svg>
              <span>Integration Hub</span>
            </span>
            <span class="text-[9px] bg-cyan-950/60 text-cyan-400 px-1.5 py-0.5 rounded font-mono font-semibold">API</span>
          </a>

          <a
            routerLink="/widgets"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
              </svg>
              <span>Widgets Web</span>
            </span>
            <span class="text-[9px] bg-emerald-950/60 text-emerald-300 px-1.5 py-0.5 rounded font-mono font-semibold">JS</span>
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
            routerLink="/purchases"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path>
              </svg>
              <span>Compras & Proveedores</span>
            </span>
            <span class="text-[9px] bg-cyan-950/60 text-cyan-400 px-1.5 py-0.5 rounded font-mono font-semibold">OC</span>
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

          <a
            routerLink="/finance"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <span>Finanzas & Tesorería</span>
            </span>
            <span class="text-[9px] bg-emerald-950/60 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-semibold">GTQ</span>
          </a>

          <a
            routerLink="/hr"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
              </svg>
              <span>Recursos Humanos & Nómina</span>
            </span>
            <span class="text-[9px] bg-indigo-950/60 text-indigo-400 px-1.5 py-0.5 rounded font-mono font-semibold">IGSS</span>
          </a>

          <div class="px-3 pt-4 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#627096]">
            Operaciones & Verticales
          </div>

          <a
            routerLink="/pos/terminal"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
              </svg>
              <span>Punto de Venta (POS)</span>
            </span>
            <span class="text-[9px] bg-[#102A43] text-[#38BDF8] px-1.5 py-0.5 rounded font-mono font-semibold">Caja</span>
          </a>

          <a
            routerLink="/appointments"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-[#38BDF8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
              </svg>
              <span>Agenda & Citas</span>
            </span>
            <span class="text-[9px] bg-[#0E3A52] text-[#38BDF8] px-1.5 py-0.5 rounded font-mono font-semibold">Turnos</span>
          </a>

          <a
            routerLink="/restaurant"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
              </svg>
              <span>Restaurante & Comandas</span>
            </span>
            <span class="text-[9px] bg-amber-950/60 text-amber-400 px-1.5 py-0.5 rounded font-mono font-semibold">Mesas</span>
          </a>

          <a
            routerLink="/workshop"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
              </svg>
              <span>Taller & Órdenes (OT)</span>
            </span>
            <span class="text-[9px] bg-purple-950/60 text-purple-400 px-1.5 py-0.5 rounded font-mono font-semibold">Taller</span>
          </a>

          <a
            routerLink="/clinic"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path>
              </svg>
              <span>Clínicas & Expedientes</span>
            </span>
            <span class="text-[9px] bg-emerald-950/60 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-semibold">Salud</span>
          </a>

          <div class="px-3 pt-4 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#627096]">
            Comunicaciones & Canales
          </div>

          <a
            routerLink="/comms/whatsapp"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-[#25D366]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.007c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86.174.086.275.073.376-.044.101-.116.433-.506.549-.68.116-.173.231-.145.39-.086s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824zm-3.423-14.416c-6.627 0-12 5.373-12 12 0 2.155.57 4.179 1.564 5.926l-1.564 5.714 5.865-1.539c1.678.917 3.605 1.439 5.655 1.439 6.627 0 12-5.373 12-12 0-6.627-5.373-12-12-12z"/>
              </svg>
              <span>WhatsApp & Omnicanal</span>
            </span>
            <span class="text-[9px] bg-[#0A2E1D] text-[#34D399] px-1.5 py-0.5 rounded font-mono font-semibold">API</span>
          </a>

          <div class="px-3 pt-4 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#627096]">
            Inteligencia Artificial
          </div>

          <a
            routerLink="/ai/agent"
            routerLinkActive="bg-[#2B7BFF] text-white font-medium shadow-xs"
            class="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#B8C2DA] hover:bg-[#131B36] hover:text-white transition"
          >
            <span class="flex items-center gap-3">
              <svg class="w-4 h-4 shrink-0 text-[#C084FC]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
              </svg>
              <span>Copilot Comercial (AI)</span>
            </span>
            <span class="text-[9px] bg-[#2A1838] text-[#D8B4FE] px-1.5 py-0.5 rounded font-mono font-semibold">BANT</span>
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
      <main class="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50 text-slate-900">
        <!-- Top Executive Navbar -->
        <header class="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between shrink-0 shadow-2xs">
          <div class="flex items-center gap-3">
            <!-- Mobile Hamburger Button -->
            <button
              (click)="toggleMobileMenu()"
              class="md:hidden p-2 -ml-1 text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              title="Abrir menú"
              aria-label="Abrir menú"
            >
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
              </svg>
            </button>

            <!-- Mobile Brand Title -->
            <div class="flex items-center gap-2 md:hidden">
              <span class="font-black text-sm tracking-tight text-slate-900">
                {{ tenantService.currentTenant()?.commercial_name ? (tenantService.currentTenant()?.commercial_name | slice:0:12) : 'XPERTS' }}
              </span>
              <span class="font-black text-sm tracking-tight text-[#2B7BFF]">CRM</span>
            </div>

            <div class="hidden md:flex items-center gap-3">
              <span class="text-xs font-semibold text-slate-600">
                Ambiente de Trabajo Multi-Tenant:
              </span>
              <span class="inline-flex items-center gap-1.5 px-2.5 py-0.8 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                Aislamiento Activo
              </span>
            </div>
          </div>

          <div class="flex items-center gap-3 sm:gap-4">
            <div class="text-right hidden sm:block">
              <span class="text-xs font-bold text-slate-900 block truncate max-w-[150px] lg:max-w-none">
                {{ tenantService.currentTenant()?.commercial_name }}
              </span>
              <span class="text-[10px] text-slate-600 font-mono block">
                Moneda Base: {{ tenantService.currentTenant()?.currency ?? 'GTQ' }}
              </span>
            </div>
            <div class="w-9 h-9 rounded-full bg-[#EBF2FF] border border-[#2B7BFF]/30 text-[#2B7BFF] font-bold flex items-center justify-center text-xs shadow-2xs">
              {{ (authService.currentUser()?.name?.charAt(0) || 'U') | uppercase }}
            </div>
          </div>
        </header>

        <!-- Route View Container -->
        <section class="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto bg-slate-50 text-slate-900">
          <router-outlet></router-outlet>
        </section>
      </main>
    </div>
  `,
})
export class MainLayoutComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly tenantService = inject(TenantService);
  readonly brandingService = inject(BrandingService);

  readonly mobileMenuOpen = signal<boolean>(false);

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.brandingService.getBranding().subscribe({
        error: () => {},
      });
    }
  }
}
