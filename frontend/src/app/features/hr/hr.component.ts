import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { HRService } from '../../core/services/hr.service';
import { FinanceService } from '../../core/services/finance.service';
import {
  Employee,
  Payroll,
  Attendance,
  HRSummary,
} from '../../core/models/hr.model';
import { BankAccount } from '../../core/models/finance.model';

@Component({
  selector: 'app-hr',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto space-y-6 text-[#F8FAFC]">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1E293B]">
        <div>
          <div class="flex items-center gap-3">
            <span class="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
              </svg>
            </span>
            <div>
              <h1 class="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Recursos Humanos & Planillas
                <span class="text-xs font-mono font-medium px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">IGSS / Dto. 37-2001</span>
              </h1>
              <p class="text-xs text-[#94A3B8]">Gestión de colaboradores, cálculo de nómina con cuota IGSS laboral y dispersión bancaria.</p>
            </div>
          </div>
        </div>

        <!-- Quick actions -->
        <div class="flex items-center gap-2">
          <button
            (click)="openEmployeeModal()"
            class="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1E293B] hover:bg-[#334155] text-[#E2E8F0] border border-[#334155] transition flex items-center gap-1.5"
          >
            <svg class="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"></path>
            </svg>
            Nuevo Empleado
          </button>
          <button
            (click)="openPayrollModal()"
            class="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#2B7BFF] hover:bg-blue-600 text-white transition flex items-center gap-1.5 shadow-sm"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
            Generar Nómina
          </button>
        </div>
      </div>

      <!-- Executive Metric KPI Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="p-4 rounded-xl bg-[#0F172A] border border-[#1E293B] flex items-center justify-between">
          <div>
            <div class="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Colaboradores Activos</div>
            <div class="text-xl font-bold font-mono text-white mt-1">
              {{ summary()?.active_employees ?? 0 }}
            </div>
            <div class="text-[10px] text-[#64748B] mt-0.5">En plantilla de la empresa</div>
          </div>
          <span class="p-2.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path>
            </svg>
          </span>
        </div>

        <div class="p-4 rounded-xl bg-[#0F172A] border border-[#1E293B] flex items-center justify-between">
          <div>
            <div class="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Masa Salarial Base</div>
            <div class="text-xl font-bold font-mono text-emerald-400 mt-1">
              Q{{ summary()?.total_base_salaries | number:'1.2-2' }}
            </div>
            <div class="text-[10px] text-[#64748B] mt-0.5">+ Bonificación Q250 por ley</div>
          </div>
          <span class="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
          </span>
        </div>

        <div class="p-4 rounded-xl bg-[#0F172A] border border-[#1E293B] flex items-center justify-between">
          <div>
            <div class="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Cuota IGSS Laboral</div>
            <div class="text-xl font-bold font-mono text-amber-400 mt-1">
              Q{{ summary()?.projected_monthly_igss | number:'1.2-2' }}
            </div>
            <div class="text-[10px] text-[#64748B] mt-0.5">Retención mensual (4.83%)</div>
          </div>
          <span class="p-2.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
            </svg>
          </span>
        </div>

        <div class="p-4 rounded-xl bg-[#0F172A] border border-[#1E293B] flex items-center justify-between">
          <div>
            <div class="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Última Planilla</div>
            <div class="text-xl font-bold font-mono text-blue-400 mt-1">
              Q{{ summary()?.last_payroll_net | number:'1.2-2' }}
            </div>
            <div class="text-[10px] text-[#64748B] mt-0.5">{{ summary()?.last_payroll_code }}</div>
          </div>
          <span class="p-2.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
            </svg>
          </span>
        </div>
      </div>

      <!-- Tabs Navigation -->
      <div class="flex items-center gap-2 border-b border-[#1E293B] pb-2 text-xs">
        <button
          (click)="activeTab.set('employees')"
          [ngClass]="activeTab() === 'employees' ? 'bg-[#2B7BFF] text-white font-medium' : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'"
          class="px-3 py-1.5 rounded-lg transition flex items-center gap-2"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path>
          </svg>
          Colaboradores
          <span class="px-1.5 py-0.2 rounded text-[10px] bg-black/30 font-mono">{{ employees().length }}</span>
        </button>

        <button
          (click)="activeTab.set('payrolls')"
          [ngClass]="activeTab() === 'payrolls' ? 'bg-[#2B7BFF] text-white font-medium' : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'"
          class="px-3 py-1.5 rounded-lg transition flex items-center gap-2"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
          </svg>
          Planillas & Nóminas
          <span class="px-1.5 py-0.2 rounded text-[10px] bg-black/30 font-mono">{{ payrolls().length }}</span>
        </button>
      </div>

      <!-- TAB 1: Colaboradores -->
      @if (activeTab() === 'employees') {
        <div class="rounded-xl bg-[#0F172A] border border-[#1E293B] overflow-hidden">
          <div class="p-4 border-b border-[#1E293B] flex items-center justify-between">
            <h2 class="text-sm font-semibold text-white">Directorio de Colaboradores</h2>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-[#131B2E] text-[#94A3B8] uppercase text-[10px] tracking-wider border-b border-[#1E293B]">
                <tr>
                  <th class="p-3">Código</th>
                  <th class="p-3">Nombre Completo</th>
                  <th class="p-3">DPI / CUI</th>
                  <th class="p-3">Puesto / Depto</th>
                  <th class="p-3">Sede</th>
                  <th class="p-3 text-right">Salario Base</th>
                  <th class="p-3 text-right">Bonif. Ley</th>
                  <th class="p-3 text-center">Estado</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#1E293B]">
                @for (emp of employees(); track emp.id) {
                  <tr class="hover:bg-[#131B2E]/60 transition">
                    <td class="p-3 font-mono font-medium text-white">{{ emp.employee_code }}</td>
                    <td class="p-3">
                      <div class="font-medium text-white">{{ emp.full_name }}</div>
                      <div class="text-[10px] text-[#64748B]">{{ emp.email || emp.phone || 'Sin contacto' }}</div>
                    </td>
                    <td class="p-3 font-mono text-[#94A3B8]">{{ emp.dpi }}</td>
                    <td class="p-3">
                      <div class="text-white">{{ emp.position }}</div>
                      <div class="text-[10px] text-[#64748B]">{{ emp.department }}</div>
                    </td>
                    <td class="p-3 text-[#94A3B8]">{{ emp.branch_name }}</td>
                    <td class="p-3 text-right font-mono font-medium text-white">Q{{ emp.base_salary | number:'1.2-2' }}</td>
                    <td class="p-3 text-right font-mono text-emerald-400">Q{{ emp.bonus_incentive | number:'1.2-2' }}</td>
                    <td class="p-3 text-center">
                      <span
                        class="px-2 py-0.5 rounded text-[10px] font-mono uppercase"
                        [ngClass]="emp.status === 'active' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'"
                      >
                        {{ emp.status }}
                      </span>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="8" class="p-8 text-center text-[#94A3B8]">No hay colaboradores registrados.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 2: Planillas & Nóminas -->
      @if (activeTab() === 'payrolls') {
        <div class="space-y-4">
          @for (pay of payrolls(); track pay.id) {
            <div class="rounded-xl bg-[#0F172A] border border-[#1E293B] overflow-hidden">
              <div class="p-4 bg-[#131B2E] border-b border-[#1E293B] flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                  <span class="p-2 rounded-lg bg-[#1E293B] text-indigo-400">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                    </svg>
                  </span>
                  <div>
                    <div class="flex items-center gap-2">
                      <h3 class="text-sm font-bold font-mono text-white">{{ pay.payroll_code }}</h3>
                      <span
                        class="px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold"
                        [ngClass]="{
                          'bg-amber-500/10 text-amber-400 border border-amber-500/20': pay.status === 'draft',
                          'bg-blue-500/10 text-blue-400 border border-blue-500/20': pay.status === 'approved',
                          'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20': pay.status === 'paid'
                        }"
                      >
                        {{ pay.status }}
                      </span>
                    </div>
                    <p class="text-xs text-[#94A3B8]">
                      Período: {{ pay.period_start }} al {{ pay.period_end }} • {{ pay.period_type | uppercase }}
                    </p>
                  </div>
                </div>

                <div class="flex items-center gap-4">
                  <div class="text-right">
                    <div class="text-[10px] uppercase text-[#64748B]">Total Líquido</div>
                    <div class="text-base font-bold font-mono text-emerald-400">Q{{ pay.total_net | number:'1.2-2' }}</div>
                  </div>

                  <div class="flex items-center gap-2">
                    @if (pay.status === 'draft') {
                      <button
                        (click)="approvePayroll(pay.id)"
                        class="px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white transition"
                      >
                        Aprobar Nómina
                      </button>
                    }
                    @if (pay.status === 'approved') {
                      <button
                        (click)="openDisburseModal(pay)"
                        class="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white transition"
                      >
                        Pagar / Dispersar
                      </button>
                    }
                    @if (pay.status === 'paid') {
                      <span class="text-xs text-emerald-400 font-mono flex items-center gap-1">
                        ✓ Dispersada
                      </span>
                    }
                  </div>
                </div>
              </div>

              <!-- Detalle de colaboradores en la nómina -->
              <div class="p-4 overflow-x-auto">
                <table class="w-full text-left text-xs">
                  <thead class="text-[#94A3B8] uppercase text-[10px] tracking-wider border-b border-[#1E293B]">
                    <tr>
                      <th class="pb-2">Colaborador</th>
                      <th class="pb-2 text-right">Sueldo Base</th>
                      <th class="pb-2 text-right">Bonif. Ley</th>
                      <th class="pb-2 text-right">Comisiones</th>
                      <th class="pb-2 text-right">Total Devengado</th>
                      <th class="pb-2 text-right text-rose-400">IGSS (4.83%)</th>
                      <th class="pb-2 text-right">Otras Deduc.</th>
                      <th class="pb-2 text-right text-emerald-400">Líquido a Pagar</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#1E293B]/50 font-mono">
                    @for (item of pay.items; track item.id) {
                      <tr>
                        <td class="py-2 font-sans font-medium text-white">{{ item.employee_name }}</td>
                        <td class="py-2 text-right text-white">Q{{ item.base_salary | number:'1.2-2' }}</td>
                        <td class="py-2 text-right text-emerald-300">Q{{ item.bonus_incentive | number:'1.2-2' }}</td>
                        <td class="py-2 text-right text-[#94A3B8]">Q{{ item.commissions | number:'1.2-2' }}</td>
                        <td class="py-2 text-right font-semibold text-white">Q{{ item.gross_total | number:'1.2-2' }}</td>
                        <td class="py-2 text-right text-rose-400">-Q{{ item.igss_deduction | number:'1.2-2' }}</td>
                        <td class="py-2 text-right text-rose-300">-Q{{ (item.isr_deduction + item.other_deductions) | number:'1.2-2' }}</td>
                        <td class="py-2 text-right font-bold text-emerald-400">Q{{ item.net_pay | number:'1.2-2' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          } @empty {
            <div class="p-8 text-center bg-[#0F172A] rounded-xl border border-dashed border-[#1E293B] text-[#94A3B8]">
              No hay planillas generadas todavía. Haz clic en "Generar Nómina" para calcular la primera planilla.
            </div>
          }
        </div>
      }

      <!-- MODAL: Nuevo Empleado -->
      @if (showEmployeeModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div class="bg-[#0F172A] border border-[#1E293B] rounded-xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div class="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h3 class="text-sm font-bold text-white">Registrar Nuevo Colaborador</h3>
              <button (click)="showEmployeeModal.set(false)" class="text-[#64748B] hover:text-white">✕</button>
            </div>

            <div class="space-y-3 text-xs max-h-[70vh] overflow-y-auto pr-1">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#94A3B8] mb-1">Nombres</label>
                  <input
                    type="text"
                    [(ngModel)]="newEmployee.first_name"
                    placeholder="ej. Juan Carlos"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Apellidos</label>
                  <input
                    type="text"
                    [(ngModel)]="newEmployee.last_name"
                    placeholder="ej. Pérez Gómez"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#94A3B8] mb-1">DPI / CUI (Guatemala)</label>
                  <input
                    type="text"
                    [(ngModel)]="newEmployee.dpi"
                    placeholder="2456 78901 0101"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">NIT</label>
                  <input
                    type="text"
                    [(ngModel)]="newEmployee.nit"
                    placeholder="8765432-1"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#94A3B8] mb-1">Puesto de Trabajo</label>
                  <input
                    type="text"
                    [(ngModel)]="newEmployee.position"
                    placeholder="ej. Ejecutivo de Ventas"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Departamento</label>
                  <input
                    type="text"
                    [(ngModel)]="newEmployee.department"
                    placeholder="ej. Comercial, Finanzas"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#94A3B8] mb-1">Sucursal</label>
                  <select
                    [(ngModel)]="newEmployee.branch_id"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  >
                    @for (b of branches(); track b.id) {
                      <option [value]="b.id">{{ b.name }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Fecha de Ingreso</label>
                  <input
                    type="date"
                    [(ngModel)]="newEmployee.hire_date"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#94A3B8] mb-1">Salario Base Mensual (Q)</label>
                  <input
                    type="number"
                    step="0.01"
                    [(ngModel)]="newEmployee.base_salary"
                    placeholder="4500.00"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Bonificación Dto. 37-2001 (Q)</label>
                  <input
                    type="number"
                    step="0.01"
                    [(ngModel)]="newEmployee.bonus_incentive"
                    placeholder="250.00"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#94A3B8] mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    [(ngModel)]="newEmployee.email"
                    placeholder="correo@empresa.com"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Teléfono</label>
                  <input
                    type="text"
                    [(ngModel)]="newEmployee.phone"
                    placeholder="+502 2345 6789"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-3 border-t border-[#1E293B]">
              <button
                (click)="showEmployeeModal.set(false)"
                class="px-3 py-1.5 rounded-lg text-xs text-[#94A3B8] hover:bg-[#1E293B] transition"
              >
                Cancelar
              </button>
              <button
                (click)="saveEmployee()"
                class="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#2B7BFF] hover:bg-blue-600 text-white transition"
              >
                Registrar Colaborador
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL: Generar Nómina -->
      @if (showPayrollModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div class="bg-[#0F172A] border border-[#1E293B] rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div class="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h3 class="text-sm font-bold text-white">Generar y Calcular Nómina</h3>
              <button (click)="showPayrollModal.set(false)" class="text-[#64748B] hover:text-white">✕</button>
            </div>

            <div class="space-y-3 text-xs">
              <div>
                <label class="block text-[#94A3B8] mb-1">Tipo de Período</label>
                <select
                  [(ngModel)]="payrollForm.period_type"
                  class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                >
                  <option value="monthly">Mensual</option>
                  <option value="biweekly">Quincenal</option>
                </select>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[#94A3B8] mb-1">Fecha Inicio</label>
                  <input
                    type="date"
                    [(ngModel)]="payrollForm.period_start"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Fecha Fin</label>
                  <input
                    type="date"
                    [(ngModel)]="payrollForm.period_end"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div class="p-3 rounded-lg bg-[#131B2E] border border-[#1E293B] text-[11px] text-[#94A3B8] space-y-1">
                <p class="font-semibold text-white">Cálculos Automatizados:</p>
                <p>• Sueldo base + Bonificación de Ley Q250.00.</p>
                <p>• Retención laboral IGSS del 4.83% sobre ingresos afectos.</p>
                <p>• La nómina se generará en estado borrador para su revisión antes de la dispersión bancaria.</p>
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-3 border-t border-[#1E293B]">
              <button
                (click)="showPayrollModal.set(false)"
                class="px-3 py-1.5 rounded-lg text-xs text-[#94A3B8] hover:bg-[#1E293B] transition"
              >
                Cancelar
              </button>
              <button
                (click)="generatePayroll()"
                class="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#2B7BFF] hover:bg-blue-600 text-white transition"
              >
                Calcular Planilla
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL: Dispersar / Pagar Nómina -->
      @if (showDisburseModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div class="bg-[#0F172A] border border-[#1E293B] rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div class="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h3 class="text-sm font-bold text-white">Dispersar Nómina vía Tesorería</h3>
              <button (click)="showDisburseModal.set(false)" class="text-[#64748B] hover:text-white">✕</button>
            </div>

            <div class="p-3 rounded-lg bg-[#131B2E] border border-[#1E293B] space-y-1 text-xs">
              <div class="flex justify-between text-[#94A3B8]">
                <span>Nómina:</span>
                <span class="font-mono text-white font-semibold">{{ activePayrollTarget?.payroll_code }}</span>
              </div>
              <div class="flex justify-between text-[#94A3B8]">
                <span>Total Líquido a Dispersar:</span>
                <span class="font-mono text-emerald-400 font-bold">Q{{ activePayrollTarget?.total_net | number:'1.2-2' }}</span>
              </div>
            </div>

            <div class="space-y-3 text-xs">
              <div>
                <label class="block text-[#94A3B8] mb-1">Cuenta Bancaria de Origen</label>
                <select
                  [(ngModel)]="disburseBankAccountId"
                  class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                >
                  @for (acc of bankAccounts(); track acc.id) {
                    <option [value]="acc.id">{{ acc.name }} (Saldo: Q{{ acc.current_balance | number:'1.2-2' }})</option>
                  }
                </select>
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-3 border-t border-[#1E293B]">
              <button
                (click)="showDisburseModal.set(false)"
                class="px-3 py-1.5 rounded-lg text-xs text-[#94A3B8] hover:bg-[#1E293B] transition"
              >
                Cancelar
              </button>
              <button
                (click)="disbursePayroll()"
                class="px-4 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white transition"
              >
                Ejecutar Dispersión
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class HRComponent implements OnInit {
  private readonly hrService = inject(HRService);
  private readonly financeService = inject(FinanceService);
  private readonly http = inject(HttpClient);

  activeTab = signal<'employees' | 'payrolls'>('employees');

  employees = signal<Employee[]>([]);
  payrolls = signal<Payroll[]>([]);
  summary = signal<HRSummary | null>(null);
  branches = signal<any[]>([]);
  bankAccounts = signal<BankAccount[]>([]);

  showEmployeeModal = signal(false);
  showPayrollModal = signal(false);
  showDisburseModal = signal(false);

  newEmployee = {
    branch_id: '',
    first_name: '',
    last_name: '',
    dpi: '',
    nit: '',
    email: '',
    phone: '',
    position: '',
    department: '',
    hire_date: new Date().toISOString().substring(0, 10),
    base_salary: 4000,
    bonus_incentive: 250,
  };

  payrollForm = {
    period_type: 'monthly' as 'biweekly' | 'monthly',
    period_start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().substring(0, 10),
    period_end: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().substring(0, 10),
  };

  activePayrollTarget: any = null;
  disburseBankAccountId = 0;

  ngOnInit(): void {
    this.refreshAll();
    this.loadBranches();
    this.loadBankAccounts();
  }

  refreshAll(): void {
    this.loadSummary();
    this.loadEmployees();
    this.loadPayrolls();
  }

  loadSummary(): void {
    this.hrService.getSummary().subscribe({
      next: (res) => this.summary.set(res.data),
    });
  }

  loadEmployees(): void {
    this.hrService.getEmployees().subscribe({
      next: (res) => this.employees.set(res.data ?? []),
    });
  }

  loadPayrolls(): void {
    this.hrService.getPayrolls().subscribe({
      next: (res) => this.payrolls.set(res.data ?? []),
    });
  }

  loadBranches(): void {
    this.http.get<{ data: any[] }>('/api/v1/core/branches').subscribe({
      next: (res) => {
        this.branches.set(res.data ?? []);
        if (res.data && res.data.length > 0 && !this.newEmployee.branch_id) {
          this.newEmployee.branch_id = res.data[0].id;
        }
      },
    });
  }

  loadBankAccounts(): void {
    this.financeService.getAccounts().subscribe({
      next: (res) => {
        this.bankAccounts.set(res.data ?? []);
        if (res.data && res.data.length > 0 && !this.disburseBankAccountId) {
          this.disburseBankAccountId = res.data[0].id;
        }
      },
    });
  }

  openEmployeeModal(): void {
    this.showEmployeeModal.set(true);
  }

  saveEmployee(): void {
    if (!this.newEmployee.first_name || !this.newEmployee.last_name || !this.newEmployee.dpi || !this.newEmployee.branch_id) return;
    this.hrService.createEmployee(this.newEmployee).subscribe({
      next: () => {
        this.showEmployeeModal.set(false);
        this.refreshAll();
      },
    });
  }

  openPayrollModal(): void {
    this.showPayrollModal.set(true);
  }

  generatePayroll(): void {
    this.hrService.generatePayroll(this.payrollForm).subscribe({
      next: () => {
        this.showPayrollModal.set(false);
        this.refreshAll();
        this.activeTab.set('payrolls');
      },
    });
  }

  approvePayroll(id: number): void {
    this.hrService.approvePayroll(id).subscribe({
      next: () => this.refreshAll(),
    });
  }

  openDisburseModal(payroll: any): void {
    this.activePayrollTarget = payroll;
    this.showDisburseModal.set(true);
  }

  disbursePayroll(): void {
    if (!this.activePayrollTarget || !this.disburseBankAccountId) return;
    this.hrService.disbursePayroll(this.activePayrollTarget.id, this.disburseBankAccountId).subscribe({
      next: () => {
        this.showDisburseModal.set(false);
        this.refreshAll();
      },
    });
  }
}

