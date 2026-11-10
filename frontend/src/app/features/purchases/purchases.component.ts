import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { PurchaseService } from '../../core/services/purchase.service';
import { InventoryService } from '../../core/services/inventory.service';
import { TenantService } from '../../core/services/tenant.service';
import {
  PurchaseOrder,
  Supplier,
  PurchaseOrderStatus,
} from '../../core/models/purchase.model';
import { Product } from '../../core/models/inventory.model';
import { Branch } from '../../core/models/tenant.model';
import { ApiResponse } from '../../core/models/api-response.model';

@Component({
  selector: 'app-purchases',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 space-y-6 max-w-7xl mx-auto">
      <!-- Header -->
      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#0A1024] p-6 rounded-2xl border border-[#172347] shadow-lg">
        <div class="flex items-center gap-3">
          <div class="p-2.5 bg-[#2B7BFF]/10 text-[#2B7BFF] rounded-xl border border-[#2B7BFF]/20">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path>
            </svg>
          </div>
          <div>
            <h1 class="text-xl font-bold text-white tracking-tight">Compras & Abastecimiento</h1>
            <p class="text-xs text-[#8C9BBF]">Proveedores, órdenes de compra y recepción de mercadería con incremento automático de existencias.</p>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <!-- View switcher -->
          <div class="bg-[#131B36] p-1 rounded-xl border border-[#1E2B52] flex items-center gap-1 text-xs font-semibold">
            <button
              (click)="activeView.set('orders')"
              [class.bg-[#2B7BFF]]="activeView() === 'orders'"
              [class.text-white]="activeView() === 'orders'"
              [class.text-[#8C9BBF]]="activeView() !== 'orders'"
              class="px-3.5 py-1.5 rounded-lg transition"
            >
              Órdenes de Compra ({{ orders().length }})
            </button>
            <button
              (click)="activeView.set('suppliers')"
              [class.bg-[#2B7BFF]]="activeView() === 'suppliers'"
              [class.text-white]="activeView() === 'suppliers'"
              [class.text-[#8C9BBF]]="activeView() !== 'suppliers'"
              class="px-3.5 py-1.5 rounded-lg transition"
            >
              Proveedores ({{ suppliers().length }})
            </button>
          </div>

          @if (activeView() === 'orders') {
            <button
              (click)="openNewOrderModal()"
              class="px-4 py-2 bg-[#2B7BFF] hover:bg-blue-600 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md transition"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
              </svg>
              <span>Nueva Orden de Compra</span>
            </button>
          } @else {
            <button
              (click)="showNewSupplierModal.set(true)"
              class="px-4 py-2 bg-[#2B7BFF] hover:bg-blue-600 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md transition"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
              </svg>
              <span>Registrar Proveedor</span>
            </button>
          }
        </div>
      </div>

      <!-- VIEW 1: ÓRDENES DE COMPRA -->
      @if (activeView() === 'orders') {
        <!-- Filters -->
        <div class="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            (click)="selectedStatus.set('all')"
            [class.bg-[#2B7BFF]]="selectedStatus() === 'all'"
            [class.text-white]="selectedStatus() === 'all'"
            [class.bg-[#0A1024]]="selectedStatus() !== 'all'"
            [class.text-[#8C9BBF]]="selectedStatus() !== 'all'"
            class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#172347] transition hover:border-[#2B7BFF]"
          >
            Todas las OCs ({{ orders().length }})
          </button>
          <button
            (click)="selectedStatus.set('draft')"
            [class.bg-[#2B7BFF]]="selectedStatus() === 'draft'"
            [class.text-white]="selectedStatus() === 'draft'"
            [class.bg-[#0A1024]]="selectedStatus() !== 'draft'"
            [class.text-[#8C9BBF]]="selectedStatus() !== 'draft'"
            class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#172347] transition hover:border-[#2B7BFF]"
          >
            Borrador ({{ countByStatus('draft') }})
          </button>
          <button
            (click)="selectedStatus.set('approved')"
            [class.bg-[#2B7BFF]]="selectedStatus() === 'approved'"
            [class.text-white]="selectedStatus() === 'approved'"
            [class.bg-[#0A1024]]="selectedStatus() !== 'approved'"
            [class.text-[#8C9BBF]]="selectedStatus() !== 'approved'"
            class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#172347] transition hover:border-[#2B7BFF]"
          >
            Aprobadas ({{ countByStatus('approved') }})
          </button>
          <button
            (click)="selectedStatus.set('received')"
            [class.bg-[#2B7BFF]]="selectedStatus() === 'received'"
            [class.text-white]="selectedStatus() === 'received'"
            [class.bg-[#0A1024]]="selectedStatus() !== 'received'"
            [class.text-[#8C9BBF]]="selectedStatus() !== 'received'"
            class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#172347] transition hover:border-[#2B7BFF]"
          >
            Recibidas en Almacén ({{ countByStatus('received') }})
          </button>
        </div>

        <!-- Orders Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          @for (order of filteredOrders(); track order.id) {
            <div class="bg-[#0A1024] border border-[#172347] rounded-2xl p-5 shadow-lg flex flex-col justify-between hover:border-[#2B7BFF]/50 transition">
              <div>
                <div class="flex justify-between items-start pb-3 border-b border-[#172347]">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="text-sm font-black text-white font-mono">{{ order.order_number }}</span>
                      <span
                        [class.bg-slate-800]="order.status === 'draft'"
                        [class.text-slate-300]="order.status === 'draft'"
                        [class.bg-blue-950/60]="order.status === 'approved'"
                        [class.text-blue-400]="order.status === 'approved'"
                        [class.bg-emerald-950/60]="order.status === 'received'"
                        [class.text-emerald-400]="order.status === 'received'"
                        class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/10"
                      >
                        {{ statusLabel(order.status) }}
                      </span>
                    </div>
                    <span class="text-[11px] text-[#8C9BBF] block mt-0.5">Fecha: {{ order.ordered_at | date:'dd/MM/yyyy' }}</span>
                  </div>
                  <div class="text-right">
                    <span class="text-sm font-black text-emerald-400 font-mono">
                      {{ currency() }} {{ order.total_amount | number:'1.2-2' }}
                    </span>
                    <span class="text-[9px] text-[#8C9BBF] block">IVA 12% incluido</span>
                  </div>
                </div>

                <!-- Supplier and Branch info -->
                <div class="mt-3 p-3 bg-[#131B36] rounded-xl border border-[#1E2B52]">
                  <span class="text-[10px] font-bold uppercase tracking-wider text-[#38BDF8] block">Proveedor</span>
                  <h4 class="text-xs font-bold text-white mt-0.5">{{ order.supplier_name }}</h4>
                  <span class="text-[11px] text-[#8C9BBF] block mt-1">
                    Destino: Bodega/Sucursal {{ order.branch_name }}
                  </span>
                </div>

                @if (order.supplier_invoice_number) {
                  <div class="mt-2.5 px-3 py-1.5 bg-[#070B1A] rounded-lg border border-[#172347] flex justify-between items-center text-xs">
                    <span class="text-[#8C9BBF]">Factura Proveedor:</span>
                    <span class="font-mono text-emerald-400 font-bold">{{ order.supplier_invoice_number }}</span>
                  </div>
                }

                <!-- Items list -->
                <div class="mt-3 space-y-1.5 text-xs">
                  <span class="text-[10px] font-bold uppercase tracking-wider text-[#8C9BBF] block">Productos Solicitados</span>
                  @for (item of order.items; track item.id) {
                    <div class="flex justify-between items-center text-[11px] text-[#B8C2DA]">
                      <span>{{ item.quantity }}x {{ item.product_name }}</span>
                      <span class="font-mono font-semibold">{{ currency() }} {{ item.subtotal | number:'1.2-2' }}</span>
                    </div>
                  }
                </div>
              </div>

              <!-- Actions -->
              <div class="mt-4 pt-3 border-t border-[#172347] flex gap-2">
                @if (order.status === 'draft') {
                  <button
                    (click)="approveOrder(order.id)"
                    class="flex-1 px-3 py-2 bg-[#2B7BFF] hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition shadow-xs"
                  >
                    Aprobar Orden
                  </button>
                } @else if (order.status === 'approved') {
                  <button
                    (click)="openReceiveModal(order)"
                    class="flex-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-xs"
                  >
                    Recibir en Almacén
                  </button>
                } @else {
                  <span class="w-full text-center py-1.5 text-xs font-semibold text-emerald-400 flex items-center justify-center gap-1">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Stock Ingresado al Kardex
                  </span>
                }
              </div>
            </div>
          }
          @if (filteredOrders().length === 0) {
            <div class="col-span-full py-16 text-center bg-[#0A1024] rounded-2xl border border-[#172347]">
              <svg class="w-12 h-12 text-[#2E3C66] mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path>
              </svg>
              <h3 class="text-base font-bold text-white">No hay órdenes de compra registradas</h3>
              <p class="text-xs text-[#8C9BBF] mt-1">Crea tu primera orden de compra para abastecer inventario en sucursales.</p>
            </div>
          }
        </div>
      }

      <!-- VIEW 2: DIRECTORIO DE PROVEEDORES -->
      @if (activeView() === 'suppliers') {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          @for (sup of suppliers(); track sup.id) {
            <div class="bg-[#0A1024] border border-[#172347] rounded-2xl p-5 shadow-lg flex flex-col justify-between">
              <div>
                <div class="flex justify-between items-start pb-3 border-b border-[#172347]">
                  <div>
                    <span class="text-[10px] font-mono text-[#38BDF8] bg-[#0E3A52] px-2 py-0.5 rounded font-bold">
                      {{ sup.code }}
                    </span>
                    <h3 class="text-sm font-bold text-white mt-1.5">{{ sup.name }}</h3>
                  </div>
                  <span class="text-xs font-mono text-[#8C9BBF] bg-[#131B36] px-2 py-0.5 rounded">
                    NIT: {{ sup.tax_id || 'C/F' }}
                  </span>
                </div>

                <div class="mt-3 space-y-2 text-xs text-[#B8C2DA]">
                  <div class="flex items-center gap-2">
                    <svg class="w-3.5 h-3.5 text-[#8C9BBF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                    </svg>
                    <span>{{ sup.email || 'Sin correo' }}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <svg class="w-3.5 h-3.5 text-[#8C9BBF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path>
                    </svg>
                    <span>{{ sup.phone || 'Sin teléfono' }}</span>
                  </div>
                  <div class="p-2.5 bg-[#131B36] rounded-xl flex justify-between items-center mt-2">
                    <span class="text-[#8C9BBF]">Términos de Crédito:</span>
                    <span class="text-white font-bold">{{ sup.credit_days }} días</span>
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- MODAL 1: NUEVA ORDEN DE COMPRA -->
      @if (showNewOrderModal()) {
        <div class="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div class="flex justify-between items-center pb-4 border-b border-[#172347]">
              <div>
                <h3 class="text-base font-bold text-white">Generar Orden de Compra</h3>
                <span class="text-xs text-[#8C9BBF]">Abastecimiento de existencias para almacén</span>
              </div>
              <button (click)="showNewOrderModal.set(false)" class="text-[#8C9BBF] hover:text-white">✕</button>
            </div>

            <div class="mt-4 space-y-4 text-xs">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-[#8C9BBF] mb-1">Proveedor *</label>
                  <select
                    [(ngModel)]="newOrderSupplierId"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                  >
                    <option value="">-- Seleccionar Proveedor --</option>
                    @for (s of suppliers(); track s.id) {
                      <option [value]="s.id">{{ s.name }} ({{ s.code }})</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block font-semibold text-[#8C9BBF] mb-1">Bodega / Sucursal Destino *</label>
                  <select
                    [(ngModel)]="newOrderBranchId"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                  >
                    @for (b of branches(); track b.id) {
                      <option [value]="b.id">{{ b.name }} ({{ b.code }})</option>
                    }
                  </select>
                </div>
              </div>

              <!-- Product Item Line -->
              <div class="p-3 bg-[#070B1A] border border-[#172347] rounded-xl space-y-2">
                <span class="font-bold text-[#2B7BFF] uppercase tracking-wider block">Producto a Comprar</span>
                <div class="grid grid-cols-4 gap-2">
                  <div class="col-span-2">
                    <label class="block text-[#8C9BBF] mb-0.5">Producto del Catálogo</label>
                    <select
                      [(ngModel)]="newOrderProductId"
                      (ngModelChange)="onProductSelect($event)"
                      class="w-full bg-[#131B36] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-white outline-hidden focus:border-[#2B7BFF]"
                    >
                      <option [value]="null">-- Seleccionar --</option>
                      @for (p of catalogProducts(); track p.id) {
                        <option [value]="p.id">{{ p.name }} (SKU: {{ p.sku }})</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label class="block text-[#8C9BBF] mb-0.5">Cantidad</label>
                    <input
                      type="number"
                      min="1"
                      [(ngModel)]="newOrderQuantity"
                      class="w-full bg-[#131B36] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-white outline-hidden focus:border-[#2B7BFF]"
                    />
                  </div>
                  <div>
                    <label class="block text-[#8C9BBF] mb-0.5">Costo Unit.</label>
                    <input
                      type="number"
                      min="0"
                      [(ngModel)]="newOrderUnitCost"
                      class="w-full bg-[#131B36] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-white outline-hidden focus:border-[#2B7BFF]"
                    />
                  </div>
                </div>
              </div>

              <!-- Totals Preview -->
              <div class="p-3 bg-[#131B36] rounded-xl flex justify-between items-center">
                <span class="text-slate-300">Estimado total con IVA (12%):</span>
                <span class="text-base font-black text-emerald-400 font-mono">
                  {{ currency() }} {{ computedOrderTotal() | number:'1.2-2' }}
                </span>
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
                  [disabled]="!newOrderSupplierId || !newOrderProductId || newOrderQuantity <= 0"
                  class="px-5 py-2 bg-[#2B7BFF] hover:bg-blue-600 disabled:opacity-50 text-white rounded-xl font-semibold shadow-md"
                >
                  Generar Orden de Compra
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 2: NUEVO PROVEEDOR -->
      @if (showNewSupplierModal()) {
        <div class="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl max-w-md w-full p-6 shadow-2xl text-xs space-y-3">
            <div class="flex justify-between items-center pb-3 border-b border-[#172347]">
              <div>
                <h3 class="text-base font-bold text-white">Registrar Proveedor</h3>
                <span class="text-xs text-[#8C9BBF]">Ficha comercial de proveedor de insumos o mercadería</span>
              </div>
              <button (click)="showNewSupplierModal.set(false)" class="text-[#8C9BBF] hover:text-white">✕</button>
            </div>

            <div>
              <label class="block font-semibold text-[#8C9BBF] mb-1">Razón Social / Nombre Comercial *</label>
              <input
                type="text"
                [(ngModel)]="newSupplierName"
                placeholder="Ej: Distribuidora Mayorista S.A."
                class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
              />
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">NIT SAT Guatemala</label>
                <input
                  type="text"
                  [(ngModel)]="newSupplierTaxId"
                  placeholder="1234567-8"
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                />
              </div>
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Días de Crédito</label>
                <input
                  type="number"
                  min="0"
                  [(ngModel)]="newSupplierCreditDays"
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  [(ngModel)]="newSupplierEmail"
                  placeholder="ventas@proveedor.com"
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                />
              </div>
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Teléfono</label>
                <input
                  type="text"
                  [(ngModel)]="newSupplierPhone"
                  placeholder="+502 2345-6789"
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                />
              </div>
            </div>

            <div class="pt-3 flex justify-end gap-2">
              <button
                (click)="showNewSupplierModal.set(false)"
                class="px-4 py-2 bg-[#131B36] text-slate-300 rounded-xl font-semibold"
              >
                Cancelar
              </button>
              <button
                (click)="saveNewSupplier()"
                [disabled]="!newSupplierName.trim()"
                class="px-5 py-2 bg-[#2B7BFF] hover:bg-blue-600 disabled:opacity-50 text-white rounded-xl font-semibold shadow-md"
              >
                Guardar Proveedor
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 3: RECIBIR EN ALMACEN -->
      @if (showReceiveModal()) {
        <div class="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl max-w-sm w-full p-6 shadow-2xl text-xs space-y-3">
            <h3 class="text-base font-bold text-white">Recepción en Bodega / Almacén</h3>
            <p class="text-[#8C9BBF]">
              Ingresa el número de factura o DTE emitido por el proveedor para respaldar el ingreso de mercadería al Kardex.
            </p>

            <div>
              <label class="block font-semibold text-[#8C9BBF] mb-1">Factura de Compra / DTE Proveedor</label>
              <input
                type="text"
                [(ngModel)]="receiveInvoiceNumber"
                placeholder="Ej: FAC-A-001928"
                class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white font-mono outline-hidden focus:border-[#2B7BFF]"
              />
            </div>

            <div class="pt-3 flex justify-end gap-2">
              <button
                (click)="showReceiveModal.set(false)"
                class="px-4 py-2 bg-[#131B36] text-slate-300 rounded-xl font-semibold"
              >
                Cancelar
              </button>
              <button
                (click)="confirmReceiveOrder()"
                class="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-md"
              >
                Confirmar Ingreso al Stock
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class PurchasesComponent implements OnInit {
  private readonly purchaseService = inject(PurchaseService);
  private readonly inventoryService = inject(InventoryService);
  private readonly tenantService = inject(TenantService);
  private readonly http = inject(HttpClient);

  readonly activeView = signal<'orders' | 'suppliers'>('orders');
  readonly orders = signal<PurchaseOrder[]>([]);
  readonly suppliers = signal<Supplier[]>([]);
  readonly branches = signal<Branch[]>([]);
  readonly catalogProducts = signal<Product[]>([]);
  readonly selectedStatus = signal<string>('all');

  // Modals
  readonly showNewOrderModal = signal(false);
  readonly showNewSupplierModal = signal(false);
  readonly showReceiveModal = signal(false);

  readonly selectedOrderToReceive = signal<PurchaseOrder | null>(null);
  receiveInvoiceNumber = '';

  // New Order Form
  newOrderSupplierId = '';
  newOrderBranchId = '';
  newOrderProductId: number | null = null;
  newOrderQuantity = 10;
  newOrderUnitCost = 100.0;

  // New Supplier Form
  newSupplierName = '';
  newSupplierTaxId = '';
  newSupplierCreditDays = 30;
  newSupplierEmail = '';
  newSupplierPhone = '';

  readonly currency = computed(() => this.tenantService.currentTenant()?.currency ?? 'GTQ');

  readonly filteredOrders = computed(() => {
    const status = this.selectedStatus();
    if (status === 'all') return this.orders();
    return this.orders().filter((o) => o.status === status);
  });

  readonly computedOrderTotal = computed(() => {
    const subtotal = this.newOrderQuantity * this.newOrderUnitCost;
    return subtotal * 1.12; // 12% IVA incluido
  });

  ngOnInit(): void {
    this.loadOrders();
    this.loadSuppliers();
    this.loadBranches();
    this.loadProducts();
  }

  loadOrders(): void {
    this.purchaseService.getOrders().subscribe({
      next: (res) => {
        this.orders.set(res.data);
      },
    });
  }

  loadSuppliers(): void {
    this.purchaseService.getSuppliers().subscribe({
      next: (res) => {
        this.suppliers.set(res.data);
      },
    });
  }

  loadBranches(): void {
    this.http.get<ApiResponse<Branch[]>>('/api/v1/branches').subscribe({
      next: (res) => {
        const list = res.data ?? [];
        this.branches.set(list);
        if (list.length > 0) {
          this.newOrderBranchId = list[0].id;
        }
      },
    });
  }

  loadProducts(): void {
    this.inventoryService.getProducts().subscribe({
      next: (res) => {
        this.catalogProducts.set(res.data ?? []);
      },
    });
  }

  countByStatus(status: string): number {
    return this.orders().filter((o) => o.status === status).length;
  }

  statusLabel(status: PurchaseOrderStatus): string {
    const labels: Record<PurchaseOrderStatus, string> = {
      draft: 'Borrador',
      approved: 'Aprobada',
      received: 'Recibida en Almacén',
      cancelled: 'Cancelada',
    };
    return labels[status] ?? status;
  }

  openNewOrderModal(): void {
    if (this.suppliers().length > 0 && !this.newOrderSupplierId) {
      this.newOrderSupplierId = this.suppliers()[0].id;
    }
    this.showNewOrderModal.set(true);
  }

  onProductSelect(productId: number | null): void {
    if (!productId) return;
    const prod = this.catalogProducts().find((p) => p.id === productId);
    if (prod && prod.cost_price) {
      this.newOrderUnitCost = Number(prod.cost_price);
    }
  }

  saveNewOrder(): void {
    if (!this.newOrderSupplierId || !this.newOrderBranchId || !this.newOrderProductId) return;

    this.purchaseService
      .createOrder({
        branch_id: this.newOrderBranchId,
        supplier_id: this.newOrderSupplierId,
        items: [
          {
            product_id: this.newOrderProductId,
            quantity: this.newOrderQuantity,
            unit_cost: this.newOrderUnitCost,
          },
        ],
      })
      .subscribe({
        next: () => {
          this.showNewOrderModal.set(false);
          this.loadOrders();
        },
      });
  }

  approveOrder(orderId: number): void {
    this.purchaseService.approveOrder(orderId).subscribe({
      next: () => {
        this.loadOrders();
      },
    });
  }

  openReceiveModal(order: PurchaseOrder): void {
    this.selectedOrderToReceive.set(order);
    this.receiveInvoiceNumber = '';
    this.showReceiveModal.set(true);
  }

  confirmReceiveOrder(): void {
    const order = this.selectedOrderToReceive();
    if (!order) return;

    this.purchaseService.receiveOrder(order.id, this.receiveInvoiceNumber).subscribe({
      next: () => {
        this.showReceiveModal.set(false);
        this.loadOrders();
      },
    });
  }

  saveNewSupplier(): void {
    if (!this.newSupplierName.trim()) return;

    this.purchaseService
      .createSupplier({
        name: this.newSupplierName,
        tax_id: this.newSupplierTaxId,
        credit_days: this.newSupplierCreditDays,
        email: this.newSupplierEmail,
        phone: this.newSupplierPhone,
      })
      .subscribe({
        next: () => {
          this.showNewSupplierModal.set(false);
          this.newSupplierName = '';
          this.loadSuppliers();
        },
      });
  }
}

