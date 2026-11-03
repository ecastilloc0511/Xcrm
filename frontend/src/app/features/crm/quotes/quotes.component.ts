import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { QuoteService } from '../../../core/services/quote.service';
import { CustomerService } from '../../../core/services/customer.service';
import { OpportunityService } from '../../../core/services/opportunity.service';
import { TenantService } from '../../../core/services/tenant.service';
import { Quote, QuoteItem } from '../../../core/models/quote.model';
import { Customer } from '../../../core/models/customer.model';
import { Opportunity } from '../../../core/models/opportunity.model';

@Component({
  selector: 'app-quotes',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto">
      <!-- Top Action Bar -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2">
            <h2 class="text-xl font-bold text-slate-900 tracking-tight">Cotizaciones Comerciales & Propuestas</h2>
            <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#2B7BFF]/10 text-[#2B7BFF] border border-[#2B7BFF]/20">
              IVA 12% GT
            </span>
          </div>
          <p class="text-xs text-slate-500 mt-1">
            Generación y control de propuestas mercantiles con cálculo tributario para
            <strong class="text-slate-800">{{ tenantService.currentTenant()?.commercial_name }}</strong>
          </p>
        </div>

        <button
          (click)="openCreateModal()"
          class="px-4 py-2 rounded-lg bg-[#2B7BFF] hover:bg-[#0F5BE6] text-white text-xs font-semibold transition shadow-xs flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
          </svg>
          Nueva Cotización
        </button>
      </div>

      <!-- KPI Summary Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Cotizado (GTQ)</div>
            <div class="text-xl font-bold text-slate-900 mt-1">
              Q{{ totalQuotedGtq() | number:'1.2-2' }}
            </div>
          </div>
          <div class="w-9 h-9 rounded-lg bg-[#EBF2FF] border border-[#2B7BFF]/30 flex items-center justify-center text-[#2B7BFF] font-bold text-xs">
            GTQ
          </div>
        </div>

        <div class="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Propuestas Aceptadas</div>
            <div class="text-xl font-bold text-emerald-600 mt-1">
              {{ acceptedCount() }}
            </div>
          </div>
          <div class="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 font-bold text-xs">
            ✓
          </div>
        </div>

        <div class="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Pendientes de Aprobación</div>
            <div class="text-xl font-bold text-slate-900 mt-1">
              {{ pendingCount() }}
            </div>
          </div>
          <div class="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 font-bold text-xs">
            ⏳
          </div>
        </div>

        <div class="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tasa de Conversión</div>
            <div class="text-xl font-bold text-[#2B7BFF] mt-1">
              {{ winRate() }}%
            </div>
          </div>
          <div class="w-9 h-9 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-600 font-bold text-xs">
            %
          </div>
        </div>
      </div>

      <!-- Filters & Search Toolbar -->
      <div class="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div class="relative w-full sm:w-72">
          <input
            type="text"
            [(ngModel)]="searchQuery"
            (ngModelChange)="onSearchChange()"
            placeholder="Buscar por número, título o cliente..."
            class="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2B7BFF]/20 focus:border-[#2B7BFF] bg-slate-50"
          />
          <svg class="w-4 h-4 text-slate-400 absolute left-2.5 top-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
          </svg>
        </div>

        <div class="flex items-center gap-2 w-full sm:w-auto">
          <select
            [(ngModel)]="statusFilter"
            (ngModelChange)="loadQuotes()"
            class="text-xs py-1.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2B7BFF]/20"
          >
            <option value="">Todos los Estados</option>
            <option value="draft">Borrador (Draft)</option>
            <option value="sent">Enviadas</option>
            <option value="accepted">Aceptadas (Ganadas)</option>
            <option value="rejected">Rechazadas</option>
          </select>
        </div>
      </div>

      <!-- Quotes Table -->
      <div class="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th class="py-3 px-4">Número</th>
                <th class="py-3 px-4">Título y Cliente</th>
                <th class="py-3 px-4">Emisión / Vence</th>
                <th class="py-3 px-4">Líneas</th>
                <th class="py-3 px-4 text-right">IVA (12%)</th>
                <th class="py-3 px-4 text-right">Total</th>
                <th class="py-3 px-4 text-center">Estado</th>
                <th class="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-xs">
              @if (loading()) {
                <tr>
                  <td colspan="8" class="text-center py-10 text-slate-400">
                    <div class="inline-flex items-center gap-2">
                      <svg class="animate-spin h-4 w-4 text-[#2B7BFF]" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Cargando cotizaciones corporativas...
                    </div>
                  </td>
                </tr>
              } @else if (quotes().length === 0) {
                <tr>
                  <td colspan="8" class="text-center py-12 text-slate-400">
                    <p class="font-medium text-slate-600">No se encontraron cotizaciones</p>
                    <p class="text-[11px] mt-1">Crea tu primera cotización comercial haciendo clic en "Nueva Cotización".</p>
                  </td>
                </tr>
              } @else {
                @for (quote of quotes(); track quote.id) {
                  <tr class="hover:bg-slate-50/70 transition">
                    <td class="py-3.5 px-4 font-mono font-semibold text-slate-900">
                      {{ quote.quote_number }}
                    </td>
                    <td class="py-3.5 px-4">
                      <div class="font-semibold text-slate-800">{{ quote.title }}</div>
                      <div class="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <span class="font-medium">{{ quote.customer?.name || 'Cliente sin asignar' }}</span>
                        @if (quote.customer?.tax_id) {
                          <span class="text-slate-300">&bull;</span>
                          <span class="font-mono text-slate-400">NIT: {{ quote.customer?.tax_id }}</span>
                        }
                      </div>
                    </td>
                    <td class="py-3.5 px-4">
                      <div class="text-slate-700 font-medium">{{ quote.issued_date }}</div>
                      <div class="text-[11px] text-slate-400">Vence: {{ quote.due_date || 'Sin fecha' }}</div>
                    </td>
                    <td class="py-3.5 px-4 text-slate-600 font-mono">
                      {{ quote.items_count || (quote.items ? quote.items.length : 0) }} items
                    </td>
                    <td class="py-3.5 px-4 text-right font-mono text-slate-500">
                      {{ quote.currency === 'GTQ' ? 'Q' : '$' }}{{ quote.tax_total | number:'1.2-2' }}
                    </td>
                    <td class="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      {{ quote.currency === 'GTQ' ? 'Q' : '$' }}{{ quote.total | number:'1.2-2' }}
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      @switch (quote.status) {
                        @case ('draft') {
                          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            Borrador
                          </span>
                        }
                        @case ('sent') {
                          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            Enviada
                          </span>
                        }
                        @case ('accepted') {
                          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Aceptada
                          </span>
                        }
                        @case ('rejected') {
                          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            Rechazada
                          </span>
                        }
                        @default {
                          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                            {{ quote.status }}
                          </span>
                        }
                      }
                    </td>
                    <td class="py-3.5 px-4 text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-1.5">
                        <button
                          (click)="viewQuoteDetails(quote)"
                          title="Vista de Impresión / Propuesta"
                          class="p-1.5 text-[#2B7BFF] hover:bg-[#EBF2FF] rounded-lg transition cursor-pointer"
                        >
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                          </svg>
                        </button>

                        @if (quote.status === 'draft') {
                          <button
                            (click)="sendQuote(quote)"
                            title="Marcar como Enviada"
                            class="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                          >
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
                            </svg>
                          </button>
                        }

                        @if (quote.status === 'sent') {
                          <button
                            (click)="acceptQuote(quote)"
                            title="Aceptar Cotización"
                            class="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                          >
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                            </svg>
                          </button>
                          <button
                            (click)="rejectQuote(quote)"
                            title="Rechazar Cotización"
                            class="p-1.5 text-[#FF3347] hover:bg-[#FFF0F1] rounded-lg transition cursor-pointer"
                          >
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                            </svg>
                          </button>
                        }

                        <button
                          (click)="deleteQuote(quote)"
                          title="Eliminar"
                          class="p-1.5 text-slate-400 hover:text-[#FF3347] hover:bg-[#FFF0F1] rounded-lg transition cursor-pointer"
                        >
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal: Crear / Editar Cotización -->
      @if (showModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div class="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 my-8 max-h-[90vh] flex flex-col">
            <div class="flex items-center justify-between pb-4 border-b border-slate-200 shrink-0">
              <div class="flex items-center gap-2">
                <img src="logo-symbol.svg" class="w-6 h-6 rounded-md" alt="Logo" />
                <h3 class="text-base font-bold text-slate-900">Nueva Cotización Mercantil</h3>
              </div>
              <button (click)="closeModal()" class="text-slate-400 hover:text-slate-600 p-1 rounded-lg">✕</button>
            </div>

            <form [formGroup]="form" (ngSubmit)="onSubmitQuote()" class="space-y-4 pt-4 overflow-y-auto flex-1 pr-1">
              <!-- Header info -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Número de Cotización *
                  </label>
                  <input
                    type="text"
                    formControlName="quote_number"
                    placeholder="COT-2026-0001"
                    class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 font-mono focus:ring-2 focus:ring-[#2B7BFF]/20 focus:border-[#2B7BFF]"
                  />
                </div>

                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Título / Objeto de la Propuesta *
                  </label>
                  <input
                    type="text"
                    formControlName="title"
                    placeholder="p. ej. Servicios de Consultoría y Licenciamiento Cloud"
                    class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#2B7BFF]/20 focus:border-[#2B7BFF]"
                  />
                </div>
              </div>

              <!-- Customer & Opportunity -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Cliente / Empresa *
                  </label>
                  <select
                    formControlName="customer_id"
                    class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-[#2B7BFF]/20"
                  >
                    <option value="">Seleccionar cliente...</option>
                    @for (c of customers(); track c.id) {
                      <option [value]="c.id">{{ c.name }} (NIT: {{ c.tax_id || 'C/F' }})</option>
                    }
                  </select>
                </div>

                <div>
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Oportunidad Vinculada
                  </label>
                  <select
                    formControlName="opportunity_id"
                    class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-[#2B7BFF]/20"
                  >
                    <option value="">Ninguna</option>
                    @for (opp of opportunities(); track opp.id) {
                      <option [value]="opp.id">{{ opp.code }} - {{ opp.name }}</option>
                    }
                  </select>
                </div>

                <div>
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Moneda
                  </label>
                  <select
                    formControlName="currency"
                    class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-[#2B7BFF]/20"
                  >
                    <option value="GTQ">Quetzales (GTQ)</option>
                    <option value="USD">Dólares (USD)</option>
                  </select>
                </div>
              </div>

              <!-- Dates -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Fecha de Emisión *
                  </label>
                  <input
                    type="date"
                    formControlName="issued_date"
                    class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#2B7BFF]/20"
                  />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Fecha de Vencimiento
                  </label>
                  <input
                    type="date"
                    formControlName="due_date"
                    class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#2B7BFF]/20"
                  />
                </div>
              </div>

              <!-- Line Items Dynamic Table -->
              <div class="pt-2">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Líneas de la Cotización
                  </span>
                  <button
                    type="button"
                    (click)="addItem()"
                    class="text-xs font-semibold text-[#2B7BFF] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    + Agregar Línea
                  </button>
                </div>

                <div class="border border-slate-200 rounded-xl overflow-hidden">
                  <table class="w-full text-left border-collapse">
                    <thead>
                      <tr class="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <th class="p-2.5">Descripción del Servicio / Producto</th>
                        <th class="p-2.5 w-20 text-right">Cant.</th>
                        <th class="p-2.5 w-28 text-right">Precio Unit.</th>
                        <th class="p-2.5 w-20 text-right">Desc %</th>
                        <th class="p-2.5 w-20 text-right">IVA %</th>
                        <th class="p-2.5 w-28 text-right">Total Línea</th>
                        <th class="p-2.5 w-10 text-center"></th>
                      </tr>
                    </thead>
                    <tbody formArrayName="items" class="divide-y divide-slate-100 text-xs">
                      @for (item of itemsArray.controls; track $index; let i = $index) {
                        <tr [formGroupName]="i" class="hover:bg-slate-50/50">
                          <td class="p-2">
                            <input
                              type="text"
                              formControlName="description"
                              placeholder="Detalle del item..."
                              class="w-full px-2 py-1 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#2B7BFF]"
                            />
                          </td>
                          <td class="p-2">
                            <input
                              type="number"
                              formControlName="quantity"
                              min="1"
                              step="1"
                              class="w-full px-2 py-1 border border-slate-200 rounded text-xs text-right font-mono focus:ring-1 focus:ring-[#2B7BFF]"
                            />
                          </td>
                          <td class="p-2">
                            <input
                              type="number"
                              formControlName="unit_price"
                              min="0"
                              step="0.01"
                              class="w-full px-2 py-1 border border-slate-200 rounded text-xs text-right font-mono focus:ring-1 focus:ring-[#2B7BFF]"
                            />
                          </td>
                          <td class="p-2">
                            <input
                              type="number"
                              formControlName="discount_percent"
                              min="0"
                              max="100"
                              class="w-full px-2 py-1 border border-slate-200 rounded text-xs text-right font-mono focus:ring-1 focus:ring-[#2B7BFF]"
                            />
                          </td>
                          <td class="p-2">
                            <input
                              type="number"
                              formControlName="tax_rate"
                              class="w-full px-2 py-1 border border-slate-200 rounded text-xs text-right font-mono bg-slate-50"
                              readonly
                            />
                          </td>
                          <td class="p-2 text-right font-mono font-semibold text-slate-800">
                            {{ calculateLineTotal(i) | number:'1.2-2' }}
                          </td>
                          <td class="p-2 text-center">
                            @if (itemsArray.length > 1) {
                              <button
                                type="button"
                                (click)="removeItem(i)"
                                class="text-rose-500 hover:text-rose-700 font-bold"
                              >
                                ✕
                              </button>
                            }
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>

                <!-- Live Subtotals Breakdown -->
                <div class="mt-4 flex justify-end">
                  <div class="w-72 bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                    <div class="flex justify-between text-slate-600">
                      <span>Subtotal Bruto:</span>
                      <span class="font-mono">{{ calculatedSubtotal() | number:'1.2-2' }}</span>
                    </div>
                    <div class="flex justify-between text-slate-600">
                      <span>Descuentos:</span>
                      <span class="font-mono text-rose-600">-{{ calculatedDiscount() | number:'1.2-2' }}</span>
                    </div>
                    <div class="flex justify-between text-slate-600">
                      <span>IVA SAT (12%):</span>
                      <span class="font-mono">{{ calculatedTax() | number:'1.2-2' }}</span>
                    </div>
                    <div class="flex justify-between text-slate-900 font-bold pt-1.5 border-t border-slate-200 text-sm">
                      <span>Total Propuesta:</span>
                      <span class="font-mono text-[#2B7BFF]">
                        {{ form.get('currency')?.value === 'GTQ' ? 'Q' : '$' }}{{ calculatedTotal() | number:'1.2-2' }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Notes & Terms -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Notas Comerciales
                  </label>
                  <textarea
                    formControlName="notes"
                    rows="2"
                    placeholder="Garantía, plazos de entrega..."
                    class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#2B7BFF]/20"
                  ></textarea>
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Términos y Condiciones
                  </label>
                  <textarea
                    formControlName="terms_and_conditions"
                    rows="2"
                    placeholder="Validez de la oferta 15 días, 50% anticipo..."
                    class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#2B7BFF]/20"
                  ></textarea>
                </div>
              </div>

              <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  (click)="closeModal()"
                  class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="form.invalid || saving()"
                  class="px-5 py-2 text-xs font-semibold text-white bg-[#2B7BFF] hover:bg-[#0F5BE6] disabled:opacity-50 rounded-lg transition shadow-xs cursor-pointer"
                >
                  {{ saving() ? 'Guardando...' : 'Crear Cotización' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Modal: Detalle Ejecutivo & Vista de Impresión -->
      @if (selectedQuoteForView()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
          <div class="bg-white rounded-2xl max-w-3xl w-full p-8 shadow-2xl border border-slate-200 my-8 overflow-y-auto max-h-[95vh] print:border-none print:shadow-none print:max-w-none print:m-0 print:p-0">
            <!-- Modal Actions (Hidden in Print) -->
            <div class="flex items-center justify-between pb-6 border-b border-slate-200 print:hidden">
              <div class="flex items-center gap-2">
                <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Documento Oficial</span>
                <span class="font-mono font-bold text-slate-900 text-sm">{{ selectedQuoteForView()?.quote_number }}</span>
              </div>
              <div class="flex items-center gap-2">
                <button
                  (click)="printQuote()"
                  class="px-3 py-1.5 bg-[#2B7BFF] hover:bg-[#0F5BE6] text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path>
                  </svg>
                  Imprimir / PDF
                </button>
                <button (click)="closeViewModal()" class="p-1.5 text-slate-400 hover:text-slate-600">✕</button>
              </div>
            </div>

            <!-- Executive Quotation Layout -->
            <div class="pt-6 space-y-6">
              <!-- Header -->
              <div class="flex justify-between items-start">
                <div class="flex items-center gap-3">
                  <img src="logo-symbol.svg" alt="XPERTS" class="w-12 h-12 rounded-xl object-contain shadow-xs" />
                  <div>
                    <div class="flex items-center gap-1">
                      <span class="text-xl font-black text-slate-900">XPERTS</span>
                      <span class="text-xl font-black text-[#2B7BFF]">CRM</span>
                    </div>
                    <div class="text-xs font-semibold text-slate-800">{{ tenantService.currentTenant()?.commercial_name }}</div>
                    <div class="text-[11px] text-slate-500 font-mono">NIT: {{ tenantService.currentTenant()?.tax_id || 'CF' }}</div>
                  </div>
                </div>

                <div class="text-right">
                  <div class="text-lg font-bold text-slate-900 uppercase tracking-tight">COTIZACIÓN</div>
                  <div class="text-xs font-mono font-bold text-[#2B7BFF]">{{ selectedQuoteForView()?.quote_number }}</div>
                  <div class="text-[11px] text-slate-500 mt-1">Fecha: {{ selectedQuoteForView()?.issued_date }}</div>
                  @if (selectedQuoteForView()?.due_date) {
                    <div class="text-[11px] text-slate-500">Válida hasta: {{ selectedQuoteForView()?.due_date }}</div>
                  }
                </div>
              </div>

              <!-- Customer Details Box -->
              <div class="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Dirigido a:</div>
                <div class="text-sm font-bold text-slate-900">{{ selectedQuoteForView()?.customer?.name }}</div>
                <div class="text-xs text-slate-600 mt-0.5">
                  @if (selectedQuoteForView()?.customer?.tax_id) {
                    <span>NIT: {{ selectedQuoteForView()?.customer?.tax_id }} &bull; </span>
                  }
                  <span>{{ selectedQuoteForView()?.customer?.email || 'Sin correo' }}</span>
                  @if (selectedQuoteForView()?.customer?.phone) {
                    <span> &bull; Tel: {{ selectedQuoteForView()?.customer?.phone }}</span>
                  }
                </div>
              </div>

              <!-- Items Table -->
              <table class="w-full text-left border-collapse border border-slate-200 rounded-lg overflow-hidden text-xs">
                <thead>
                  <tr class="bg-slate-100/80 text-[10px] font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                    <th class="p-3">Descripción</th>
                    <th class="p-3 text-right">Cantidad</th>
                    <th class="p-3 text-right">Precio Unit.</th>
                    <th class="p-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (item of selectedQuoteForView()?.items; track item.id || $index) {
                    <tr>
                      <td class="p-3 font-medium text-slate-800">{{ item.description }}</td>
                      <td class="p-3 text-right font-mono">{{ item.quantity }}</td>
                      <td class="p-3 text-right font-mono">{{ selectedQuoteForView()?.currency === 'GTQ' ? 'Q' : '$' }}{{ item.unit_price | number:'1.2-2' }}</td>
                      <td class="p-3 text-right font-mono font-semibold text-slate-900">
                        {{ selectedQuoteForView()?.currency === 'GTQ' ? 'Q' : '$' }}{{ item.line_total | number:'1.2-2' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>

              <!-- Totals Breakdown -->
              <div class="flex justify-end">
                <div class="w-64 space-y-1.5 text-xs text-slate-600">
                  <div class="flex justify-between">
                    <span>Subtotal:</span>
                    <span class="font-mono text-slate-800">
                      {{ selectedQuoteForView()?.currency === 'GTQ' ? 'Q' : '$' }}{{ selectedQuoteForView()?.subtotal | number:'1.2-2' }}
                    </span>
                  </div>
                  @if ((selectedQuoteForView()?.discount_total || 0) > 0) {
                    <div class="flex justify-between text-rose-600">
                      <span>Descuento:</span>
                      <span class="font-mono">
                        -{{ selectedQuoteForView()?.currency === 'GTQ' ? 'Q' : '$' }}{{ selectedQuoteForView()?.discount_total | number:'1.2-2' }}
                      </span>
                    </div>
                  }
                  <div class="flex justify-between">
                    <span>IVA SAT (12%):</span>
                    <span class="font-mono text-slate-800">
                      {{ selectedQuoteForView()?.currency === 'GTQ' ? 'Q' : '$' }}{{ selectedQuoteForView()?.tax_total | number:'1.2-2' }}
                    </span>
                  </div>
                  <div class="flex justify-between font-bold text-slate-900 text-sm pt-2 border-t border-slate-200">
                    <span>Total General:</span>
                    <span class="font-mono text-[#2B7BFF]">
                      {{ selectedQuoteForView()?.currency === 'GTQ' ? 'Q' : '$' }}{{ selectedQuoteForView()?.total | number:'1.2-2' }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Terms & Notes -->
              @if (selectedQuoteForView()?.terms_and_conditions || selectedQuoteForView()?.notes) {
                <div class="pt-4 border-t border-slate-200 text-xs text-slate-500 space-y-2">
                  @if (selectedQuoteForView()?.terms_and_conditions) {
                    <div>
                      <strong class="text-slate-700 block">Términos y Condiciones:</strong>
                      <span>{{ selectedQuoteForView()?.terms_and_conditions }}</span>
                    </div>
                  }
                  @if (selectedQuoteForView()?.notes) {
                    <div>
                      <strong class="text-slate-700 block">Notas:</strong>
                      <span>{{ selectedQuoteForView()?.notes }}</span>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class QuotesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly quoteService = inject(QuoteService);
  private readonly customerService = inject(CustomerService);
  private readonly opportunityService = inject(OpportunityService);
  readonly tenantService = inject(TenantService);

  readonly quotes = signal<Quote[]>([]);
  readonly customers = signal<Customer[]>([]);
  readonly opportunities = signal<Opportunity[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly showModal = signal(false);
  readonly selectedQuoteForView = signal<Quote | null>(null);

  searchQuery = '';
  statusFilter = '';

  readonly form: FormGroup = this.fb.group({
    quote_number: ['', [Validators.required]],
    title: ['', [Validators.required]],
    customer_id: ['', [Validators.required]],
    opportunity_id: [''],
    currency: ['GTQ', [Validators.required]],
    issued_date: [new Date().toISOString().substring(0, 10), [Validators.required]],
    due_date: [this.getDefaultDueDate()],
    notes: ['Precios incluyen IVA (12% SAT). Validez de la oferta sujeta a disponibilidad.'],
    terms_and_conditions: ['Forma de pago: 50% anticipo y 50% contra entrega. Tiempo de entrega: 5 días hábiles.'],
    items: this.fb.array([]),
  });

  get itemsArray(): FormArray {
    return this.form.get('items') as FormArray;
  }

  // KPIs
  readonly totalQuotedGtq = computed(() =>
    this.quotes()
      .filter((q) => q.currency === 'GTQ')
      .reduce((sum, q) => sum + Number(q.total || 0), 0)
  );

  readonly acceptedCount = computed(() =>
    this.quotes().filter((q) => q.status === 'accepted').length
  );

  readonly pendingCount = computed(() =>
    this.quotes().filter((q) => q.status === 'sent' || q.status === 'draft').length
  );

  readonly winRate = computed(() => {
    const total = this.quotes().length;
    if (total === 0) return 0;
    return Math.round((this.acceptedCount() / total) * 100);
  });

  ngOnInit(): void {
    this.loadQuotes();
    this.loadCustomers();
    this.loadOpportunities();
  }

  loadQuotes(): void {
    this.loading.set(true);
    this.quoteService
      .getQuotes({
        status: this.statusFilter || undefined,
        search: this.searchQuery || undefined,
      })
      .subscribe({
        next: (res) => {
          this.quotes.set(res.data);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  loadCustomers(): void {
    this.customerService.getCustomers().subscribe({
      next: (res) => this.customers.set(res.data || []),
    });
  }

  loadOpportunities(): void {
    this.opportunityService.getOpportunities().subscribe({
      next: (res) => this.opportunities.set(res.data || []),
    });
  }

  onSearchChange(): void {
    this.loadQuotes();
  }

  openCreateModal(): void {
    this.form.reset({
      quote_number: `COT-2026-${String(Math.floor(Math.random() * 9000) + 1000)}`,
      title: '',
      customer_id: '',
      opportunity_id: '',
      currency: this.tenantService.currentTenant()?.currency || 'GTQ',
      issued_date: new Date().toISOString().substring(0, 10),
      due_date: this.getDefaultDueDate(),
      notes: 'Precios incluyen IVA (12% SAT).',
      terms_and_conditions: '50% anticipo y 50% contra entrega.',
    });

    this.itemsArray.clear();
    this.addItem('Servicio Profesional / Producto', 1, 1000, 0, 12);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  addItem(description = '', quantity = 1, unit_price = 0, discount_percent = 0, tax_rate = 12): void {
    this.itemsArray.push(
      this.fb.group({
        description: [description, Validators.required],
        quantity: [quantity, [Validators.required, Validators.min(0.01)]],
        unit_price: [unit_price, [Validators.required, Validators.min(0)]],
        discount_percent: [discount_percent, [Validators.min(0), Validators.max(100)]],
        tax_rate: [tax_rate],
      })
    );
  }

  removeItem(index: number): void {
    this.itemsArray.removeAt(index);
  }

  calculateLineTotal(index: number): number {
    const row = this.itemsArray.at(index)?.value;
    if (!row) return 0;
    const raw = (Number(row.quantity) || 0) * (Number(row.unit_price) || 0);
    const disc = raw * ((Number(row.discount_percent) || 0) / 100);
    const base = raw - disc;
    const tax = base * ((Number(row.tax_rate) || 12) / 100);
    return base + tax;
  }

  calculatedSubtotal(): number {
    return this.itemsArray.controls.reduce((sum, ctrl) => {
      const v = ctrl.value;
      return sum + (Number(v.quantity) || 0) * (Number(v.unit_price) || 0);
    }, 0);
  }

  calculatedDiscount(): number {
    return this.itemsArray.controls.reduce((sum, ctrl) => {
      const v = ctrl.value;
      const raw = (Number(v.quantity) || 0) * (Number(v.unit_price) || 0);
      return sum + raw * ((Number(v.discount_percent) || 0) / 100);
    }, 0);
  }

  calculatedTax(): number {
    return this.itemsArray.controls.reduce((sum, ctrl) => {
      const v = ctrl.value;
      const raw = (Number(v.quantity) || 0) * (Number(v.unit_price) || 0);
      const disc = raw * ((Number(v.discount_percent) || 0) / 100);
      const base = raw - disc;
      return sum + base * ((Number(v.tax_rate) || 12) / 100);
    }, 0);
  }

  calculatedTotal(): number {
    return this.calculatedSubtotal() - this.calculatedDiscount() + this.calculatedTax();
  }

  onSubmitQuote(): void {
    if (this.form.invalid) return;
    this.saving.set(true);

    const val = this.form.getRawValue();
    this.quoteService.createQuote(val).subscribe({
      next: () => {
        this.saving.set(false);
        this.closeModal();
        this.loadQuotes();
      },
      error: () => this.saving.set(false),
    });
  }

  viewQuoteDetails(quote: Quote): void {
    this.quoteService.getQuote(quote.id).subscribe({
      next: (res) => this.selectedQuoteForView.set(res.data),
    });
  }

  closeViewModal(): void {
    this.selectedQuoteForView.set(null);
  }

  printQuote(): void {
    window.print();
  }

  sendQuote(quote: Quote): void {
    if (confirm(`¿Marcar la cotización ${quote.quote_number} como enviada?`)) {
      this.quoteService.sendQuote(quote.id).subscribe({
        next: () => this.loadQuotes(),
      });
    }
  }

  acceptQuote(quote: Quote): void {
    if (confirm(`¿Confirmar aceptación de la cotización ${quote.quote_number}? La oportunidad vinculada pasará a Ganada automáticamente.`)) {
      this.quoteService.acceptQuote(quote.id).subscribe({
        next: () => this.loadQuotes(),
      });
    }
  }

  rejectQuote(quote: Quote): void {
    if (confirm(`¿Registrar como rechazada la cotización ${quote.quote_number}?`)) {
      this.quoteService.rejectQuote(quote.id).subscribe({
        next: () => this.loadQuotes(),
      });
    }
  }

  deleteQuote(quote: Quote): void {
    if (confirm(`¿Eliminar la cotización ${quote.quote_number}?`)) {
      this.quoteService.deleteQuote(quote.id).subscribe({
        next: () => this.loadQuotes(),
      });
    }
  }

  private getDefaultDueDate(): string {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return d.toISOString().substring(0, 10);
  }
}
