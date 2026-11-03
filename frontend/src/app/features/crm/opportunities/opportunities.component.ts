import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { OpportunityService } from '../../../core/services/opportunity.service';
import { PipelineService, Pipeline, PipelineStage } from '../../../core/services/pipeline.service';
import { CustomerService } from '../../../core/services/customer.service';
import { TenantService } from '../../../core/services/tenant.service';
import { Opportunity } from '../../../core/models/opportunity.model';
import { Customer } from '../../../core/models/customer.model';

@Component({
  selector: 'app-opportunities',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto">
      <!-- Top Action Bar -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-slate-900 tracking-tight">Oportunidades de Venta (Deals)</h2>
          <p class="text-xs text-slate-500 mt-1">
            Pronóstico de ingresos, seguimiento comercial y control de etapas para
            <strong class="text-slate-800">{{ tenantService.currentTenant()?.commercial_name }}</strong>
          </p>
        </div>

        <button
          (click)="openCreateModal()"
          class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-xs flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
          </svg>
          Nueva Oportunidad
        </button>
      </div>

      <!-- Metrics KPI Overview -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Cartera Abierta (GTQ)</div>
            <div class="text-xl font-bold text-slate-900 mt-1">
              Q{{ openAmountGtq() | number:'1.2-2' }}
            </div>
          </div>
          <div class="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold text-xs">
            GTQ
          </div>
        </div>

        <div class="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Cartera Abierta (USD)</div>
            <div class="text-xl font-bold text-slate-900 mt-1">
              \${{ openAmountUsd() | number:'1.2-2' }}
            </div>
          </div>
          <div class="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-bold text-xs">
            USD
          </div>
        </div>

        <div class="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tratos Ganados</div>
            <div class="text-xl font-bold text-emerald-600 mt-1">
              {{ wonCount() }}
            </div>
          </div>
          <div class="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"></path>
            </svg>
          </div>
        </div>

        <div class="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Oportunidades</div>
            <div class="text-xl font-bold text-slate-900 mt-1">
              {{ opportunities().length }}
            </div>
          </div>
          <div class="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
            </svg>
          </div>
        </div>
      </div>

      <!-- Filters & Search Toolbar -->
      <div class="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-3 shadow-xs">
        <div class="w-full md:w-96 relative">
          <input
            type="text"
            [value]="searchQuery()"
            (input)="onSearchInput($event)"
            placeholder="Buscar por nombre o código de oportunidad..."
            class="w-full pl-9 pr-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder-slate-400 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
          />
          <svg class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
          </svg>
        </div>

        <div class="flex items-center gap-3 w-full md:w-auto">
          <select
            [value]="selectedStatus()"
            (change)="onStatusChange($event)"
            class="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:outline-none cursor-pointer"
          >
            <option value="">Todos los Estados</option>
            <option value="open">Abierta</option>
            <option value="won">Ganada</option>
            <option value="lost">Perdida</option>
            <option value="cancelled">Cancelada</option>
          </select>

          <select
            [value]="selectedCurrency()"
            (change)="onCurrencyChange($event)"
            class="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:outline-none cursor-pointer"
          >
            <option value="">Todas las Monedas</option>
            <option value="GTQ">Quetzales (GTQ)</option>
            <option value="USD">Dólares (USD)</option>
          </select>
        </div>
      </div>

      <!-- Opportunities Table / Cards -->
      <div class="bg-white border border-slate-200/90 rounded-xl shadow-xs overflow-hidden">
        <div *ngIf="isLoading()" class="py-16 text-center text-slate-400 text-sm">
          <div class="inline-block animate-spin rounded-full h-7 w-7 border-b-2 border-indigo-600 mb-2"></div>
          <p>Cargando oportunidades...</p>
        </div>

        <div *ngIf="!isLoading() && opportunities().length === 0" class="py-16 text-center text-slate-400">
          <svg class="w-10 h-10 mx-auto text-slate-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
          </svg>
          <p class="text-sm font-semibold text-slate-700">No se encontraron oportunidades registradas</p>
          <p class="text-xs text-slate-400 mt-1">Crea una nueva oportunidad o ajusta tus filtros.</p>
        </div>

        <div *ngIf="!isLoading() && opportunities().length > 0" class="overflow-x-auto">
          <table class="w-full text-left text-xs text-slate-700">
            <thead class="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th class="px-5 py-3.5">Código & Oportunidad</th>
                <th class="px-5 py-3.5">Cliente</th>
                <th class="px-5 py-3.5">Etapa & Probabilidad</th>
                <th class="px-5 py-3.5 text-right">Valor Estimado</th>
                <th class="px-5 py-3.5">Cierre Estimado</th>
                <th class="px-5 py-3.5">Estado</th>
                <th class="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr *ngFor="let opp of opportunities()" class="hover:bg-slate-50/80 transition">
                <td class="px-5 py-3.5">
                  <div class="font-semibold text-slate-900 text-xs">{{ opp.name }}</div>
                  <div class="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                    <span class="font-mono bg-slate-100 px-1.5 py-0.2 rounded text-indigo-600 font-semibold">{{ opp.code }}</span>
                    <span *ngIf="opp.assigned_user" class="text-slate-500">👤 {{ opp.assigned_user.name }}</span>
                  </div>
                </td>
                <td class="px-5 py-3.5">
                  <div class="font-medium text-slate-900">{{ opp.customer?.name || 'Sin Cliente' }}</div>
                  <div *ngIf="opp.customer?.tax_id" class="text-[10px] text-slate-400 font-mono">
                    NIT: {{ opp.customer?.tax_id }}
                  </div>
                </td>
                <td class="px-5 py-3.5">
                  <div class="flex items-center gap-1.5 mb-1">
                    <span class="w-2 h-2 rounded-full" [style.backgroundColor]="opp.stage?.color || '#4f46e5'"></span>
                    <span class="font-medium text-slate-800">{{ opp.stage?.name || 'Etapa' }}</span>
                  </div>
                  <div class="w-28 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      class="h-1.5 rounded-full"
                      [style.width.%]="opp.probability"
                      [ngClass]="{
                        'bg-emerald-500': opp.probability >= 80,
                        'bg-amber-500': opp.probability >= 40 && opp.probability < 80,
                        'bg-blue-500': opp.probability < 40
                      }"
                    ></div>
                  </div>
                  <span class="text-[10px] text-slate-400 font-mono mt-0.5 inline-block">{{ opp.probability }}% prob.</span>
                </td>
                <td class="px-5 py-3.5 text-right">
                  <div class="text-xs font-bold font-mono text-slate-900">
                    {{ opp.currency === 'USD' ? '$' : 'Q' }}{{ opp.amount | number:'1.2-2' }}
                  </div>
                  <div class="text-[10px] text-slate-400 uppercase font-mono">{{ opp.currency }}</div>
                </td>
                <td class="px-5 py-3.5 text-slate-500 font-mono">
                  {{ opp.expected_close_date || 'No definida' }}
                </td>
                <td class="px-5 py-3.5">
                  <span
                    class="px-2 py-0.5 text-[10px] font-bold rounded-full"
                    [ngClass]="{
                      'bg-emerald-50 text-emerald-700 border border-emerald-200': opp.status === 'won',
                      'bg-rose-50 text-rose-700 border border-rose-200': opp.status === 'lost',
                      'bg-indigo-50 text-indigo-700 border border-indigo-200': opp.status === 'open',
                      'bg-slate-100 text-slate-600': opp.status === 'cancelled'
                    }"
                  >
                    {{ opp.status === 'won' ? 'Ganada' : opp.status === 'lost' ? 'Perdida' : opp.status === 'open' ? 'Abierta' : 'Cancelada' }}
                  </span>
                </td>
                <td class="px-5 py-3.5 text-right space-x-1">
                  <button
                    *ngIf="opp.status === 'open'"
                    (click)="markWon(opp)"
                    title="Marcar como Ganada"
                    class="p-1 rounded hover:bg-emerald-50 text-emerald-600 transition cursor-pointer"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                  </button>
                  <button
                    *ngIf="opp.status === 'open'"
                    (click)="openLostModal(opp)"
                    title="Marcar como Perdida"
                    class="p-1 rounded hover:bg-rose-50 text-rose-600 transition cursor-pointer"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                  </button>
                  <button
                    (click)="deleteOpportunity(opp)"
                    title="Eliminar"
                    class="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Create Opportunity Modal -->
      <div *ngIf="showCreateModal()" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs">
        <div class="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-xl">
          <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 class="text-base font-bold text-slate-900">Nueva Oportunidad Comercial</h3>
            <button (click)="closeCreateModal()" class="text-slate-400 hover:text-slate-600 cursor-pointer">
              &times;
            </button>
          </div>

          <form [formGroup]="oppForm" (ngSubmit)="submitCreateOpportunity()" class="p-6 space-y-4">
            <div *ngIf="modalError()" class="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {{ modalError() }}
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Código *</label>
                <input
                  type="text"
                  formControlName="code"
                  placeholder="Ej: OPP-2026-001"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Nombre / Título del Trato *</label>
                <input
                  type="text"
                  formControlName="name"
                  placeholder="Ej: Licenciamiento XPERTS CRM (100 usuarios)"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Cliente Asociado *</label>
                <select
                  formControlName="customer_id"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                >
                  <option value="">Seleccione un cliente...</option>
                  <option *ngFor="let c of customers()" [value]="c.id">
                    {{ c.name }} {{ c.tax_id ? '(NIT: ' + c.tax_id + ')' : '' }}
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Embudo de Ventas *</label>
                <select
                  formControlName="pipeline_id"
                  (change)="onPipelineSelected($event)"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                >
                  <option value="">Seleccione un embudo...</option>
                  <option *ngFor="let p of pipelines()" [value]="p.id">
                    {{ p.name }}
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Etapa Inicial *</label>
                <select
                  formControlName="pipeline_stage_id"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                >
                  <option value="">Seleccione una etapa...</option>
                  <option *ngFor="let s of availableStages()" [value]="s.id">
                    {{ s.name }} ({{ s.probability }}% prob.)
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Monto Estimado</label>
                <input
                  type="number"
                  step="0.01"
                  formControlName="amount"
                  placeholder="0.00"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Moneda *</label>
                <select
                  formControlName="currency"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                >
                  <option value="GTQ">Quetzales (GTQ)</option>
                  <option value="USD">Dólares (USD)</option>
                </select>
              </div>

              <div class="sm:col-span-2">
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Fecha Estimada de Cierre</label>
                <input
                  type="date"
                  formControlName="expected_close_date"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Notas Comerciales</label>
                <textarea
                  rows="3"
                  formControlName="notes"
                  placeholder="Detalles sobre requerimientos o términos del cliente..."
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder-slate-400 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                ></textarea>
              </div>
            </div>

            <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                (click)="closeCreateModal()"
                class="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                [disabled]="oppForm.invalid || isSaving()"
                class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-xs cursor-pointer"
              >
                {{ isSaving() ? 'Guardando...' : 'Crear Oportunidad' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Mark as Lost Modal -->
      <div *ngIf="showLostModal()" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs">
        <div class="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-xl">
          <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 class="text-base font-bold text-slate-900">Marcar como Perdida</h3>
            <button (click)="closeLostModal()" class="text-slate-400 hover:text-slate-600 cursor-pointer">
              &times;
            </button>
          </div>

          <div class="p-6 space-y-4">
            <div>
              <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Motivo de Pérdida *</label>
              <select
                [(ngModel)]="lostReason"
                class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
              >
                <option value="">Seleccione un motivo...</option>
                <option value="Presupuesto insuficiente">Presupuesto insuficiente</option>
                <option value="Eligió a la competencia">Eligió a la competencia</option>
                <option value="Proyecto cancelado o postergado">Proyecto cancelado o postergado</option>
                <option value="Falta de funcionalidades requeridas">Falta de funcionalidades requeridas</option>
                <option value="Sin respuesta / Perdido el contacto">Sin respuesta / Perdido el contacto</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Notas Adicionales</label>
              <textarea
                rows="3"
                [(ngModel)]="lostNotes"
                placeholder="Observaciones de retroalimentación comercial..."
                class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder-slate-400 text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
              ></textarea>
            </div>

            <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                (click)="closeLostModal()"
                class="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="confirmMarkLost()"
                [disabled]="!lostReason"
                class="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-xs cursor-pointer"
              >
                Confirmar Pérdida
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class OpportunitiesComponent implements OnInit {
  private oppService = inject(OpportunityService);
  private pipelineService = inject(PipelineService);
  private customerService = inject(CustomerService);
  public tenantService = inject(TenantService);
  private fb = inject(FormBuilder);

  opportunities = signal<Opportunity[]>([]);
  pipelines = signal<Pipeline[]>([]);
  customers = signal<Customer[]>([]);
  availableStages = signal<PipelineStage[]>([]);

  isLoading = signal(true);
  isSaving = signal(false);
  searchQuery = signal('');
  selectedStatus = signal('');
  selectedCurrency = signal('');

  showCreateModal = signal(false);
  modalError = signal('');

  showLostModal = signal(false);
  selectedOpportunityForLost = signal<Opportunity | null>(null);
  lostReason = '';
  lostNotes = '';

  // KPI Computeds
  openAmountGtq = computed(() => {
    return this.opportunities()
      .filter(o => o.status === 'open' && o.currency === 'GTQ')
      .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  });

  openAmountUsd = computed(() => {
    return this.opportunities()
      .filter(o => o.status === 'open' && o.currency === 'USD')
      .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  });

  wonCount = computed(() => {
    return this.opportunities().filter(o => o.status === 'won').length;
  });

  oppForm = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(50)]],
    name: ['', [Validators.required, Validators.maxLength(255)]],
    customer_id: ['', [Validators.required]],
    pipeline_id: ['', [Validators.required]],
    pipeline_stage_id: ['', [Validators.required]],
    amount: [0, [Validators.min(0)]],
    currency: ['GTQ', [Validators.required]],
    expected_close_date: [''],
    notes: [''],
  });

  ngOnInit(): void {
    this.loadOpportunities();
    this.loadPipelines();
    this.loadCustomers();
  }

  loadOpportunities(): void {
    this.isLoading.set(true);
    this.oppService.getOpportunities({
      search: this.searchQuery(),
      status: this.selectedStatus(),
      currency: this.selectedCurrency(),
      per_page: 50,
    }).subscribe({
      next: (res) => {
        this.opportunities.set(res.data);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  loadPipelines(): void {
    this.pipelineService.getPipelines().subscribe({
      next: (res) => {
        this.pipelines.set(res.data);
        if (res.data.length > 0) {
          const defaultPipe = res.data.find(p => p.is_default) || res.data[0];
          this.oppForm.patchValue({ pipeline_id: defaultPipe.id });
          this.availableStages.set(defaultPipe.stages || []);
          if (defaultPipe.stages && defaultPipe.stages.length > 0) {
            this.oppForm.patchValue({ pipeline_stage_id: defaultPipe.stages[0].id });
          }
        }
      }
    });
  }

  loadCustomers(): void {
    this.customerService.getCustomers({ per_page: 100 }).subscribe({
      next: (res) => this.customers.set(res.data || [])
    });
  }

  onPipelineSelected(event: Event): void {
    const pipelineId = (event.target as HTMLSelectElement).value;
    const pipe = this.pipelines().find(p => p.id === pipelineId);
    if (pipe) {
      this.availableStages.set(pipe.stages || []);
      if (pipe.stages && pipe.stages.length > 0) {
        this.oppForm.patchValue({ pipeline_stage_id: pipe.stages[0].id });
      }
    } else {
      this.availableStages.set([]);
    }
  }

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
    this.loadOpportunities();
  }

  onStatusChange(event: Event): void {
    this.selectedStatus.set((event.target as HTMLSelectElement).value);
    this.loadOpportunities();
  }

  onCurrencyChange(event: Event): void {
    this.selectedCurrency.set((event.target as HTMLSelectElement).value);
    this.loadOpportunities();
  }

  openCreateModal(): void {
    const randomCode = 'OPP-' + new Date().getFullYear() + '-' + Math.floor(100 + Math.random() * 900);
    this.oppForm.patchValue({
      code: randomCode,
      name: '',
      customer_id: this.customers()[0]?.id || '',
      amount: 0,
      currency: 'GTQ',
      expected_close_date: '',
      notes: '',
    });
    this.modalError.set('');
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  submitCreateOpportunity(): void {
    if (this.oppForm.invalid) return;

    this.isSaving.set(true);
    this.modalError.set('');
    const formVal = this.oppForm.value;

    this.oppService.createOpportunity({
      code: formVal.code!,
      name: formVal.name!,
      customer_id: formVal.customer_id!,
      pipeline_id: formVal.pipeline_id!,
      pipeline_stage_id: formVal.pipeline_stage_id!,
      amount: Number(formVal.amount) || 0,
      currency: formVal.currency as 'GTQ' | 'USD',
      expected_close_date: formVal.expected_close_date || undefined,
      notes: formVal.notes || undefined,
    }).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.closeCreateModal();
        this.loadOpportunities();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.modalError.set(err.error?.message || 'Error al guardar la oportunidad comercial.');
      }
    });
  }

  markWon(opp: Opportunity): void {
    if (confirm(`¿Marcar la oportunidad "${opp.name}" como GANADA?`)) {
      this.oppService.markAsWon(opp.id).subscribe({
        next: () => this.loadOpportunities()
      });
    }
  }

  openLostModal(opp: Opportunity): void {
    this.selectedOpportunityForLost.set(opp);
    this.lostReason = '';
    this.lostNotes = '';
    this.showLostModal.set(true);
  }

  closeLostModal(): void {
    this.showLostModal.set(false);
    this.selectedOpportunityForLost.set(null);
  }

  confirmMarkLost(): void {
    const opp = this.selectedOpportunityForLost();
    if (!opp || !this.lostReason) return;

    this.oppService.markAsLost(opp.id, this.lostReason, this.lostNotes).subscribe({
      next: () => {
        this.closeLostModal();
        this.loadOpportunities();
      }
    });
  }

  deleteOpportunity(opp: Opportunity): void {
    if (confirm(`¿Eliminar la oportunidad "${opp.name}" (${opp.code})?`)) {
      this.oppService.deleteOpportunity(opp.id).subscribe({
        next: () => this.loadOpportunities()
      });
    }
  }
}
