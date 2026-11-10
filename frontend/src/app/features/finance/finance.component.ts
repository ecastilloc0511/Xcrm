import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FinanceService } from '../../core/services/finance.service';
import {
  BankAccount,
  AccountReceivable,
  AccountPayable,
  CashFlowTransaction,
  FinanceSummary,
} from '../../core/models/finance.model';

@Component({
  selector: 'app-finance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto space-y-6 text-[#F8FAFC]">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1E293B]">
        <div>
          <div class="flex items-center gap-3">
            <span class="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
            </span>
            <div>
              <h1 class="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Finanzas & Tesorería
                <span class="text-xs font-mono font-medium px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">GTQ / USD</span>
              </h1>
              <p class="text-xs text-[#94A3B8]">Control de cuentas bancarias, cuentas por cobrar (CxC), cuentas por pagar (CxP) y flujo de caja.</p>
            </div>
          </div>
        </div>

        <!-- Quick actions -->
        <div class="flex items-center gap-2">
          <button
            (click)="openAccountModal()"
            class="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1E293B] hover:bg-[#334155] text-[#E2E8F0] border border-[#334155] transition flex items-center gap-1.5"
          >
            <svg class="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
            </svg>
            Nueva Cuenta
          </button>
          <button
            (click)="openCashFlowModal()"
            class="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#2B7BFF] hover:bg-blue-600 text-white transition flex items-center gap-1.5 shadow-sm"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
            </svg>
            Movimiento de Caja
          </button>
        </div>
      </div>

      <!-- Executive Metric KPI Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="p-4 rounded-xl bg-[#0F172A] border border-[#1E293B] flex items-center justify-between">
          <div>
            <div class="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Saldo Disponible (GTQ)</div>
            <div class="text-xl font-bold font-mono text-emerald-400 mt-1">
              Q{{ summary()?.total_balance_gtq | number:'1.2-2' }}
            </div>
            <div class="text-[10px] text-[#64748B] mt-0.5 font-mono">USD $ {{ summary()?.total_balance_usd | number:'1.2-2' }}</div>
          </div>
          <span class="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path>
            </svg>
          </span>
        </div>

        <div class="p-4 rounded-xl bg-[#0F172A] border border-[#1E293B] flex items-center justify-between">
          <div>
            <div class="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Por Cobrar (CxC)</div>
            <div class="text-xl font-bold font-mono text-blue-400 mt-1">
              Q{{ summary()?.pending_receivables_gtq | number:'1.2-2' }}
            </div>
            <div class="text-[10px] text-[#64748B] mt-0.5">Pendiente de cobro a clientes</div>
          </div>
          <span class="p-2.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
            </svg>
          </span>
        </div>

        <div class="p-4 rounded-xl bg-[#0F172A] border border-[#1E293B] flex items-center justify-between">
          <div>
            <div class="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Por Pagar (CxP)</div>
            <div class="text-xl font-bold font-mono text-rose-400 mt-1">
              Q{{ summary()?.pending_payables_gtq | number:'1.2-2' }}
            </div>
            <div class="text-[10px] text-[#64748B] mt-0.5">Obligaciones a proveedores</div>
          </div>
          <span class="p-2.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"></path>
            </svg>
          </span>
        </div>

        <div class="p-4 rounded-xl bg-[#0F172A] border border-[#1E293B] flex items-center justify-between">
          <div>
            <div class="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Flujo Neto del Mes</div>
            <div class="text-xl font-bold font-mono mt-1" [ngClass]="(summary()?.net_flow_gtq ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'">
              Q{{ summary()?.net_flow_gtq | number:'1.2-2' }}
            </div>
            <div class="text-[10px] text-[#64748B] mt-0.5">Ingresos: Q{{ summary()?.monthly_income_gtq | number:'1.2-2' }}</div>
          </div>
          <span class="p-2.5 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
            </svg>
          </span>
        </div>
      </div>

      <!-- Tabs Navigation -->
      <div class="flex items-center gap-2 border-b border-[#1E293B] pb-2 text-xs">
        <button
          (click)="activeTab.set('accounts')"
          [ngClass]="activeTab() === 'accounts' ? 'bg-[#2B7BFF] text-white font-medium' : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'"
          class="px-3 py-1.5 rounded-lg transition flex items-center gap-2"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
          </svg>
          Cuentas Bancarias & Cajas
          <span class="px-1.5 py-0.2 rounded text-[10px] bg-black/30 font-mono">{{ accounts().length }}</span>
        </button>

        <button
          (click)="activeTab.set('receivables')"
          [ngClass]="activeTab() === 'receivables' ? 'bg-[#2B7BFF] text-white font-medium' : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'"
          class="px-3 py-1.5 rounded-lg transition flex items-center gap-2"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
          </svg>
          Cuentas por Cobrar (CxC)
          <span class="px-1.5 py-0.2 rounded text-[10px] bg-black/30 font-mono">{{ receivables().length }}</span>
        </button>

        <button
          (click)="activeTab.set('payables')"
          [ngClass]="activeTab() === 'payables' ? 'bg-[#2B7BFF] text-white font-medium' : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'"
          class="px-3 py-1.5 rounded-lg transition flex items-center gap-2"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"></path>
          </svg>
          Cuentas por Pagar (CxP)
          <span class="px-1.5 py-0.2 rounded text-[10px] bg-black/30 font-mono">{{ payables().length }}</span>
        </button>

        <button
          (click)="activeTab.set('cashflow')"
          [ngClass]="activeTab() === 'cashflow' ? 'bg-[#2B7BFF] text-white font-medium' : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'"
          class="px-3 py-1.5 rounded-lg transition flex items-center gap-2"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
          </svg>
          Flujo de Caja & Movimientos
        </button>
      </div>

      <!-- TAB 1: Cuentas Bancarias & Cajas -->
      @if (activeTab() === 'accounts') {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (acc of accounts(); track acc.id) {
            <div class="p-5 rounded-xl bg-[#0F172A] border border-[#1E293B] flex flex-col justify-between hover:border-[#334155] transition">
              <div>
                <div class="flex items-center justify-between mb-3">
                  <div class="flex items-center gap-2">
                    <span class="p-2 rounded-lg bg-[#1E293B] text-emerald-400">
                      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path>
                      </svg>
                    </span>
                    <div>
                      <h3 class="text-sm font-semibold text-white">{{ acc.name }}</h3>
                      <p class="text-xs text-[#94A3B8]">{{ acc.bank_name }}</p>
                    </div>
                  </div>
                  <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-[#1E293B] text-[#94A3B8] border border-[#334155] uppercase">
                    {{ acc.account_type }}
                  </span>
                </div>

                <div class="space-y-1.5 py-3 border-y border-[#1E293B]/70 text-xs">
                  <div class="flex justify-between text-[#94A3B8]">
                    <span>Número de Cuenta:</span>
                    <span class="font-mono text-white">{{ acc.account_number }}</span>
                  </div>
                  <div class="flex justify-between text-[#94A3B8]">
                    <span>Moneda:</span>
                    <span class="font-mono text-emerald-300 font-semibold">{{ acc.currency }}</span>
                  </div>
                  <div class="flex justify-between text-[#94A3B8]">
                    <span>Saldo Inicial:</span>
                    <span class="font-mono">{{ acc.currency === 'USD' ? '$' : 'Q' }}{{ acc.initial_balance | number:'1.2-2' }}</span>
                  </div>
                </div>
              </div>

              <div class="pt-4 flex items-baseline justify-between">
                <span class="text-xs text-[#94A3B8]">Saldo Actual:</span>
                <span class="text-xl font-bold font-mono text-emerald-400">
                  {{ acc.currency === 'USD' ? '$' : 'Q' }}{{ acc.current_balance | number:'1.2-2' }}
                </span>
              </div>
            </div>
          } @empty {
            <div class="col-span-full p-8 text-center bg-[#0F172A] rounded-xl border border-dashed border-[#1E293B] text-[#94A3B8]">
              No hay cuentas bancarias ni cajas registradas aún. Registra una para gestionar tus saldos y pagos.
            </div>
          }
        </div>
      }

      <!-- TAB 2: Cuentas por Cobrar (CxC) -->
      @if (activeTab() === 'receivables') {
        <div class="rounded-xl bg-[#0F172A] border border-[#1E293B] overflow-hidden">
          <div class="p-4 border-b border-[#1E293B] flex items-center justify-between">
            <h2 class="text-sm font-semibold text-white">Facturas y Cuentas por Cobrar a Clientes</h2>
            <div class="flex items-center gap-2">
              <span class="text-xs text-[#94A3B8]">Filtrar:</span>
              <select
                [(ngModel)]="receivableFilter"
                (change)="loadReceivables()"
                class="bg-[#1E293B] text-xs text-white px-2.5 py-1 rounded-lg border border-[#334155] focus:outline-hidden"
              >
                <option value="">Todas</option>
                <option value="pending">Pendientes</option>
                <option value="partial">Abonadas (Parcial)</option>
                <option value="paid">Liquidadas</option>
              </select>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-[#131B2E] text-[#94A3B8] uppercase text-[10px] tracking-wider border-b border-[#1E293B]">
                <tr>
                  <th class="p-3">Documento</th>
                  <th class="p-3">Cliente</th>
                  <th class="p-3">Vencimiento</th>
                  <th class="p-3 text-right">Total</th>
                  <th class="p-3 text-right">Abonado</th>
                  <th class="p-3 text-right">Saldo Pendiente</th>
                  <th class="p-3 text-center">Estado</th>
                  <th class="p-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#1E293B]">
                @for (rec of receivables(); track rec.id) {
                  <tr class="hover:bg-[#131B2E]/60 transition">
                    <td class="p-3 font-mono font-medium text-white">{{ rec.document_number }}</td>
                    <td class="p-3">
                      <div class="font-medium text-white">{{ rec.customer_name }}</div>
                      <div class="text-[10px] text-[#64748B]">NIT: {{ rec.customer_nit }}</div>
                    </td>
                    <td class="p-3 font-mono text-[#94A3B8]">{{ rec.due_date }}</td>
                    <td class="p-3 text-right font-mono text-white">Q{{ rec.total_amount | number:'1.2-2' }}</td>
                    <td class="p-3 text-right font-mono text-emerald-400">Q{{ rec.paid_amount | number:'1.2-2' }}</td>
                    <td class="p-3 text-right font-mono font-bold text-amber-400">Q{{ rec.balance | number:'1.2-2' }}</td>
                    <td class="p-3 text-center">
                      <span
                        class="px-2 py-0.5 rounded text-[10px] font-mono uppercase"
                        [ngClass]="{
                          'bg-amber-500/10 text-amber-400 border border-amber-500/20': rec.status === 'pending',
                          'bg-blue-500/10 text-blue-400 border border-blue-500/20': rec.status === 'partial',
                          'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20': rec.status === 'paid'
                        }"
                      >
                        {{ rec.status }}
                      </span>
                    </td>
                    <td class="p-3 text-right">
                      @if (rec.status !== 'paid') {
                        <button
                          (click)="openPaymentModal(rec, 'receivable')"
                          class="px-2.5 py-1 rounded bg-[#2B7BFF] hover:bg-blue-600 text-white text-xs font-medium transition"
                        >
                          Abonar
                        </button>
                      } @else {
                        <span class="text-[11px] text-emerald-400 font-medium">Liquidado</span>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="8" class="p-8 text-center text-[#94A3B8]">No hay cuentas por cobrar registradas.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 3: Cuentas por Pagar (CxP) -->
      @if (activeTab() === 'payables') {
        <div class="rounded-xl bg-[#0F172A] border border-[#1E293B] overflow-hidden">
          <div class="p-4 border-b border-[#1E293B] flex items-center justify-between">
            <h2 class="text-sm font-semibold text-white">Obligaciones y Facturas por Pagar a Proveedores</h2>
            <div class="flex items-center gap-2">
              <span class="text-xs text-[#94A3B8]">Filtrar:</span>
              <select
                [(ngModel)]="payableFilter"
                (change)="loadPayables()"
                class="bg-[#1E293B] text-xs text-white px-2.5 py-1 rounded-lg border border-[#334155] focus:outline-hidden"
              >
                <option value="">Todas</option>
                <option value="pending">Pendientes</option>
                <option value="partial">Abonadas (Parcial)</option>
                <option value="paid">Liquidadas</option>
              </select>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-[#131B2E] text-[#94A3B8] uppercase text-[10px] tracking-wider border-b border-[#1E293B]">
                <tr>
                  <th class="p-3">Documento</th>
                  <th class="p-3">Proveedor</th>
                  <th class="p-3">Vencimiento</th>
                  <th class="p-3 text-right">Total</th>
                  <th class="p-3 text-right">Pagado</th>
                  <th class="p-3 text-right">Saldo Pendiente</th>
                  <th class="p-3 text-center">Estado</th>
                  <th class="p-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#1E293B]">
                @for (pay of payables(); track pay.id) {
                  <tr class="hover:bg-[#131B2E]/60 transition">
                    <td class="p-3 font-mono font-medium text-white">{{ pay.document_number }}</td>
                    <td class="p-3">
                      <div class="font-medium text-white">{{ pay.supplier_name }}</div>
                      <div class="text-[10px] text-[#64748B]">NIT: {{ pay.supplier_nit }}</div>
                    </td>
                    <td class="p-3 font-mono text-[#94A3B8]">{{ pay.due_date }}</td>
                    <td class="p-3 text-right font-mono text-white">Q{{ pay.total_amount | number:'1.2-2' }}</td>
                    <td class="p-3 text-right font-mono text-emerald-400">Q{{ pay.paid_amount | number:'1.2-2' }}</td>
                    <td class="p-3 text-right font-mono font-bold text-rose-400">Q{{ pay.balance | number:'1.2-2' }}</td>
                    <td class="p-3 text-center">
                      <span
                        class="px-2 py-0.5 rounded text-[10px] font-mono uppercase"
                        [ngClass]="{
                          'bg-amber-500/10 text-amber-400 border border-amber-500/20': pay.status === 'pending',
                          'bg-blue-500/10 text-blue-400 border border-blue-500/20': pay.status === 'partial',
                          'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20': pay.status === 'paid'
                        }"
                      >
                        {{ pay.status }}
                      </span>
                    </td>
                    <td class="p-3 text-right">
                      @if (pay.status !== 'paid') {
                        <button
                          (click)="openPaymentModal(pay, 'payable')"
                          class="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium transition"
                        >
                          Pagar
                        </button>
                      } @else {
                        <span class="text-[11px] text-emerald-400 font-medium">Liquidado</span>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="8" class="p-8 text-center text-[#94A3B8]">No hay cuentas por pagar registradas.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 4: Flujo de Caja & Movimientos -->
      @if (activeTab() === 'cashflow') {
        <div class="rounded-xl bg-[#0F172A] border border-[#1E293B] overflow-hidden">
          <div class="p-4 border-b border-[#1E293B] flex items-center justify-between">
            <h2 class="text-sm font-semibold text-white">Historial de Movimientos de Tesorería</h2>
            <button
              (click)="loadCashFlow()"
              class="text-xs text-[#94A3B8] hover:text-white flex items-center gap-1 transition"
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
              </svg>
              Actualizar
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-[#131B2E] text-[#94A3B8] uppercase text-[10px] tracking-wider border-b border-[#1E293B]">
                <tr>
                  <th class="p-3">Fecha</th>
                  <th class="p-3">Tipo</th>
                  <th class="p-3">Cuenta Bancaria</th>
                  <th class="p-3">Método / Ref.</th>
                  <th class="p-3">Categoría & Descripción</th>
                  <th class="p-3 text-right">Monto</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#1E293B]">
                @for (tx of cashFlow(); track tx.id) {
                  <tr class="hover:bg-[#131B2E]/60 transition">
                    <td class="p-3 font-mono text-[#94A3B8]">{{ tx.transaction_date | date:'dd/MM/yyyy HH:mm' }}</td>
                    <td class="p-3">
                      <span
                        class="px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold"
                        [ngClass]="tx.type === 'income' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'"
                      >
                        {{ tx.type === 'income' ? '+ Ingreso' : '- Egreso' }}
                      </span>
                    </td>
                    <td class="p-3">
                      <div class="font-medium text-white">{{ tx.bank_account_name }}</div>
                      <div class="text-[10px] text-[#64748B]">{{ tx.bank_name }}</div>
                    </td>
                    <td class="p-3 font-mono text-[#94A3B8]">
                      <div>{{ tx.payment_method | uppercase }}</div>
                      @if (tx.reference_number) {
                        <div class="text-[10px] text-[#64748B]">#{{ tx.reference_number }}</div>
                      }
                    </td>
                    <td class="p-3">
                      <div class="font-medium text-white">{{ tx.description || 'Sin descripción' }}</div>
                      <div class="text-[10px] text-[#64748B]">{{ tx.category }} • {{ tx.creator_name }}</div>
                    </td>
                    <td class="p-3 text-right font-mono font-bold" [ngClass]="tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'">
                      {{ tx.type === 'income' ? '+' : '-' }}Q{{ tx.amount | number:'1.2-2' }}
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="p-8 text-center text-[#94A3B8]">No hay movimientos registrados en este período.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- MODAL: Nueva Cuenta Bancaria -->
      @if (showAccountModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div class="bg-[#0F172A] border border-[#1E293B] rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div class="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h3 class="text-sm font-bold text-white">Registrar Nueva Cuenta Bancaria</h3>
              <button (click)="showAccountModal.set(false)" class="text-[#64748B] hover:text-white">✕</button>
            </div>

            <div class="space-y-3 text-xs">
              <div>
                <label class="block text-[#94A3B8] mb-1">Nombre Descriptivo</label>
                <input
                  type="text"
                  [(ngModel)]="newAccount.name"
                  placeholder="ej. Monetaria Principal BI GTQ"
                  class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                />
              </div>

              <div>
                <label class="block text-[#94A3B8] mb-1">Banco / Entidad</label>
                <input
                  type="text"
                  [(ngModel)]="newAccount.bank_name"
                  placeholder="ej. Banco Industrial, BAC Credomatic, Banrural"
                  class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#94A3B8] mb-1">Número de Cuenta</label>
                  <input
                    type="text"
                    [(ngModel)]="newAccount.account_number"
                    placeholder="004-123456-7"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Tipo de Cuenta</label>
                  <select
                    [(ngModel)]="newAccount.account_type"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  >
                    <option value="monetary">Monetaria</option>
                    <option value="savings">Ahorros</option>
                    <option value="petty_cash">Caja Chica</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#94A3B8] mb-1">Moneda</label>
                  <select
                    [(ngModel)]="newAccount.currency"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  >
                    <option value="GTQ">Quetzales (GTQ)</option>
                    <option value="USD">Dólares (USD)</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Saldo Inicial</label>
                  <input
                    type="number"
                    step="0.01"
                    [(ngModel)]="newAccount.initial_balance"
                    placeholder="0.00"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-3 border-t border-[#1E293B]">
              <button
                (click)="showAccountModal.set(false)"
                class="px-3 py-1.5 rounded-lg text-xs text-[#94A3B8] hover:bg-[#1E293B] transition"
              >
                Cancelar
              </button>
              <button
                (click)="saveAccount()"
                class="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#2B7BFF] hover:bg-blue-600 text-white transition"
              >
                Crear Cuenta
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL: Registrar Abono o Pago (CxC / CxP) -->
      @if (showPaymentModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div class="bg-[#0F172A] border border-[#1E293B] rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div class="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h3 class="text-sm font-bold text-white">
                {{ paymentType === 'receivable' ? 'Registrar Abono de Cliente (CxC)' : 'Registrar Pago a Proveedor (CxP)' }}
              </h3>
              <button (click)="showPaymentModal.set(false)" class="text-[#64748B] hover:text-white">✕</button>
            </div>

            <div class="p-3 rounded-lg bg-[#131B2E] border border-[#1E293B] space-y-1 text-xs">
              <div class="flex justify-between text-[#94A3B8]">
                <span>Documento:</span>
                <span class="font-mono text-white font-semibold">{{ activePaymentTarget?.document_number }}</span>
              </div>
              <div class="flex justify-between text-[#94A3B8]">
                <span>Saldo Pendiente:</span>
                <span class="font-mono text-amber-400 font-bold">Q{{ activePaymentTarget?.balance | number:'1.2-2' }}</span>
              </div>
            </div>

            <div class="space-y-3 text-xs">
              <div>
                <label class="block text-[#94A3B8] mb-1">Cuenta Bancaria de Origen / Destino</label>
                <select
                  [(ngModel)]="paymentForm.bank_account_id"
                  class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                >
                  @for (acc of accounts(); track acc.id) {
                    <option [value]="acc.id">{{ acc.name }} (Saldo: Q{{ acc.current_balance | number:'1.2-2' }})</option>
                  }
                </select>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#94A3B8] mb-1">Monto a Pagar (Q)</label>
                  <input
                    type="number"
                    step="0.01"
                    [(ngModel)]="paymentForm.amount"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Método de Pago</label>
                  <select
                    [(ngModel)]="paymentForm.payment_method"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  >
                    <option value="transfer">Transferencia</option>
                    <option value="cash">Efectivo</option>
                    <option value="check">Cheque</option>
                    <option value="card">Tarjeta</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-[#94A3B8] mb-1">No. de Boleta / Referencia</label>
                <input
                  type="text"
                  [(ngModel)]="paymentForm.reference_number"
                  placeholder="ej. TR-9823145"
                  class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                />
              </div>

              <div>
                <label class="block text-[#94A3B8] mb-1">Observaciones</label>
                <input
                  type="text"
                  [(ngModel)]="paymentForm.description"
                  placeholder="Comentario sobre el abono"
                  class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                />
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-3 border-t border-[#1E293B]">
              <button
                (click)="showPaymentModal.set(false)"
                class="px-3 py-1.5 rounded-lg text-xs text-[#94A3B8] hover:bg-[#1E293B] transition"
              >
                Cancelar
              </button>
              <button
                (click)="submitPayment()"
                class="px-4 py-1.5 rounded-lg text-xs font-medium text-white transition"
                [ngClass]="paymentType === 'receivable' ? 'bg-[#2B7BFF] hover:bg-blue-600' : 'bg-rose-600 hover:bg-rose-700'"
              >
                Procesar Pago
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL: Movimiento Directo de Caja -->
      @if (showCashFlowModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div class="bg-[#0F172A] border border-[#1E293B] rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div class="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h3 class="text-sm font-bold text-white">Registrar Movimiento de Tesorería</h3>
              <button (click)="showCashFlowModal.set(false)" class="text-[#64748B] hover:text-white">✕</button>
            </div>

            <div class="space-y-3 text-xs">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#94A3B8] mb-1">Tipo de Movimiento</label>
                  <select
                    [(ngModel)]="cashFlowForm.type"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  >
                    <option value="expense">Egreso / Gasto (-)</option>
                    <option value="income">Ingreso (+)</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Monto (Q)</label>
                  <input
                    type="number"
                    step="0.01"
                    [(ngModel)]="cashFlowForm.amount"
                    placeholder="0.00"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label class="block text-[#94A3B8] mb-1">Cuenta Bancaria / Caja</label>
                <select
                  [(ngModel)]="cashFlowForm.bank_account_id"
                  class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                >
                  @for (acc of accounts(); track acc.id) {
                    <option [value]="acc.id">{{ acc.name }} (Saldo: Q{{ acc.current_balance | number:'1.2-2' }})</option>
                  }
                </select>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#94A3B8] mb-1">Categoría</label>
                  <input
                    type="text"
                    [(ngModel)]="cashFlowForm.category"
                    placeholder="ej. Servicios, Nómina, Renta"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Método</label>
                  <select
                    [(ngModel)]="cashFlowForm.payment_method"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  >
                    <option value="transfer">Transferencia</option>
                    <option value="cash">Efectivo</option>
                    <option value="check">Cheque</option>
                    <option value="card">Tarjeta</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-[#94A3B8] mb-1">Descripción</label>
                <input
                  type="text"
                  [(ngModel)]="cashFlowForm.description"
                  placeholder="Detalle o motivo del movimiento"
                  class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                />
              </div>

              <div>
                <label class="block text-[#94A3B8] mb-1">Referencia / No. Comprobante</label>
                <input
                  type="text"
                  [(ngModel)]="cashFlowForm.reference_number"
                  placeholder="ej. Factura #4421, Recibo #90"
                  class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                />
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-3 border-t border-[#1E293B]">
              <button
                (click)="showCashFlowModal.set(false)"
                class="px-3 py-1.5 rounded-lg text-xs text-[#94A3B8] hover:bg-[#1E293B] transition"
              >
                Cancelar
              </button>
              <button
                (click)="saveDirectCashFlow()"
                class="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#2B7BFF] hover:bg-blue-600 text-white transition"
              >
                Guardar Movimiento
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class FinanceComponent implements OnInit {
  private readonly financeService = inject(FinanceService);

  activeTab = signal<'accounts' | 'receivables' | 'payables' | 'cashflow'>('accounts');

  accounts = signal<BankAccount[]>([]);
  receivables = signal<AccountReceivable[]>([]);
  payables = signal<AccountPayable[]>([]);
  cashFlow = signal<CashFlowTransaction[]>([]);
  summary = signal<FinanceSummary | null>(null);

  receivableFilter = '';
  payableFilter = '';

  showAccountModal = signal(false);
  showPaymentModal = signal(false);
  showCashFlowModal = signal(false);

  newAccount = {
    name: '',
    bank_name: '',
    account_number: '',
    account_type: 'monetary',
    currency: 'GTQ',
    initial_balance: 0,
  };

  activePaymentTarget: any = null;
  paymentType: 'receivable' | 'payable' = 'receivable';
  paymentForm = {
    bank_account_id: 0,
    amount: 0,
    payment_method: 'transfer',
    reference_number: '',
    description: '',
  };

  cashFlowForm = {
    bank_account_id: 0,
    type: 'expense' as 'income' | 'expense',
    amount: 0,
    payment_method: 'transfer',
    reference_number: '',
    category: 'services',
    description: '',
  };

  ngOnInit(): void {
    this.refreshAll();
  }

  refreshAll(): void {
    this.loadSummary();
    this.loadAccounts();
    this.loadReceivables();
    this.loadPayables();
    this.loadCashFlow();
  }

  loadSummary(): void {
    this.financeService.getSummary().subscribe({
      next: (res) => this.summary.set(res.data),
    });
  }

  loadAccounts(): void {
    this.financeService.getAccounts().subscribe({
      next: (res) => {
        this.accounts.set(res.data ?? []);
        if (res.data && res.data.length > 0 && !this.paymentForm.bank_account_id) {
          this.paymentForm.bank_account_id = res.data[0].id;
          this.cashFlowForm.bank_account_id = res.data[0].id;
        }
      },
    });
  }

  loadReceivables(): void {
    this.financeService.getReceivables(this.receivableFilter || undefined).subscribe({
      next: (res) => this.receivables.set(res.data ?? []),
    });
  }

  loadPayables(): void {
    this.financeService.getPayables(this.payableFilter || undefined).subscribe({
      next: (res) => this.payables.set(res.data ?? []),
    });
  }

  loadCashFlow(): void {
    this.financeService.getCashFlow().subscribe({
      next: (res) => this.cashFlow.set(res.data ?? []),
    });
  }

  openAccountModal(): void {
    this.newAccount = {
      name: '',
      bank_name: '',
      account_number: '',
      account_type: 'monetary',
      currency: 'GTQ',
      initial_balance: 0,
    };
    this.showAccountModal.set(true);
  }

  saveAccount(): void {
    if (!this.newAccount.name || !this.newAccount.bank_name || !this.newAccount.account_number) return;
    this.financeService.createAccount(this.newAccount).subscribe({
      next: () => {
        this.showAccountModal.set(false);
        this.refreshAll();
      },
    });
  }

  openPaymentModal(target: any, type: 'receivable' | 'payable'): void {
    this.activePaymentTarget = target;
    this.paymentType = type;
    this.paymentForm = {
      bank_account_id: this.accounts()[0]?.id ?? 0,
      amount: target.balance,
      payment_method: 'transfer',
      reference_number: '',
      description: '',
    };
    this.showPaymentModal.set(true);
  }

  submitPayment(): void {
    if (!this.activePaymentTarget || this.paymentForm.amount <= 0) return;

    if (this.paymentType === 'receivable') {
      this.financeService.recordReceivablePayment(this.activePaymentTarget.id, this.paymentForm).subscribe({
        next: () => {
          this.showPaymentModal.set(false);
          this.refreshAll();
        },
      });
    } else {
      this.financeService.recordPayablePayment(this.activePaymentTarget.id, this.paymentForm).subscribe({
        next: () => {
          this.showPaymentModal.set(false);
          this.refreshAll();
        },
      });
    }
  }

  openCashFlowModal(): void {
    this.cashFlowForm = {
      bank_account_id: this.accounts()[0]?.id ?? 0,
      type: 'expense',
      amount: 0,
      payment_method: 'transfer',
      reference_number: '',
      category: 'services',
      description: '',
    };
    this.showCashFlowModal.set(true);
  }

  saveDirectCashFlow(): void {
    if (this.cashFlowForm.amount <= 0 || !this.cashFlowForm.bank_account_id) return;
    this.financeService.recordDirectCashFlow(this.cashFlowForm).subscribe({
      next: () => {
        this.showCashFlowModal.set(false);
        this.refreshAll();
      },
    });
  }
}
