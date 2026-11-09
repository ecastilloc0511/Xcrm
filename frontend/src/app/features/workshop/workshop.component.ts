import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { WorkshopService } from '../../core/services/workshop.service';
import { CustomerService } from '../../core/services/customer.service';
import { TenantService } from '../../core/services/tenant.service';
import {
  WorkshopOrder,
  WorkshopAsset,
  WorkshopStatus,
} from '../../core/models/workshop.model';
import { Customer } from '../../core/models/customer.model';
import { Branch } from '../../core/models/tenant.model';
import { ApiResponse } from '../../core/models/api-response.model';

@Component({
  selector: 'app-workshop',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 space-y-6 max-w-7xl mx-auto">
      <!-- Header -->
      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#0A1024] p-6 rounded-2xl border border-[#172347] shadow-lg">
        <div class="flex items-center gap-3">
          <div class="p-2.5 bg-[#2B7BFF]/10 text-[#2B7BFF] rounded-xl border border-[#2B7BFF]/20">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
            </svg>
          </div>
          <div>
            <h1 class="text-xl font-bold text-white tracking-tight">Taller Mecánico & Reparaciones</h1>
            <p class="text-xs text-[#8C9BBF]">Órdenes de trabajo (OT), control de activos, diagnóstico técnico, presupuesto de mano de obra y repuestos.</p>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <button
            (click)="showNewAssetModal.set(true)"
            class="px-3.5 py-2 bg-[#131B36] hover:bg-[#1C264D] text-white border border-[#1E2B52] rounded-xl text-xs font-semibold flex items-center gap-2 transition"
          >
            <svg class="w-4 h-4 text-[#38BDF8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
            </svg>
            <span>Registrar Activo / Vehículo</span>
          </button>

          <button
            (click)="openNewOrderModal()"
            class="px-4 py-2 bg-[#2B7BFF] hover:bg-blue-600 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md transition"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
            <span>Nueva Orden de Trabajo (OT)</span>
          </button>
        </div>
      </div>

      <!-- Pipeline Filters -->
      <div class="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          (click)="selectedStatus.set('all')"
          [class.bg-[#2B7BFF]]="selectedStatus() === 'all'"
          [class.text-white]="selectedStatus() === 'all'"
          [class.bg-[#0A1024]]="selectedStatus() !== 'all'"
          [class.text-[#8C9BBF]]="selectedStatus() !== 'all'"
          class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#172347] transition hover:border-[#2B7BFF]"
        >
          Todas las OTs ({{ orders().length }})
        </button>
        <button
          (click)="selectedStatus.set('reception')"
          [class.bg-[#2B7BFF]]="selectedStatus() === 'reception'"
          [class.text-white]="selectedStatus() === 'reception'"
          [class.bg-[#0A1024]]="selectedStatus() !== 'reception'"
          [class.text-[#8C9BBF]]="selectedStatus() !== 'reception'"
          class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#172347] transition hover:border-[#2B7BFF]"
        >
          Recepción ({{ countByStatus('reception') }})
        </button>
        <button
          (click)="selectedStatus.set('diagnosing')"
          [class.bg-[#2B7BFF]]="selectedStatus() === 'diagnosing'"
          [class.text-white]="selectedStatus() === 'diagnosing'"
          [class.bg-[#0A1024]]="selectedStatus() !== 'diagnosing'"
          [class.text-[#8C9BBF]]="selectedStatus() !== 'diagnosing'"
          class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#172347] transition hover:border-[#2B7BFF]"
        >
          Diagnóstico ({{ countByStatus('diagnosing') }})
        </button>
        <button
          (click)="selectedStatus.set('in_progress')"
          [class.bg-[#2B7BFF]]="selectedStatus() === 'in_progress'"
          [class.text-white]="selectedStatus() === 'in_progress'"
          [class.bg-[#0A1024]]="selectedStatus() !== 'in_progress'"
          [class.text-[#8C9BBF]]="selectedStatus() !== 'in_progress'"
          class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#172347] transition hover:border-[#2B7BFF]"
        >
          En Reparación ({{ countByStatus('in_progress') }})
        </button>
        <button
          (click)="selectedStatus.set('ready')"
          [class.bg-[#2B7BFF]]="selectedStatus() === 'ready'"
          [class.text-white]="selectedStatus() === 'ready'"
          [class.bg-[#0A1024]]="selectedStatus() !== 'ready'"
          [class.text-[#8C9BBF]]="selectedStatus() !== 'ready'"
          class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#172347] transition hover:border-[#2B7BFF]"
        >
          Listo para Entrega ({{ countByStatus('ready') }})
        </button>
        <button
          (click)="selectedStatus.set('delivered')"
          [class.bg-[#2B7BFF]]="selectedStatus() === 'delivered'"
          [class.text-white]="selectedStatus() === 'delivered'"
          [class.bg-[#0A1024]]="selectedStatus() !== 'delivered'"
          [class.text-[#8C9BBF]]="selectedStatus() !== 'delivered'"
          class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#172347] transition hover:border-[#2B7BFF]"
        >
          Entregados ({{ countByStatus('delivered') }})
        </button>
      </div>

      <!-- Orders Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        @for (order of filteredOrders(); track order.id) {
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl p-5 shadow-lg flex flex-col justify-between hover:border-[#2B7BFF]/50 transition">
            <div>
              <!-- Top: Number and Status Badge -->
              <div class="flex justify-between items-start pb-3 border-b border-[#172347]">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-black text-white font-mono">{{ order.order_number }}</span>
                    <span
                      [class.bg-slate-800]="order.status === 'reception'"
                      [class.text-slate-300]="order.status === 'reception'"
                      [class.bg-amber-950/60]="order.status === 'diagnosing'"
                      [class.text-amber-400]="order.status === 'diagnosing'"
                      [class.bg-blue-950/60]="order.status === 'in_progress'"
                      [class.text-blue-400]="order.status === 'in_progress'"
                      [class.bg-emerald-950/60]="order.status === 'ready'"
                      [class.text-emerald-400]="order.status === 'ready'"
                      [class.bg-purple-950/60]="order.status === 'delivered'"
                      [class.text-purple-300]="order.status === 'delivered'"
                      class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/10"
                    >
                      {{ statusLabel(order.status) }}
                    </span>
                  </div>
                  <span class="text-[11px] text-[#8C9BBF] block mt-0.5">Ingreso: {{ order.received_at | date:'dd/MM/yyyy HH:mm' }}</span>
                </div>
                <div class="text-right">
                  <span class="text-sm font-black text-emerald-400 font-mono">
                    {{ currency() }} {{ order.total_amount | number:'1.2-2' }}
                  </span>
                  <span class="text-[9px] text-[#8C9BBF] block">IVA 12% incluido</span>
                </div>
              </div>

              <!-- Asset / Vehicle Card -->
              <div class="mt-3 p-3 bg-[#131B36] rounded-xl border border-[#1E2B52]">
                <div class="flex justify-between items-start">
                  <div>
                    <h4 class="text-xs font-bold text-white">
                      {{ order.asset?.brand }} {{ order.asset?.model }} {{ order.asset?.year ? '(' + order.asset?.year + ')' : '' }}
                    </h4>
                    <span class="text-[11px] font-mono font-bold text-[#38BDF8] block mt-0.5">
                      Identificador / Placa: {{ order.asset?.identifier }}
                    </span>
                  </div>
                  @if (order.entry_mileage) {
                    <span class="text-[10px] bg-[#0A1024] text-[#8C9BBF] px-2 py-0.5 rounded font-mono">
                      {{ order.entry_mileage | number:'1.0-0' }} km
                    </span>
                  }
                </div>
                <p class="text-[11px] text-[#8C9BBF] mt-1.5">
                  <span class="font-semibold text-slate-300">Cliente:</span> {{ order.customer_name }}
                </p>
              </div>

              <!-- Customer Complaint & Diagnostic -->
              <div class="mt-3 space-y-2 text-xs">
                <div class="p-2.5 bg-[#070B1A] rounded-xl border border-[#172347]">
                  <span class="text-[10px] font-bold uppercase tracking-wider text-amber-400 block mb-0.5">Motivo / Falla Reportada</span>
                  <p class="text-[#B8C2DA] text-xs line-clamp-2">{{ order.customer_complaint }}</p>
                </div>
                @if (order.diagnostic) {
                  <div class="p-2.5 bg-[#070B1A] rounded-xl border border-[#172347]">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-0.5">Diagnóstico Técnico</span>
                    <p class="text-[#B8C2DA] text-xs line-clamp-2">{{ order.diagnostic }}</p>
                  </div>
                }
              </div>

              <!-- Financial Breakdown -->
              <div class="mt-3 pt-2.5 border-t border-[#172347] flex justify-between text-[11px] text-[#8C9BBF]">
                <span>Mano de obra: {{ currency() }} {{ order.labor_total | number:'1.2-2' }}</span>
                <span>Repuestos: {{ currency() }} {{ order.parts_total | number:'1.2-2' }}</span>
              </div>
            </div>

            <!-- Card Actions -->
            <div class="mt-4 pt-3 border-t border-[#172347] flex gap-2">
              <button
                (click)="openOrderDetail(order)"
                class="flex-1 px-3 py-1.5 bg-[#131B36] hover:bg-[#1C264D] text-white rounded-lg text-xs font-semibold text-center transition"
              >
                Presupuesto & Detalle
              </button>

              <!-- Quick Next Status Button -->
              @if (order.status === 'reception') {
                <button
                  (click)="advanceStatus(order, 'diagnosing')"
                  class="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg text-xs font-bold transition"
                >
                  Diagnosticar
                </button>
              } @else if (order.status === 'diagnosing') {
                <button
                  (click)="advanceStatus(order, 'in_progress')"
                  class="px-3 py-1.5 bg-[#2B7BFF] hover:bg-blue-600 text-white rounded-lg text-xs font-bold transition"
                >
                  Iniciar Trabajo
                </button>
              } @else if (order.status === 'in_progress') {
                <button
                  (click)="advanceStatus(order, 'ready')"
                  class="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded-lg text-xs font-bold transition"
                >
                  Marcar Listo
                </button>
              } @else if (order.status === 'ready') {
                <button
                  (click)="advanceStatus(order, 'delivered')"
                  class="px-3 py-1.5 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-xs font-bold transition"
                >
                  Entregar
                </button>
              }
            </div>
          </div>
        }
        @if (filteredOrders().length === 0) {
          <div class="col-span-full py-16 text-center bg-[#0A1024] rounded-2xl border border-[#172347]">
            <svg class="w-12 h-12 text-[#2E3C66] mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
            </svg>
            <h3 class="text-base font-bold text-white">Sin órdenes de trabajo en este estado</h3>
            <p class="text-xs text-[#8C9BBF] mt-1">Crea una nueva orden de servicio usando el botón superior.</p>
          </div>
        }
      </div>

      <!-- MODAL 1: NUEVA ORDEN DE TRABAJO (CHECK-IN) -->
      @if (showNewOrderModal()) {
        <div class="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div class="flex justify-between items-center pb-4 border-b border-[#172347]">
              <div>
                <h3 class="text-base font-bold text-white">Check-in de Orden de Trabajo</h3>
                <span class="text-xs text-[#8C9BBF]">Recepción de vehículo o equipo en taller</span>
              </div>
              <button (click)="showNewOrderModal.set(false)" class="text-[#8C9BBF] hover:text-white">✕</button>
            </div>

            <div class="mt-4 space-y-4 text-xs">
              <!-- Customer Selector -->
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Cliente</label>
                <select
                  [(ngModel)]="newOrderCustomerId"
                  (ngModelChange)="onCustomerChange($event)"
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                >
                  <option value="">-- Seleccionar Cliente --</option>
                  @for (c of customers(); track c.id) {
                    <option [value]="c.id">{{ c.name }} (NIT: {{ c.tax_id || 'C/F' }})</option>
                  }
                </select>
              </div>

              <!-- Asset Selector -->
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Vehículo / Equipo del Cliente</label>
                <select
                  [(ngModel)]="newOrderAssetId"
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                >
                  <option [value]="null">-- Seleccionar Activo Registrado --</option>
                  @for (a of customerAssets(); track a.id) {
                    <option [value]="a.id">{{ a.brand }} {{ a.model }} - Identificador: {{ a.identifier }}</option>
                  }
                </select>
                @if (customerAssets().length === 0 && newOrderCustomerId) {
                  <span class="text-[11px] text-amber-400 mt-1 block">
                    El cliente no tiene vehículos/equipos registrados. Registra uno primero con el botón "+ Registrar Activo".
                  </span>
                }
              </div>

              <!-- Mileage & Fuel -->
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-[#8C9BBF] mb-1">Kilometraje / Horas de Uso</label>
                  <input
                    type="number"
                    min="0"
                    [(ngModel)]="newOrderMileage"
                    placeholder="Ej: 45000"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>
                <div>
                  <label class="block font-semibold text-[#8C9BBF] mb-1">Nivel de Combustible / Carga</label>
                  <select
                    [(ngModel)]="newOrderFuel"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                  >
                    <option value="Reserva">Reserva</option>
                    <option value="1/4 Tanque">1/4 Tanque</option>
                    <option value="1/2 Tanque">1/2 Tanque</option>
                    <option value="3/4 Tanque">3/4 Tanque</option>
                    <option value="Tanque Lleno">Tanque Lleno</option>
                    <option value="N/A">N/A (Dispositivo)</option>
                  </select>
                </div>
              </div>

              <!-- Complaint -->
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Motivo de Ingreso / Falla Reportada por el Cliente *</label>
                <textarea
                  [(ngModel)]="newOrderComplaint"
                  rows="3"
                  placeholder="Describa detalladamente el síntoma reportado por el cliente..."
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                ></textarea>
              </div>

              <!-- Initial Diagnostic -->
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Diagnóstico Inicial de Recepción</label>
                <textarea
                  [(ngModel)]="newOrderDiagnostic"
                  rows="2"
                  placeholder="Inspección visual inicial en rampa o recepción..."
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                ></textarea>
              </div>

              <div class="pt-3 flex justify-end gap-2">
                <button
                  (click)="showNewOrderModal.set(false)"
                  class="px-4 py-2 bg-[#131B36] text-slate-300 rounded-xl font-semibold"
                >
                  Cancelar
                </button>
                <button
                  (click)="saveNewOrder()"
                  [disabled]="!newOrderCustomerId || !newOrderAssetId || !newOrderComplaint.trim()"
                  class="px-5 py-2 bg-[#2B7BFF] hover:bg-blue-600 disabled:opacity-50 text-white rounded-xl font-semibold"
                >
                  Crear Orden de Servicio
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 2: NUEVO ACTIVO / VEHICULO -->
      @if (showNewAssetModal()) {
        <div class="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div class="flex justify-between items-center pb-3 border-b border-[#172347]">
              <div>
                <h3 class="text-base font-bold text-white">Registrar Activo / Vehículo</h3>
                <span class="text-xs text-[#8C9BBF]">Ficha técnica del equipo o automóvil del cliente</span>
              </div>
              <button (click)="showNewAssetModal.set(false)" class="text-[#8C9BBF] hover:text-white">✕</button>
            </div>

            <div class="mt-4 space-y-3 text-xs">
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Cliente Propietario</label>
                <select
                  [(ngModel)]="newAssetCustomerId"
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                >
                  <option value="">-- Seleccionar Cliente --</option>
                  @for (c of customers(); track c.id) {
                    <option [value]="c.id">{{ c.name }}</option>
                  }
                </select>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="block font-semibold text-[#8C9BBF] mb-1">Tipo de Activo</label>
                  <select
                    [(ngModel)]="newAssetType"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                  >
                    <option value="vehicle">Vehículo / Auto</option>
                    <option value="machinery">Maquinaria Pesada</option>
                    <option value="electronic">Dispositivo Electrónico</option>
                    <option value="appliance">Electrodoméstico</option>
                  </select>
                </div>
                <div>
                  <label class="block font-semibold text-[#8C9BBF] mb-1">Año</label>
                  <input
                    type="number"
                    min="1950"
                    max="2050"
                    [(ngModel)]="newAssetYear"
                    placeholder="2023"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="block font-semibold text-[#8C9BBF] mb-1">Marca</label>
                  <input
                    type="text"
                    [(ngModel)]="newAssetBrand"
                    placeholder="Ej: Toyota, Honda, Apple"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>
                <div>
                  <label class="block font-semibold text-[#8C9BBF] mb-1">Modelo</label>
                  <input
                    type="text"
                    [(ngModel)]="newAssetModel"
                    placeholder="Ej: Hilux, Civic, MacBook"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="block font-semibold text-[#8C9BBF] mb-1">Identificador / Placa / Serie *</label>
                  <input
                    type="text"
                    [(ngModel)]="newAssetIdentifier"
                    placeholder="Ej: P-123ABC o VIN"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white font-mono outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>
                <div>
                  <label class="block font-semibold text-[#8C9BBF] mb-1">Color</label>
                  <input
                    type="text"
                    [(ngModel)]="newAssetColor"
                    placeholder="Gris, Blanco, etc."
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>
              </div>

              <div class="pt-3 flex justify-end gap-2">
                <button
                  (click)="showNewAssetModal.set(false)"
                  class="px-4 py-2 bg-[#131B36] text-slate-300 rounded-xl font-semibold"
                >
                  Cancelar
                </button>
                <button
                  (click)="saveNewAsset()"
                  [disabled]="!newAssetCustomerId || !newAssetBrand.trim() || !newAssetIdentifier.trim()"
                  class="px-5 py-2 bg-[#2B7BFF] hover:bg-blue-600 disabled:opacity-50 text-white rounded-xl font-semibold"
                >
                  Guardar Activo
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 3: DETALLE, DIAGNOSTICO Y PRESUPUESTO DE LA OT -->
      @if (showDetailModal()) {
        <div class="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] flex flex-col">
            <div class="flex justify-between items-center pb-4 border-b border-[#172347]">
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="text-base font-bold text-white font-mono">{{ activeOrder()?.order_number }}</h3>
                  <span class="text-xs px-2 py-0.5 rounded-full bg-[#131B36] text-[#38BDF8] font-bold">
                    {{ statusLabel(activeOrder()?.status || 'reception') }}
                  </span>
                </div>
                <span class="text-xs text-[#8C9BBF]">
                  {{ activeOrder()?.asset?.brand }} {{ activeOrder()?.asset?.model }} • Placa: {{ activeOrder()?.asset?.identifier }}
                </span>
              </div>
              <button (click)="showDetailModal.set(false)" class="text-[#8C9BBF] hover:text-white">✕</button>
            </div>

            <!-- Content -->
            <div class="flex-1 overflow-y-auto py-4 space-y-4 text-xs">
              <!-- Item list -->
              <div>
                <h4 class="font-bold text-[#8C9BBF] uppercase tracking-wider mb-2">Presupuesto: Mano de Obra & Repuestos</h4>
                <div class="space-y-2">
                  @for (item of activeOrder()?.items; track item.id) {
                    <div class="p-3 bg-[#131B36] border border-[#1E2B52] rounded-xl flex justify-between items-center">
                      <div>
                        <div class="flex items-center gap-2">
                          <span
                            [class.bg-blue-500/20]="item.type === 'labor'"
                            [class.text-blue-400]="item.type === 'labor'"
                            [class.bg-amber-500/20]="item.type === 'part'"
                            [class.text-amber-400]="item.type === 'part'"
                            class="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                          >
                            {{ item.type === 'labor' ? 'Mano de Obra' : 'Repuesto' }}
                          </span>
                          <span class="font-bold text-white">{{ item.quantity }}x {{ item.description }}</span>
                        </div>
                      </div>
                      <span class="font-mono font-bold text-white">
                        {{ currency() }} {{ item.subtotal | number:'1.2-2' }}
                      </span>
                    </div>
                  }
                  @if (!activeOrder()?.items || activeOrder()?.items?.length === 0) {
                    <div class="p-4 bg-[#131B36]/50 rounded-xl text-center text-[#8C9BBF]">
                      No hay repuestos ni mano de obra cargados todavía a esta orden.
                    </div>
                  }
                </div>
              </div>

              <!-- Add Item Form -->
              <div class="p-4 bg-[#070B1A] border border-[#172347] rounded-xl space-y-2">
                <h5 class="font-bold text-[#2B7BFF] uppercase tracking-wider">+ Agregar Mano de Obra o Repuesto</h5>
                <div class="grid grid-cols-4 gap-2">
                  <div>
                    <select
                      [(ngModel)]="newItemType"
                      class="w-full bg-[#131B36] border border-[#1E2B52] rounded-lg px-2 py-1.5 text-white outline-hidden focus:border-[#2B7BFF]"
                    >
                      <option value="labor">Mano de Obra</option>
                      <option value="part">Repuesto</option>
                    </select>
                  </div>
                  <div class="col-span-2">
                    <input
                      type="text"
                      placeholder="Descripción de la tarea o repuesto"
                      [(ngModel)]="newItemDescription"
                      class="w-full bg-[#131B36] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-white outline-hidden focus:border-[#2B7BFF]"
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      placeholder="Precio"
                      min="0"
                      [(ngModel)]="newItemPrice"
                      class="w-full bg-[#131B36] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-white outline-hidden focus:border-[#2B7BFF]"
                    />
                  </div>
                </div>
                <div class="flex justify-end">
                  <button
                    (click)="addItemToOrder()"
                    [disabled]="!newItemDescription.trim() || newItemPrice <= 0"
                    class="px-3 py-1.5 bg-[#2B7BFF] hover:bg-blue-600 disabled:opacity-50 text-white rounded-lg font-semibold"
                  >
                    Agregar al Presupuesto
                  </button>
                </div>
              </div>
            </div>

            <!-- Footer: Totals -->
            <div class="pt-4 border-t border-[#172347] flex justify-between items-center text-xs">
              <div>
                <span class="text-[#8C9BBF] block">Mano de Obra: {{ currency() }} {{ activeOrder()?.labor_total | number:'1.2-2' }}</span>
                <span class="text-[#8C9BBF] block">Repuestos: {{ currency() }} {{ activeOrder()?.parts_total | number:'1.2-2' }}</span>
                <span class="text-base font-black text-emerald-400">Total con IVA: {{ currency() }} {{ activeOrder()?.total_amount | number:'1.2-2' }}</span>
              </div>
              <button
                (click)="showDetailModal.set(false)"
                class="px-5 py-2.5 bg-[#131B36] hover:bg-[#1C264D] text-white rounded-xl font-semibold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class WorkshopComponent implements OnInit {
  private readonly workshopService = inject(WorkshopService);
  private readonly customerService = inject(CustomerService);
  private readonly tenantService = inject(TenantService);
  private readonly http = inject(HttpClient);

  readonly orders = signal<WorkshopOrder[]>([]);
  readonly customers = signal<Customer[]>([]);
  readonly branches = signal<Branch[]>([]);
  readonly customerAssets = signal<WorkshopAsset[]>([]);
  readonly selectedStatus = signal<string>('all');

  // Modals
  readonly showNewOrderModal = signal(false);
  readonly showNewAssetModal = signal(false);
  readonly showDetailModal = signal(false);

  readonly activeOrder = signal<WorkshopOrder | null>(null);

  // New Order Form
  newOrderCustomerId = '';
  newOrderAssetId: number | null = null;
  newOrderMileage: number | null = null;
  newOrderFuel = '1/2 Tanque';
  newOrderComplaint = '';
  newOrderDiagnostic = '';

  // New Asset Form
  newAssetCustomerId = '';
  newAssetType = 'vehicle';
  newAssetBrand = '';
  newAssetModel = '';
  newAssetYear: number | null = 2023;
  newAssetIdentifier = '';
  newAssetColor = '';

  // Add Item Form
  newItemType: 'labor' | 'part' = 'labor';
  newItemDescription = '';
  newItemPrice = 150.0;

  readonly currency = computed(() => this.tenantService.currentTenant()?.currency ?? 'GTQ');

  readonly filteredOrders = computed(() => {
    const status = this.selectedStatus();
    if (status === 'all') return this.orders();
    return this.orders().filter((o) => o.status === status);
  });

  ngOnInit(): void {
    this.loadOrders();
    this.loadCustomers();
    this.loadBranches();
  }

  loadOrders(): void {
    this.workshopService.getOrders().subscribe({
      next: (res) => {
        this.orders.set(res.data);
      },
    });
  }

  loadCustomers(): void {
    this.customerService.getCustomers().subscribe({
      next: (res) => {
        this.customers.set(res.data ?? []);
      },
    });
  }

  loadBranches(): void {
    this.http.get<ApiResponse<Branch[]>>('/api/v1/branches').subscribe({
      next: (res) => {
        this.branches.set(res.data ?? []);
      },
    });
  }

  countByStatus(status: string): number {
    return this.orders().filter((o) => o.status === status).length;
  }

  statusLabel(status: string): string {
    const labels: Record<string, string> = {
      reception: 'Recepción',
      diagnosing: 'Diagnóstico',
      waiting_approval: 'En Aprobación',
      in_progress: 'En Reparación',
      ready: 'Listo para Entrega',
      delivered: 'Entregado',
      cancelled: 'Cancelado',
    };
    return labels[status] ?? status;
  }

  onCustomerChange(customerId: string): void {
    if (!customerId) {
      this.customerAssets.set([]);
      this.newOrderAssetId = null;
      return;
    }
    this.workshopService.getCustomerAssets(customerId).subscribe({
      next: (res) => {
        this.customerAssets.set(res.data);
        if (res.data.length > 0) {
          this.newOrderAssetId = res.data[0].id;
        } else {
          this.newOrderAssetId = null;
        }
      },
    });
  }

  openNewOrderModal(): void {
    this.newOrderComplaint = '';
    this.newOrderDiagnostic = '';
    this.newOrderMileage = null;
    this.showNewOrderModal.set(true);
  }

  saveNewOrder(): void {
    const branchId = this.branches()[0]?.id;
    if (!branchId || !this.newOrderCustomerId || !this.newOrderAssetId) return;

    this.workshopService
      .createOrder({
        branch_id: branchId,
        customer_id: this.newOrderCustomerId,
        asset_id: this.newOrderAssetId,
        entry_mileage: this.newOrderMileage,
        fuel_level: this.newOrderFuel,
        customer_complaint: this.newOrderComplaint,
        diagnostic: this.newOrderDiagnostic,
      })
      .subscribe({
        next: () => {
          this.showNewOrderModal.set(false);
          this.loadOrders();
        },
      });
  }

  saveNewAsset(): void {
    if (!this.newAssetCustomerId || !this.newAssetBrand.trim() || !this.newAssetIdentifier.trim()) return;

    this.workshopService
      .createAsset({
        customer_id: this.newAssetCustomerId,
        asset_type: this.newAssetType,
        brand: this.newAssetBrand,
        model: this.newAssetModel,
        year: this.newAssetYear,
        identifier: this.newAssetIdentifier,
        color: this.newAssetColor,
      })
      .subscribe({
        next: () => {
          this.showNewAssetModal.set(false);
          if (this.newOrderCustomerId === this.newAssetCustomerId) {
            this.onCustomerChange(this.newAssetCustomerId);
          }
          this.newAssetBrand = '';
          this.newAssetModel = '';
          this.newAssetIdentifier = '';
        },
      });
  }

  openOrderDetail(order: WorkshopOrder): void {
    this.activeOrder.set(order);
    this.newItemDescription = '';
    this.showDetailModal.set(true);
  }

  addItemToOrder(): void {
    const order = this.activeOrder();
    if (!order || !this.newItemDescription.trim()) return;

    this.workshopService
      .addItems(order.id, [
        {
          type: this.newItemType,
          description: this.newItemDescription,
          quantity: 1.0,
          unit_price: this.newItemPrice,
        },
      ])
      .subscribe({
        next: (res) => {
          this.activeOrder.set(res.data);
          this.newItemDescription = '';
          this.loadOrders();
        },
      });
  }

  advanceStatus(order: WorkshopOrder, nextStatus: WorkshopStatus): void {
    this.workshopService
      .updateStatus(order.id, {
        status: nextStatus,
      })
      .subscribe({
        next: () => {
          this.loadOrders();
        },
      });
  }
}
