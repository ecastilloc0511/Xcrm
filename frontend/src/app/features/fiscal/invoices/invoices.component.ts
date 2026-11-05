import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { InvoiceService } from '../../../core/services/invoice.service';
import { CustomerService } from '../../../core/services/customer.service';
import { TenantService } from '../../../core/services/tenant.service';
import { Invoice, InvoiceItem } from '../../../core/models/invoice.model';
import { Customer } from '../../../core/models/customer.model';

@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto">
      <!-- Top Action Bar -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2.5">
            <h2 class="text-xl font-bold text-slate-900 tracking-tight">Facturación Electrónica SAT (FEL Guatemala)</h2>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Régimen DTE Certificado
            </span>
          </div>
          <p class="text-xs text-slate-500 mt-1">
            Emisión, certificación digital y control de Documentos Tributarios Electrónicos para
            <strong class="text-slate-800">{{ tenantService.currentTenant()?.commercial_name }}</strong>.
          </p>
        </div>

        <button
          (click)="openCreateModal()"
          class="px-4 py-2 rounded-lg bg-[#2B7BFF] hover:bg-[#0F5BE6] text-white text-xs font-semibold transition shadow-xs flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
          </svg>
          Nueva Factura DTE
        </button>
      </div>

      <!-- KPI Overview Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Facturado Certificado (GTQ)</div>
            <div class="text-xl font-bold text-slate-900 mt-1 font-mono">
              Q{{ totalCertifiedGtq() | number:'1.2-2' }}
            </div>
          </div>
          <div class="w-9 h-9 rounded-lg bg-[#EBF2FF] border border-[#2B7BFF]/30 flex items-center justify-center text-[#2B7BFF] font-bold text-xs">
            GTQ
          </div>
        </div>

        <div class="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">DTEs Certificados SAT</div>
            <div class="text-xl font-bold text-emerald-600 mt-1">
              {{ certifiedCount() }}
            </div>
          </div>
          <div class="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 font-bold text-xs">
            ✓
          </div>
        </div>

        <div class="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Borradores por Certificar</div>
            <div class="text-xl font-bold text-amber-600 mt-1">
              {{ draftCount() }}
            </div>
          </div>
          <div class="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 font-bold text-xs">
            ⏳
          </div>
        </div>

        <div class="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">IVA Fiscal Emitido (12%)</div>
            <div class="text-xl font-bold text-slate-900 mt-1 font-mono">
              Q{{ totalTaxGtq() | number:'1.2-2' }}
            </div>
          </div>
          <div class="w-9 h-9 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-600 font-bold text-xs">
            SAT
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
            placeholder="Buscar por código, UUID, NIT o cliente..."
            class="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2B7BFF]/20 focus:border-[#2B7BFF] bg-slate-50"
          />
          <svg class="w-4 h-4 text-slate-400 absolute left-2.5 top-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
          </svg>
        </div>

        <div class="flex items-center gap-2 w-full sm:w-auto">
          <select
            [(ngModel)]="statusFilter"
            (ngModelChange)="loadInvoices()"
            class="text-xs py-1.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2B7BFF]/20"
          >
            <option value="">Todos los Estados</option>
            <option value="certified">Certificada (SAT)</option>
            <option value="draft">Borrador</option>
            <option value="annulled">Anulada</option>
          </select>
          <select
            [(ngModel)]="dteTypeFilter"
            (ngModelChange)="loadInvoices()"
            class="text-xs py-1.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2B7BFF]/20"
          >
            <option value="">Todos los Tipos</option>
            <option value="FACT">FACT (Factura Estándar)</option>
            <option value="FCAM">FCAM (Factura Cambiaria)</option>
            <option value="FPEQ">FPEQ (Pequeño Contribuyente)</option>
            <option value="NCRE">NCRE (Nota de Crédito)</option>
          </select>
        </div>
      </div>

      <!-- Invoices Table -->
      <div class="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th class="py-3 px-4">Código / Tipo</th>
                <th class="py-3 px-4">Receptor Fiscal (Cliente)</th>
                <th class="py-3 px-4">Autorización SAT (UUID)</th>
                <th class="py-3 px-4">Fecha Emisión</th>
                <th class="py-3 px-4 text-right">IVA (12%)</th>
                <th class="py-3 px-4 text-right">Total</th>
                <th class="py-3 px-4 text-center">Estado SAT</th>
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
                      Cargando registros fiscales...
                    </div>
                  </td>
                </tr>
              } @else if (invoices().length === 0) {
                <tr>
                  <td colspan="8" class="text-center py-12 text-slate-400">
                    <p class="font-medium text-slate-600">No se encontraron facturas DTE</p>
                    <p class="text-[11px] mt-1">Crea una nueva factura directa o genera una a partir de una cotización aceptada.</p>
                  </td>
                </tr>
              } @else {
                @for (inv of invoices(); track inv.id) {
                  <tr class="hover:bg-slate-50/70 transition">
                    <td class="py-3.5 px-4 font-mono font-semibold text-slate-900">
                      <div class="flex items-center gap-1.5">
                        <span class="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                          {{ inv.dte_type }}
                        </span>
                        <span>{{ inv.internal_code }}</span>
                      </div>
                    </td>
                    <td class="py-3.5 px-4">
                      <div class="font-semibold text-slate-800">{{ inv.receiver_name }}</div>
                      <div class="text-[11px] text-slate-500 font-mono mt-0.5">
                        NIT: <strong>{{ inv.receiver_tax_id }}</strong>
                      </div>
                    </td>
                    <td class="py-3.5 px-4">
                      @if (inv.dte_uuid) {
                        <div class="font-mono text-[11px] text-emerald-700 font-semibold truncate max-w-[190px]" [title]="inv.dte_uuid">
                          {{ inv.dte_uuid }}
                        </div>
                        <div class="text-[10px] text-slate-400 font-mono">
                          Serie: {{ inv.dte_series }} &bull; No: {{ inv.dte_number }}
                        </div>
                      } @else {
                        <span class="text-[11px] text-amber-600 font-medium italic">Pendiente de firma SAT</span>
                      }
                    </td>
                    <td class="py-3.5 px-4 text-slate-600">
                      <div>{{ inv.issued_at | date:'dd/MM/yyyy' }}</div>
                      <div class="text-[10px] text-slate-400">{{ inv.issued_at | date:'HH:mm' }} hrs</div>
                    </td>
                    <td class="py-3.5 px-4 text-right font-mono text-slate-500">
                      Q{{ inv.tax_total | number:'1.2-2' }}
                    </td>
                    <td class="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      Q{{ inv.total | number:'1.2-2' }}
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      @switch (inv.status) {
                        @case ('certified') {
                          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            Certificada
                          </span>
                        }
                        @case ('draft') {
                          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                            Borrador
                          </span>
                        }
                        @case ('annulled') {
                          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                            Anulada
                          </span>
                        }
                      }
                    </td>
                    <td class="py-3.5 px-4 text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-1.5">
                        <button
                          (click)="viewInvoiceDetails(inv)"
                          title="Representación Gráfica DTE / PDF"
                          class="p-1.5 text-[#2B7BFF] hover:bg-[#EBF2FF] rounded-lg transition cursor-pointer"
                        >
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                          </svg>
                        </button>

                        @if (inv.status === 'draft') {
                          <button
                            (click)="certifyInvoice(inv)"
                            [disabled]="processingAction() === inv.id"
                            title="Certificar DTE ante SAT"
                            class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 shadow-xs disabled:opacity-50"
                          >
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            </svg>
                            Certificar
                          </button>
                        }

                        @if (inv.status === 'certified') {
                          <button
                            (click)="openAnnulModal(inv)"
                            title="Anular Factura ante SAT"
                            class="p-1.5 text-slate-400 hover:text-[#FF3347] hover:bg-[#FFF0F1] rounded-lg transition cursor-pointer"
                          >
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"></path>
                            </svg>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal: Crear Factura DTE Directa -->
      @if (showCreateModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div class="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 my-8 max-h-[90vh] flex flex-col">
            <div class="flex items-center justify-between pb-4 border-b border-slate-200 shrink-0">
              <div class="flex items-center gap-2">
                <img src="logo-symbol.svg" class="w-6 h-6 rounded-md" alt="Logo" />
                <h3 class="text-base font-bold text-slate-900">Emisión de Factura Electrónica SAT (DTE)</h3>
              </div>
              <button (click)="closeCreateModal()" class="text-slate-400 hover:text-slate-600 p-1 rounded-lg">✕</button>
            </div>

            <form [formGroup]="form" (ngSubmit)="onSubmitInvoice()" class="space-y-4 pt-4 overflow-y-auto flex-1 pr-1">
              <!-- General Info -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Código Interno *
                  </label>
                  <input
                    type="text"
                    formControlName="internal_code"
                    placeholder="FAC-2026-0001"
                    class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 font-mono focus:ring-2 focus:ring-[#2B7BFF]/20 focus:border-[#2B7BFF]"
                  />
                </div>

                <div>
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Tipo de DTE *
                  </label>
                  <select
                    formControlName="dte_type"
                    class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-[#2B7BFF]/20"
                  >
                    <option value="FACT">FACT - Factura Estándar</option>
                    <option value="FCAM">FCAM - Factura Cambiaria (Crédito)</option>
                    <option value="FPEQ">FPEQ - Pequeño Contribuyente</option>
                  </select>
                </div>

                <div>
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Cliente Registrado
                  </label>
                  <select
                    formControlName="customer_id"
                    (change)="onCustomerSelected()"
                    class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-[#2B7BFF]/20"
                  >
                    <option value="">Seleccionar cliente...</option>
                    @for (c of customers(); track c.id) {
                      <option [value]="c.id">{{ c.name }} (NIT: {{ c.tax_id || 'CF' }})</option>
                    }
                  </select>
                </div>
              </div>

              <!-- Receiver Fiscal Details -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    NIT del Receptor *
                  </label>
                  <input
                    type="text"
                    formControlName="receiver_tax_id"
                    placeholder="NIT o CF"
                    class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 font-mono bg-white focus:ring-2 focus:ring-[#2B7BFF]/20"
                  />
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Razón Social / Nombre del Receptor *
                  </label>
                  <input
                    type="text"
                    formControlName="receiver_name"
                    placeholder="Nombre completo o Consumidor Final"
                    class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-[#2B7BFF]/20"
                  />
                </div>
              </div>

              <!-- Line Items Dynamic Table -->
              <div class="pt-2">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Líneas de Detalle Tributario
                  </span>
                  <button
                    type="button"
                    (click)="addItem()"
                    class="text-xs font-semibold text-[#2B7BFF] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    + Agregar Item
                  </button>
                </div>

                <div class="border border-slate-200 rounded-xl overflow-hidden">
                  <table class="w-full text-left border-collapse">
                    <thead>
                      <tr class="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <th class="p-2.5">Tipo</th>
                        <th class="p-2.5">Descripción del Bien o Servicio</th>
                        <th class="p-2.5 w-20 text-right">Cant.</th>
                        <th class="p-2.5 w-28 text-right">Precio Unit.</th>
                        <th class="p-2.5 w-20 text-right">IVA %</th>
                        <th class="p-2.5 w-28 text-right">Total Línea</th>
                        <th class="p-2.5 w-10 text-center"></th>
                      </tr>
                    </thead>
                    <tbody formArrayName="items" class="divide-y divide-slate-100 text-xs">
                      @for (item of itemsArray.controls; track $index; let i = $index) {
                        <tr [formGroupName]="i" class="hover:bg-slate-50/50">
                          <td class="p-2 w-24">
                            <select formControlName="item_type" class="w-full px-2 py-1 border border-slate-200 rounded text-xs">
                              <option value="bien">Bien</option>
                              <option value="servicio">Servicio</option>
                            </select>
                          </td>
                          <td class="p-2">
                            <input
                              type="text"
                              formControlName="description"
                              placeholder="Descripción del concepto..."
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

                <!-- Totals Breakdown -->
                <div class="mt-4 flex justify-end">
                  <div class="w-72 bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                    <div class="flex justify-between text-slate-600">
                      <span>Subtotal Base:</span>
                      <span class="font-mono">Q{{ calculatedSubtotal() | number:'1.2-2' }}</span>
                    </div>
                    <div class="flex justify-between text-slate-600">
                      <span>IVA SAT (12%):</span>
                      <span class="font-mono text-emerald-600">Q{{ calculatedTax() | number:'1.2-2' }}</span>
                    </div>
                    <div class="flex justify-between text-slate-900 font-bold pt-1.5 border-t border-slate-200 text-sm">
                      <span>Gran Total DTE:</span>
                      <span class="font-mono text-[#2B7BFF]">
                        Q{{ calculatedTotal() | number:'1.2-2' }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  (click)="closeCreateModal()"
                  class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="form.invalid || saving()"
                  class="px-5 py-2 text-xs font-semibold text-white bg-[#2B7BFF] hover:bg-[#0F5BE6] disabled:opacity-50 rounded-lg transition shadow-xs cursor-pointer"
                >
                  {{ saving() ? 'Guardando DTE...' : 'Crear Factura Borrador' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Modal: Representación Gráfica DTE / PDF Oficial SAT -->
      @if (selectedInvoiceForView()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
          <div class="bg-white rounded-2xl max-w-3xl w-full p-8 shadow-2xl border border-slate-200 my-8 overflow-y-auto max-h-[95vh] print:border-none print:shadow-none print:max-w-none print:m-0 print:p-0">
            <!-- Modal Actions -->
            <div class="flex items-center justify-between pb-6 border-b border-slate-200 print:hidden">
              <div class="flex items-center gap-2">
                <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Documento Tributario Electrónico</span>
                <span class="font-mono font-bold text-slate-900 text-sm">{{ selectedInvoiceForView()?.internal_code }}</span>
              </div>
              <div class="flex items-center gap-2">
                <button
                  (click)="printInvoice()"
                  class="px-3 py-1.5 bg-[#2B7BFF] hover:bg-[#0F5BE6] text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path>
                  </svg>
                  Imprimir DTE / PDF
                </button>
                <button (click)="closeViewModal()" class="p-1.5 text-slate-400 hover:text-slate-600">✕</button>
              </div>
            </div>

            <!-- Official SAT DTE Layout -->
            <div class="pt-6 space-y-6">
              <!-- SAT Certificate Header Box -->
              <div class="border-2 border-slate-900 rounded-xl p-4 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start gap-4">
                <div class="space-y-1">
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-black uppercase text-slate-900 tracking-wider">DOCUMENTO TRIBUTARIO ELECTRÓNICO</span>
                    <span class="px-2 py-0.2 rounded text-[10px] font-mono font-bold bg-slate-900 text-white">
                      {{ selectedInvoiceForView()?.dte_type }}
                    </span>
                  </div>
                  <div class="text-[11px] text-slate-600">
                    Número de Autorización:
                    <strong class="font-mono text-slate-900 block mt-0.5 text-xs">
                      {{ selectedInvoiceForView()?.dte_uuid || 'DOCUMENTO NO CERTIFICADO AÚN' }}
                    </strong>
                  </div>
                  <div class="text-[11px] text-slate-600 font-mono">
                    Serie: <strong>{{ selectedInvoiceForView()?.dte_series || '-' }}</strong> &bull;
                    Número DTE: <strong>{{ selectedInvoiceForView()?.dte_number || '-' }}</strong>
                  </div>
                </div>

                <div class="text-right shrink-0">
                  <div class="text-[10px] uppercase font-bold text-slate-500">Fecha y Hora de Certificación</div>
                  <div class="text-xs font-mono font-semibold text-slate-900">
                    {{ selectedInvoiceForView()?.certified_at ? (selectedInvoiceForView()?.certified_at | date:'dd/MM/yyyy HH:mm:ss') : 'En Proceso' }}
                  </div>
                  <div class="text-[10px] text-emerald-600 font-bold mt-1">CERTIFICADOR: SAT GUATEMALA</div>
                </div>
              </div>

              <!-- Issuer & Receiver Grid -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="p-3.5 border border-slate-200 rounded-xl bg-white space-y-1">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Datos del Emisor</div>
                  <div class="text-xs font-bold text-slate-900">{{ tenantService.currentTenant()?.commercial_name }}</div>
                  <div class="text-[11px] text-slate-600 font-mono">NIT: {{ tenantService.currentTenant()?.tax_id || '10293847-5' }}</div>
                  <div class="text-[11px] text-slate-500">Afiliación: Régimen General de IVA (12%)</div>
                </div>

                <div class="p-3.5 border border-slate-200 rounded-xl bg-white space-y-1">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Datos del Receptor</div>
                  <div class="text-xs font-bold text-slate-900">{{ selectedInvoiceForView()?.receiver_name }}</div>
                  <div class="text-[11px] text-slate-600 font-mono">NIT: {{ selectedInvoiceForView()?.receiver_tax_id }}</div>
                  <div class="text-[11px] text-slate-500">{{ selectedInvoiceForView()?.receiver_address || 'Ciudad de Guatemala' }}</div>
                </div>
              </div>

              <!-- Items Table -->
              <table class="w-full text-left border-collapse border border-slate-200 rounded-lg overflow-hidden text-xs">
                <thead>
                  <tr class="bg-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200">
                    <th class="p-3">Descripción</th>
                    <th class="p-3 text-right">Cant.</th>
                    <th class="p-3 text-right">Precio Unit.</th>
                    <th class="p-3 text-right">IVA (12%)</th>
                    <th class="p-3 text-right">Monto Total</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (item of selectedInvoiceForView()?.items; track item.id || $index) {
                    <tr>
                      <td class="p-3 font-medium text-slate-800">{{ item.description }}</td>
                      <td class="p-3 text-right font-mono">{{ item.quantity }}</td>
                      <td class="p-3 text-right font-mono">Q{{ item.unit_price | number:'1.2-2' }}</td>
                      <td class="p-3 text-right font-mono text-slate-500">Q{{ item.tax_amount | number:'1.2-2' }}</td>
                      <td class="p-3 text-right font-mono font-semibold text-slate-900">
                        Q{{ item.line_total | number:'1.2-2' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>

              <!-- Totals Breakdown -->
              <div class="flex justify-end">
                <div class="w-64 space-y-1.5 text-xs text-slate-600">
                  <div class="flex justify-between">
                    <span>Subtotal Base:</span>
                    <span class="font-mono text-slate-800">Q{{ selectedInvoiceForView()?.subtotal | number:'1.2-2' }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span>Total IVA (12%):</span>
                    <span class="font-mono text-slate-800">Q{{ selectedInvoiceForView()?.tax_total | number:'1.2-2' }}</span>
                  </div>
                  <div class="flex justify-between font-bold text-slate-900 text-sm pt-2 border-t border-slate-200">
                    <span>Gran Total:</span>
                    <span class="font-mono text-[#2B7BFF]">Q{{ selectedInvoiceForView()?.total | number:'1.2-2' }}</span>
                  </div>
                </div>
              </div>

              <!-- Footer SAT Legend -->
              <div class="pt-4 border-t border-slate-200 text-center text-[10px] text-slate-400 font-mono">
                Sujeto a pagos trimestrales ISR &bull; Documento Tributario Electrónico emitido de conformidad con el Régimen FEL de la SAT Guatemala.
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Modal: Anulación de DTE -->
      @if (invoiceToAnnul()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 class="text-sm font-bold text-slate-900 mb-2">Anular Documento Tributario ante SAT</h3>
            <p class="text-xs text-slate-500 mb-4">
              Estás por anular la factura <strong class="font-mono text-slate-800">{{ invoiceToAnnul()?.internal_code }}</strong> (UUID: {{ invoiceToAnnul()?.dte_uuid }}). Ingresa el motivo oficial para la SAT.
            </p>

            <textarea
              [(ngModel)]="annulmentReason"
              rows="3"
              placeholder="p. ej. Error en NIT del receptor o cancelación de la venta..."
              class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#FF3347]/20 focus:border-[#FF3347]"
            ></textarea>

            <div class="flex justify-end gap-3 mt-4">
              <button
                (click)="invoiceToAnnul.set(null)"
                class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
              >
                Volver
              </button>
              <button
                (click)="confirmAnnulment()"
                [disabled]="!annulmentReason || processingAction() !== null"
                class="px-4 py-2 text-xs font-semibold text-white bg-[#FF3347] hover:bg-[#E0142C] disabled:opacity-50 rounded-lg transition shadow-xs cursor-pointer"
              >
                Confirmar Anulación SAT
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class InvoicesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly invoiceService = inject(InvoiceService);
  private readonly customerService = inject(CustomerService);
  readonly tenantService = inject(TenantService);

  readonly invoices = signal<Invoice[]>([]);
  readonly customers = signal<Customer[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly processingAction = signal<string | null>(null);

  readonly showCreateModal = signal(false);
  readonly selectedInvoiceForView = signal<Invoice | null>(null);
  readonly invoiceToAnnul = signal<Invoice | null>(null);

  searchQuery = '';
  statusFilter = '';
  dteTypeFilter = '';
  annulmentReason = '';

  readonly form: FormGroup = this.fb.group({
    internal_code: ['', [Validators.required]],
    dte_type: ['FACT', [Validators.required]],
    customer_id: ['', [Validators.required]],
    receiver_tax_id: ['CF', [Validators.required]],
    receiver_name: ['Consumidor Final', [Validators.required]],
    currency: ['GTQ', [Validators.required]],
    items: this.fb.array([]),
  });

  get itemsArray(): FormArray {
    return this.form.get('items') as FormArray;
  }

  // KPIs
  readonly totalCertifiedGtq = computed(() =>
    this.invoices()
      .filter((i) => i.status === 'certified')
      .reduce((sum, i) => sum + Number(i.total || 0), 0)
  );

  readonly certifiedCount = computed(() =>
    this.invoices().filter((i) => i.status === 'certified').length
  );

  readonly draftCount = computed(() =>
    this.invoices().filter((i) => i.status === 'draft').length
  );

  readonly totalTaxGtq = computed(() =>
    this.invoices()
      .filter((i) => i.status === 'certified')
      .reduce((sum, i) => sum + Number(i.tax_total || 0), 0)
  );

  ngOnInit(): void {
    this.loadInvoices();
    this.loadCustomers();
  }

  loadInvoices(): void {
    this.loading.set(true);
    this.invoiceService
      .getInvoices({
        status: this.statusFilter || undefined,
        dte_type: this.dteTypeFilter || undefined,
        search: this.searchQuery || undefined,
      })
      .subscribe({
        next: (res) => {
          this.invoices.set(res.data);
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

  onSearchChange(): void {
    this.loadInvoices();
  }

  openCreateModal(): void {
    this.form.reset({
      internal_code: `FAC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`,
      dte_type: 'FACT',
      customer_id: '',
      receiver_tax_id: 'CF',
      receiver_name: 'Consumidor Final',
      currency: 'GTQ',
    });

    this.itemsArray.clear();
    this.addItem('bien', 'Producto / Servicio Mercantil', 1, 100, 12);
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  onCustomerSelected(): void {
    const custId = this.form.get('customer_id')?.value;
    const cust = this.customers().find((c) => c.id === custId);
    if (cust) {
      this.form.patchValue({
        receiver_tax_id: cust.tax_id || 'CF',
        receiver_name: cust.name,
      });
    }
  }

  addItem(item_type: 'bien' | 'servicio' = 'bien', description = '', quantity = 1, unit_price = 0, tax_rate = 12): void {
    this.itemsArray.push(
      this.fb.group({
        item_type: [item_type, Validators.required],
        description: [description, Validators.required],
        quantity: [quantity, [Validators.required, Validators.min(0.01)]],
        unit_price: [unit_price, [Validators.required, Validators.min(0)]],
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
    const tax = raw * ((Number(row.tax_rate) || 12) / 100);
    return raw + tax;
  }

  calculatedSubtotal(): number {
    return this.itemsArray.controls.reduce((sum, ctrl) => {
      const v = ctrl.value;
      return sum + (Number(v.quantity) || 0) * (Number(v.unit_price) || 0);
    }, 0);
  }

  calculatedTax(): number {
    return this.itemsArray.controls.reduce((sum, ctrl) => {
      const v = ctrl.value;
      const raw = (Number(v.quantity) || 0) * (Number(v.unit_price) || 0);
      return sum + raw * ((Number(v.tax_rate) || 12) / 100);
    }, 0);
  }

  calculatedTotal(): number {
    return this.calculatedSubtotal() + this.calculatedTax();
  }

  onSubmitInvoice(): void {
    if (this.form.invalid) return;
    this.saving.set(true);

    const val = this.form.getRawValue();
    this.invoiceService.createInvoice(val).subscribe({
      next: () => {
        this.saving.set(false);
        this.closeCreateModal();
        this.loadInvoices();
      },
      error: () => this.saving.set(false),
    });
  }

  certifyInvoice(inv: Invoice): void {
    if (confirm(`¿Certificar la factura ${inv.internal_code} ante la SAT? Esta acción generará el Número de Autorización oficial e inscribirá el DTE.`)) {
      this.processingAction.set(inv.id);
      this.invoiceService.certifyInvoice(inv.id).subscribe({
        next: () => {
          this.processingAction.set(null);
          this.loadInvoices();
        },
        error: () => this.processingAction.set(null),
      });
    }
  }

  openAnnulModal(inv: Invoice): void {
    this.annulmentReason = '';
    this.invoiceToAnnul.set(inv);
  }

  confirmAnnulment(): void {
    const inv = this.invoiceToAnnul();
    if (!inv || !this.annulmentReason) return;

    this.processingAction.set(inv.id);
    this.invoiceService.annulInvoice(inv.id, this.annulmentReason).subscribe({
      next: () => {
        this.processingAction.set(null);
        this.invoiceToAnnul.set(null);
        this.loadInvoices();
      },
      error: () => this.processingAction.set(null),
    });
  }

  viewInvoiceDetails(inv: Invoice): void {
    this.invoiceService.getInvoice(inv.id).subscribe({
      next: (res) => this.selectedInvoiceForView.set(res.data),
    });
  }

  closeViewModal(): void {
    this.selectedInvoiceForView.set(null);
  }

  printInvoice(): void {
    window.print();
  }
}
