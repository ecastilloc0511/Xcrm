import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { TenantService } from '../../core/services/tenant.service';
import { ExecutiveDashboardService } from '../../core/services/executive-dashboard.service';
import {
  ExecutiveDashboardData,
  AdminPackage,
  AddonModule,
  ModuleActivationRequest,
} from '../../core/models/dashboard.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto pb-12">
      <!-- Top Intelligence Bar & Filter Controls -->
      <div class="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-5">
        <div>
          <div class="flex items-center gap-2 mb-1.5">
            <span class="w-2.5 h-2.5 rounded-full bg-sky-500 animate-pulse"></span>
            <span class="text-[11px] font-extrabold uppercase tracking-widest text-sky-700">
              Centro de Inteligencia Comercial & Operativa
            </span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            Dashboard Ejecutivo
          </h1>
          <p class="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
            <span class="text-base">💼</span>
            <span>Vista Global del Negocio - Multi-Sucursal ({{ tenantService.currentTenant()?.commercial_name }})</span>
          </p>
        </div>

        <!-- Filter Controls Toolbar -->
        <div class="flex flex-wrap items-center gap-3">
          <!-- Branch Selector -->
          <div class="flex flex-col">
            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Sucursal</span>
            <select
              [(ngModel)]="selectedBranch"
              (change)="loadMetrics()"
              class="bg-slate-900 text-white text-xs font-semibold px-3 py-2 rounded-xl border border-slate-800 shadow-xs focus:ring-2 focus:ring-sky-500 outline-none cursor-pointer"
            >
              <option value="">Todas las sucursales</option>
              @for (b of branches(); track b.id) {
                <option [value]="b.id">{{ b.name }} ({{ b.code }})</option>
              }
            </select>
          </div>

          <!-- Quick Period Presets -->
          <div class="flex flex-col">
            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Periodo</span>
            <div class="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800">
              <button
                (click)="setPeriod('today')"
                [class.bg-sky-500]="selectedPeriod === 'today'"
                [class.text-white]="selectedPeriod === 'today'"
                [class.text-slate-400]="selectedPeriod !== 'today'"
                class="px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer"
              >
                Hoy
              </button>
              <button
                (click)="setPeriod('week')"
                [class.bg-sky-500]="selectedPeriod === 'week'"
                [class.text-white]="selectedPeriod === 'week'"
                [class.text-slate-400]="selectedPeriod !== 'week'"
                class="px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer"
              >
                Semana
              </button>
              <button
                (click)="setPeriod('month')"
                [class.bg-sky-500]="selectedPeriod === 'month'"
                [class.text-white]="selectedPeriod === 'month'"
                [class.text-slate-400]="selectedPeriod !== 'month'"
                class="px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer"
              >
                Este Mes
              </button>
              <button
                (click)="setPeriod('last_month')"
                [class.bg-sky-500]="selectedPeriod === 'last_month'"
                [class.text-white]="selectedPeriod === 'last_month'"
                [class.text-slate-400]="selectedPeriod !== 'last_month'"
                class="px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer"
              >
                Mes Pasado
              </button>
            </div>
          </div>

          <!-- Custom Date Range -->
          <div class="flex flex-col">
            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Rango de Fechas</span>
            <div class="flex items-center gap-1.5 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
              <input
                type="date"
                [(ngModel)]="customStartDate"
                class="text-xs text-slate-800 outline-none font-mono"
              />
              <span class="text-slate-400 text-xs">-</span>
              <input
                type="date"
                [(ngModel)]="customEndDate"
                class="text-xs text-slate-800 outline-none font-mono"
              />
              <button
                (click)="applyCustomDates()"
                class="p-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white transition cursor-pointer"
                title="Filtrar por rango"
              >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                </svg>
              </button>
            </div>
          </div>

          <!-- Superadmin Admin Toggle Button -->
          <div class="flex flex-col self-end">
            <button
              (click)="openSuperadminModal()"
              class="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-xs font-bold shadow-sm transition flex items-center gap-2 cursor-pointer"
            >
              <span>⚙️ Superadmin: Precios & Módulos</span>
              @if (pendingRequestsCount() > 0) {
                <span class="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-mono font-bold animate-pulse">
                  {{ pendingRequestsCount() }}
                </span>
              }
            </button>
          </div>
        </div>
      </div>

      <!-- Financials Banner: Ventas vs Gastos vs Margen -->
      @if (metrics(); as m) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <!-- Total Ventas -->
          <div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs relative overflow-hidden">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Ventas Facturadas</span>
              <span class="p-2 rounded-xl bg-blue-50 text-blue-600">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
              </span>
            </div>
            <div class="mt-3 text-2xl font-black text-slate-900 tracking-tight">
              {{ m.currency }} {{ m.financials.total_sales | number:'1.2-2' }}
            </div>
            <p class="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
              <span>↑ Ingresos del periodo</span>
            </p>
          </div>

          <!-- Total Gastos & Compras -->
          <div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs relative overflow-hidden">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Gastos & Compras</span>
              <span class="p-2 rounded-xl bg-rose-50 text-rose-600">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path>
                </svg>
              </span>
            </div>
            <div class="mt-3 text-2xl font-black text-slate-900 tracking-tight">
              {{ m.currency }} {{ m.financials.total_expenses | number:'1.2-2' }}
            </div>
            <p class="text-[11px] text-slate-500 font-medium mt-1">Egresos operativos y proveedores</p>
          </div>

          <!-- Utilidad Neta / Flujo Operativo -->
          <div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs relative overflow-hidden">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Utilidad Operativa Neta</span>
              <span class="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
                </svg>
              </span>
            </div>
            <div class="mt-3 text-2xl font-black text-emerald-600 tracking-tight">
              {{ m.currency }} {{ m.financials.net_profit | number:'1.2-2' }}
            </div>
            <p class="text-[11px] text-slate-500 font-medium mt-1">Balance positivo de caja</p>
          </div>

          <!-- Margen Operativo -->
          <div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs relative overflow-hidden">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Margen Operativo</span>
              <span class="p-2 rounded-xl bg-purple-50 text-purple-600">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
                </svg>
              </span>
            </div>
            <div class="mt-3 text-2xl font-black text-purple-700 tracking-tight">
              {{ m.financials.operating_margin }}%
            </div>
            <p class="text-[11px] text-slate-500 font-medium mt-1">Rentabilidad bruta sobre ventas</p>
          </div>
        </div>

        <!-- Row 1: Pipeline & Origen (similar a la captura) -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <!-- Card: Total Oportunidades -->
          <div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div>
              <div class="flex items-center gap-2 mb-3">
                <span class="w-2.5 h-2.5 rounded-full bg-pink-500"></span>
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">Total Oportunidades</h3>
              </div>
              <div class="text-3xl font-black text-slate-900 mt-2">
                {{ m.pipeline.total_opportunities }}
              </div>
              <p class="text-xs text-slate-500 mt-1">Oportunidades registradas en el pipeline comercial</p>
            </div>
            <div class="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100">
              <span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {{ m.pipeline.won_count }} Ganadas
              </span>
              <span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                {{ m.pipeline.active_count }} Activas
              </span>
              <span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                {{ m.pipeline.lost_count }} Perdidas
              </span>
            </div>
          </div>

          <!-- Card: Oportunidades por Etapa -->
          <div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div>
              <div class="flex items-center gap-2 mb-3">
                <span class="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">Oportunidades por Etapa</h3>
              </div>
              <div class="space-y-2 mt-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-slate-600 flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-amber-400"></span> Diagnóstico
                  </span>
                  <span class="font-bold text-slate-900">3</span>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-slate-600 flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-sky-400"></span> Lead Calificado
                  </span>
                  <span class="font-bold text-slate-900">5</span>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-slate-600 flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-indigo-400"></span> Propuesta Enviada
                  </span>
                  <span class="font-bold text-slate-900">4</span>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-slate-600 flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-emerald-500"></span> Cierre Ganado
                  </span>
                  <span class="font-bold text-slate-900">{{ m.pipeline.won_count }}</span>
                </div>
              </div>
            </div>
            <div class="pt-3 border-t border-slate-100 text-[11px] text-slate-400 font-medium">
              Flujo dinámico sincronizado
            </div>
          </div>

          <!-- Card: Origen de las Oportunidades (Donut Visual) -->
          <div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div>
              <div class="flex items-center gap-2 mb-2">
                <span class="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">Origen de Oportunidades</h3>
              </div>
              <!-- Donut Visual SVG -->
              <div class="flex items-center justify-center py-2">
                <div class="relative w-28 h-28 flex items-center justify-center">
                  <svg class="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <!-- Background circle -->
                    <path
                      class="text-slate-100"
                      stroke-width="4.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <!-- Segments -->
                    <path
                      class="text-blue-500"
                      stroke-dasharray="35, 100"
                      stroke-width="4.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      class="text-emerald-500"
                      stroke-dasharray="25, 100"
                      stroke-dashoffset="-35"
                      stroke-width="4.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      class="text-pink-500"
                      stroke-dasharray="20, 100"
                      stroke-dashoffset="-60"
                      stroke-width="4.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      class="text-purple-500"
                      stroke-dasharray="20, 100"
                      stroke-dashoffset="-80"
                      stroke-width="4.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <div class="absolute text-center leading-none">
                    <span class="text-[10px] text-slate-400 block font-bold">CANALES</span>
                    <span class="text-xs font-black text-slate-900">Omni</span>
                  </div>
                </div>
              </div>
            </div>
            <!-- Legend -->
            <div class="grid grid-cols-2 gap-1 text-[11px] font-medium text-slate-600">
              @for (o of m.origins; track o.name) {
                <div class="flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full" [style.backgroundColor]="o.color"></span>
                  <span class="truncate">{{ o.name }}: <strong>{{ o.percentage }}%</strong></span>
                </div>
              }
            </div>
          </div>

          <!-- Card: Valor Ganado en Pipeline (Highlight similar al de la imagen) -->
          <div class="bg-gradient-to-br from-white via-sky-50/40 to-blue-50/50 rounded-2xl p-5 border border-sky-200/90 shadow-xs flex flex-col justify-between">
            <div>
              <div class="flex items-center gap-2 mb-2">
                <span class="text-amber-500 text-sm">🔥</span>
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">Valor Ganado en Pipeline</h3>
              </div>
              <div class="mt-4">
                <div class="text-3xl lg:text-4xl font-black text-sky-600 tracking-tight">
                  {{ m.pipeline.won_pipeline_value | number:'1.0-0' }} {{ m.currency }}
                </div>
                <div class="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800">
                  <span>✔</span>
                  <span>{{ m.pipeline.won_count }} oportunidades ganadas</span>
                </div>
              </div>
            </div>
            <div class="text-[11px] text-slate-500 font-medium pt-3 border-t border-sky-100">
              Cierre efectivo acumulado
            </div>
          </div>
        </div>

        <!-- Row 2: Evolución Mensual + Contrataciones + Embudo + Valor Promedio -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <!-- Evolución Mensual (Gráfico de barras) - Col 5 -->
          <div class="lg:col-span-5 bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between mb-4">
                <div>
                  <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    Evolución Mensual (Últimos 6 Meses)
                  </h3>
                  <span class="text-[11px] text-slate-500">Comparativa Ventas vs Gastos</span>
                </div>
                <div class="flex items-center gap-3 text-[11px] font-bold">
                  <span class="flex items-center gap-1 text-sky-600">
                    <span class="w-2 h-2 rounded-full bg-sky-500"></span> Ventas
                  </span>
                  <span class="flex items-center gap-1 text-rose-500">
                    <span class="w-2 h-2 rounded-full bg-rose-400"></span> Gastos
                  </span>
                </div>
              </div>

              <!-- Bar Chart SVG -->
              <div class="h-48 flex items-end justify-between gap-3 pt-6 border-b border-slate-200">
                @for (ev of m.evolution; track ev.month) {
                  <div class="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                    <div class="w-full flex items-end justify-center gap-1 h-36">
                      <!-- Sales Bar -->
                      <div
                        class="w-3.5 sm:w-5 bg-sky-500 rounded-t-md transition-all group-hover:bg-sky-600 shadow-xs"
                        [style.height.%]="getBarPercentage(ev.sales, 45000)"
                        [title]="'Ventas: ' + m.currency + ' ' + (ev.sales | number:'1.2-2')"
                      ></div>
                      <!-- Expenses Bar -->
                      <div
                        class="w-3.5 sm:w-5 bg-rose-400 rounded-t-md transition-all group-hover:bg-rose-500 shadow-xs"
                        [style.height.%]="getBarPercentage(ev.expenses, 45000)"
                        [title]="'Gastos: ' + m.currency + ' ' + (ev.expenses | number:'1.2-2')"
                      ></div>
                    </div>
                    <span class="text-[11px] font-bold text-slate-600">{{ ev.month }}</span>
                  </div>
                }
              </div>
            </div>
            <div class="flex items-center justify-between pt-3 text-xs text-slate-500 font-medium">
              <span>Tendencia de crecimiento sostenido</span>
              <span class="text-sky-600 font-bold">Meta Q4: 120k</span>
            </div>
          </div>

          <!-- Contrataciones Recientes (Lista de contratos) - Col 4 -->
          <div class="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between mb-3">
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Contrataciones Recientes
                </h3>
                <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                  6 Totales
                </span>
              </div>
              <div class="space-y-3 mt-3">
                @for (t of m.recent_transactions; track t.id) {
                  <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-300 transition">
                    <div class="flex items-center gap-2.5 min-w-0">
                      <div class="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 font-bold text-xs flex items-center justify-center shrink-0">
                        {{ t.customer_name.charAt(0) }}
                      </div>
                      <div class="min-w-0">
                        <div class="text-xs font-bold text-slate-900 truncate">{{ t.customer_name }}</div>
                        <div class="text-[10px] text-slate-500 truncate">{{ t.title }}</div>
                      </div>
                    </div>
                    <div class="text-right shrink-0">
                      <div class="text-xs font-black text-slate-900">{{ m.currency }} {{ t.amount | number:'1.0-0' }}</div>
                      <span
                        class="text-[9px] font-bold px-1.5 py-0.2 rounded"
                        [ngClass]="{
                          'bg-emerald-100 text-emerald-800': t.status === 'won',
                          'bg-amber-100 text-amber-800': t.status === 'negotiation',
                          'bg-blue-100 text-blue-800': t.status === 'proposal'
                        }"
                      >
                        {{ t.status === 'won' ? 'Ganado' : (t.status === 'negotiation' ? 'Negociación' : 'Propuesta') }}
                      </span>
                    </div>
                  </div>
                }
              </div>
            </div>
            <div class="pt-3 border-t border-slate-100 text-right">
              <a routerLink="/crm/quotes" class="text-xs font-bold text-sky-600 hover:text-sky-700">
                Ver todas las cotizaciones →
              </a>
            </div>
          </div>

          <!-- Embudo & Ticket Promedio - Col 3 -->
          <div class="lg:col-span-3 flex flex-col gap-5">
            <!-- Embudo de Oportunidades -->
            <div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex-1 flex flex-col justify-between">
              <div>
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-3">
                  Embudo de Oportunidades
                </h3>
                <div class="space-y-3">
                  @for (f of m.funnel; track f.stage) {
                    <div>
                      <div class="flex justify-between text-xs font-bold mb-1">
                        <span class="text-slate-600">{{ f.stage }}</span>
                        <span class="text-sky-600">{{ f.percentage }}%</span>
                      </div>
                      <div class="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div
                          class="bg-sky-500 h-2.5 rounded-full transition-all duration-500"
                          [style.width.%]="f.percentage"
                        ></div>
                      </div>
                    </div>
                  }
                </div>
              </div>
              <div class="text-[11px] text-slate-400 font-medium pt-2 border-t border-slate-100 mt-2">
                Eficiencia de embudo BANT
              </div>
            </div>

            <!-- Valor Promedio de Oportunidad -->
            <div class="bg-gradient-to-br from-white to-amber-50/50 rounded-2xl p-5 border border-amber-200/80 shadow-xs flex flex-col justify-between">
              <div>
                <div class="flex items-center gap-2 mb-1">
                  <span class="w-2 h-2 rounded-full bg-amber-500"></span>
                  <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">Valor Promedio Oportunidad</h3>
                </div>
                <div class="text-2xl lg:text-3xl font-black text-amber-600 mt-2">
                  {{ m.pipeline.average_deal_size | number:'1.0-0' }} {{ m.currency }}
                </div>
                <p class="text-[11px] text-slate-600 font-medium mt-1">Ticket promedio en el pipeline</p>
              </div>
              <div class="pt-2 border-t border-amber-100 flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span>Tasa Cierre:</span>
                <span class="text-emerald-600">{{ m.pipeline.conversion_rate }}%</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Row 3: Rendimiento de Asesores + Tasa de Conversión Global -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <!-- Rendimiento de Asesores de Ventas - Col 8 -->
          <div class="lg:col-span-8 bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Rendimiento de Asesores de Ventas
                </h3>
                <span class="text-xs text-slate-500">Líderes de cierre comercial en el periodo</span>
              </div>
              <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200">
                Top Performance
              </span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              @for (adv of m.advisors; track adv.id) {
                <div class="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center shadow-xs">
                      {{ adv.name.charAt(0) }}
                    </div>
                    <div>
                      <div class="text-xs font-bold text-slate-900">{{ adv.name }}</div>
                      <div class="text-[10px] text-slate-500">{{ adv.won_deals }} oportunidades ganadas</div>
                    </div>
                  </div>
                  <div class="text-right">
                    <div class="text-xs font-black text-sky-600">
                      {{ m.currency }} {{ adv.total_amount | number:'1.0-0' }}
                    </div>
                    <span class="text-[10px] text-emerald-600 font-bold">100% Meta</span>
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Tasa de Conversión Global - Col 4 -->
          <div class="lg:col-span-4 bg-gradient-to-br from-white to-emerald-50/50 rounded-2xl p-5 sm:p-6 border border-emerald-200/80 shadow-xs flex flex-col justify-between">
            <div>
              <div class="flex items-center gap-2 mb-2">
                <span class="text-emerald-500">📈</span>
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Tasa de Conversión Global
                </h3>
              </div>
              <div class="mt-4 flex items-baseline gap-3">
                <span class="text-4xl lg:text-5xl font-black text-emerald-600 tracking-tight">
                  {{ m.pipeline.conversion_rate }}%
                </span>
                <span class="text-xs font-bold text-emerald-700 px-2 py-0.5 rounded-full bg-emerald-100">
                  Alta Eficiencia
                </span>
              </div>
              <p class="text-xs text-slate-600 mt-3 leading-relaxed">
                El <strong>{{ m.pipeline.conversion_rate }}%</strong> de los prospectos calificados se convierten satisfactoriamente en ventas cerradas.
              </p>
            </div>
            <div class="pt-4 border-t border-emerald-100 flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Leads Calificados:</span>
              <span class="text-sky-600">{{ m.pipeline.total_opportunities }} registrados</span>
            </div>
          </div>
        </div>
      }

      <!-- MODAL DRAWER: Superadmin Gestión de Precios & Módulos Adicionales -->
      @if (showSuperadminModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div class="bg-white border border-slate-200 rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <!-- Modal Header -->
            <div class="p-5 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-500 text-white">
                    Superadmin Control
                  </span>
                  <h2 class="text-base font-bold">Gestión de Paquetes & Módulos Adicionales</h2>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">
                  Modifica precios oficiales de suscripción y autoriza solicitudes de módulos con costo adicional.
                </p>
              </div>
              <button
                (click)="showSuperadminModal.set(false)"
                class="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition cursor-pointer"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>

            <!-- Modal Nav Tabs -->
            <div class="flex border-b border-slate-200 bg-slate-50 px-5 text-xs font-bold">
              <button
                (click)="adminTab.set('packages')"
                [class.border-b-2]="adminTab() === 'packages'"
                [class.border-indigo-600]="adminTab() === 'packages'"
                [class.text-indigo-600]="adminTab() === 'packages'"
                [class.text-slate-600]="adminTab() !== 'packages'"
                class="py-3 px-4 transition cursor-pointer"
              >
                📦 Precios de Paquetes Base
              </button>
              <button
                (click)="adminTab.set('modules')"
                [class.border-b-2]="adminTab() === 'modules'"
                [class.border-indigo-600]="adminTab() === 'modules'"
                [class.text-indigo-600]="adminTab() === 'modules'"
                [class.text-slate-600]="adminTab() !== 'modules'"
                class="py-3 px-4 transition cursor-pointer"
              >
                🧩 Catálogo de Módulos & Precios Adicionales
              </button>
              <button
                (click)="adminTab.set('requests')"
                [class.border-b-2]="adminTab() === 'requests'"
                [class.border-indigo-600]="adminTab() === 'requests'"
                [class.text-indigo-600]="adminTab() === 'requests'"
                [class.text-slate-600]="adminTab() !== 'requests'"
                class="py-3 px-4 transition cursor-pointer flex items-center gap-1.5"
              >
                <span>🔔 Autorizaciones Pendientes</span>
                @if (pendingRequests().length > 0) {
                  <span class="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500 text-white font-mono">
                    {{ pendingRequests().length }}
                  </span>
                }
              </button>
            </div>

            <!-- Modal Body Content -->
            <div class="p-6 overflow-y-auto flex-1 space-y-6">
              <!-- TAB 1: Precios de Paquetes -->
              @if (adminTab() === 'packages') {
                <div class="space-y-4">
                  <div class="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800">
                    ℹ️ Los precios modificados se aplicarán de inmediato a las nuevas suscripciones y renovaciones del SaaS.
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    @for (pkg of packages(); track pkg.id) {
                      <div class="p-4 rounded-2xl bg-white border border-slate-300 shadow-xs space-y-3">
                        <div class="flex items-center justify-between">
                          <h4 class="text-sm font-bold text-slate-900">{{ pkg.name }}</h4>
                          <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                            {{ pkg.id }}
                          </span>
                        </div>

                        <div>
                          <label class="block text-[11px] font-bold text-slate-700 mb-1">Precio Mensual ({{ pkg.currency }})</label>
                          <input
                            type="number"
                            [(ngModel)]="pkg.price_monthly"
                            step="0.01"
                            class="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>

                        <div>
                          <label class="block text-[11px] font-bold text-slate-700 mb-1">Precio Anual ({{ pkg.currency }})</label>
                          <input
                            type="number"
                            [(ngModel)]="pkg.price_annual"
                            step="0.01"
                            class="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>

                        <button
                          (click)="savePackagePrice(pkg)"
                          class="w-full py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition cursor-pointer shadow-xs"
                        >
                          Guardar Precio
                        </button>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- TAB 2: Catálogo de Módulos Adicionales -->
              @if (adminTab() === 'modules') {
                <div class="space-y-4">
                  <div class="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-800">
                    💡 Asigna el precio mensual y anual adicional a cada módulo. Si marcas "Requiere Autorización", el tenant deberá solicitarlo y tú deberás aprobarlo.
                  </div>

                  <div class="divide-y divide-slate-200 border border-slate-200 rounded-2xl overflow-hidden bg-white">
                    @for (mod of addonModules(); track mod.id) {
                      <div class="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition">
                        <div class="min-w-0 flex-1">
                          <div class="flex items-center gap-2">
                            <span class="text-xs font-bold text-slate-900">{{ mod.name }}</span>
                            <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold border border-indigo-200">
                              {{ mod.code }}
                            </span>
                            <span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                              {{ mod.category }}
                            </span>
                          </div>
                          <p class="text-xs text-slate-500 mt-1 truncate">{{ mod.description }}</p>
                        </div>

                        <!-- Pricing Inputs -->
                        <div class="flex items-center gap-3 shrink-0">
                          <div>
                            <span class="block text-[10px] font-bold text-slate-500 mb-0.5">Precio Mes (Q/$)</span>
                            <input
                              type="number"
                              [(ngModel)]="mod.addon_price_monthly"
                              step="0.01"
                              class="w-24 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 outline-none"
                            />
                          </div>

                          <div class="flex items-center gap-1.5 pt-4">
                            <input
                              type="checkbox"
                              [id]="'req-' + mod.id"
                              [(ngModel)]="mod.requires_approval"
                              class="rounded border-slate-300 text-indigo-600 cursor-pointer"
                            />
                            <label [for]="'req-' + mod.id" class="text-xs text-slate-700 font-semibold cursor-pointer whitespace-nowrap">
                              Requiere Autorización
                            </label>
                          </div>

                          <button
                            (click)="saveModulePrice(mod)"
                            class="mt-4 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer shadow-xs"
                          >
                            Actualizar
                          </button>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- TAB 3: Solicitudes Pendientes de Autorización -->
              @if (adminTab() === 'requests') {
                <div class="space-y-4">
                  @if (pendingRequests().length === 0) {
                    <div class="py-12 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
                      <span class="text-3xl block mb-2">🎉</span>
                      <p class="text-sm font-bold text-slate-700">No hay solicitudes pendientes de autorización</p>
                      <p class="text-xs text-slate-400 mt-1">Todos los módulos solicitados han sido procesados.</p>
                    </div>
                  } @else {
                    <div class="space-y-3">
                      @for (req of pendingRequests(); track req.id) {
                        <div class="p-4 rounded-2xl bg-white border border-amber-300 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div>
                            <div class="flex items-center gap-2">
                              <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                Pendiente Autorización
                              </span>
                              <span class="text-xs font-bold text-slate-900">{{ req.tenant?.commercial_name }}</span>
                            </div>
                            <div class="text-sm font-extrabold text-indigo-700 mt-1">
                              Módulo Solicitado: {{ req.module?.name }} ({{ req.module?.code }})
                            </div>
                            <p class="text-xs text-slate-600 mt-1">
                              Precio de catálogo: <strong>{{ req.module?.addon_price_monthly | currency:'GTQ' }} / mes</strong>
                            </p>
                            @if (req.notes) {
                              <p class="text-xs text-slate-500 italic mt-1">"{{ req.notes }}"</p>
                            }
                          </div>

                          <div class="flex items-center gap-2">
                            <button
                              (click)="authorizeRequest(req.id)"
                              class="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                            >
                              <span>✔</span>
                              <span>Autorizar & Activar</span>
                            </button>
                            <button
                              (click)="rejectRequest(req.id)"
                              class="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition cursor-pointer"
                            >
                              Rechazar
                            </button>
                          </div>
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Modal Footer -->
            <div class="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                (click)="showSuperadminModal.set(false)"
                class="px-5 py-2 rounded-xl text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 transition cursor-pointer"
              >
                Cerrar Panel
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly tenantService = inject(TenantService);
  readonly dashboardService = inject(ExecutiveDashboardService);

  metrics = signal<ExecutiveDashboardData | null>(null);
  branches = signal<any[]>([]);

  selectedBranch = '';
  selectedPeriod = 'month';
  customStartDate = '';
  customEndDate = '';

  // Superadmin modal states
  showSuperadminModal = signal<boolean>(false);
  adminTab = signal<'packages' | 'modules' | 'requests'>('packages');
  packages = signal<AdminPackage[]>([]);
  addonModules = signal<AddonModule[]>([]);
  pendingRequests = signal<ModuleActivationRequest[]>([]);
  pendingRequestsCount = signal<number>(0);

  ngOnInit(): void {
    this.loadBranches();
    this.loadMetrics();
    this.checkSuperadminData();
  }

  loadBranches(): void {
    this.dashboardService.getBranches().subscribe({
      next: (res) => this.branches.set(res.data ?? []),
      error: () => { },
    });
  }

  loadMetrics(): void {
    const filters: any = {
      branch_id: this.selectedBranch || undefined,
      period: this.selectedPeriod,
      start_date: this.customStartDate || undefined,
      end_date: this.customEndDate || undefined,
    };

    this.dashboardService.getExecutiveMetrics(filters).subscribe({
      next: (res) => {
        if (res.data) this.metrics.set(res.data);
      },
      error: () => { },
    });
  }

  setPeriod(period: string): void {
    this.selectedPeriod = period;
    this.customStartDate = '';
    this.customEndDate = '';
    this.loadMetrics();
  }

  applyCustomDates(): void {
    if (!this.customStartDate || !this.customEndDate) return;
    this.selectedPeriod = 'custom';
    this.loadMetrics();
  }

  getBarPercentage(value: number, max: number): number {
    if (!max || max <= 0) return 10;
    return Math.min(100, Math.max(8, Math.round((value / max) * 100)));
  }

  openSuperadminModal(): void {
    this.showSuperadminModal.set(true);
    this.loadAdminData();
  }

  checkSuperadminData(): void {
    this.dashboardService.getPendingRequests().subscribe({
      next: (res) => {
        this.pendingRequests.set(res.data ?? []);
        this.pendingRequestsCount.set(res.data?.length ?? 0);
      },
      error: () => { },
    });
  }

  loadAdminData(): void {
    this.dashboardService.getPackages().subscribe({
      next: (res) => this.packages.set(res.data ?? []),
    });

    this.dashboardService.getAddonModules().subscribe({
      next: (res) => this.addonModules.set(res.data ?? []),
    });

    this.checkSuperadminData();
  }

  savePackagePrice(pkg: AdminPackage): void {
    this.dashboardService
      .updatePackagePrice(pkg.id, {
        price_monthly: pkg.price_monthly,
        price_annual: pkg.price_annual,
        currency: pkg.currency,
      })
      .subscribe({
        next: (res) => alert(res.message || 'Precio de paquete actualizado'),
      });
  }

  saveModulePrice(mod: AddonModule): void {
    this.dashboardService
      .updateModulePrice(mod.id, {
        addon_price_monthly: mod.addon_price_monthly,
        addon_price_annual: mod.addon_price_annual,
        requires_approval: mod.requires_approval,
      })
      .subscribe({
        next: (res) => alert(res.message || 'Precio de módulo actualizado'),
      });
  }

  authorizeRequest(tenantModuleId: string): void {
    this.dashboardService.authorizeActivation(tenantModuleId).subscribe({
      next: (res) => {
        alert(res.message);
        this.checkSuperadminData();
        this.loadMetrics();
      },
    });
  }

  rejectRequest(tenantModuleId: string): void {
    const reason = prompt('Motivo del rechazo:');
    if (reason === null) return;

    this.dashboardService.rejectActivation(tenantModuleId, reason).subscribe({
      next: (res) => {
        alert(res.message);
        this.checkSuperadminData();
      },
    });
  }
}
