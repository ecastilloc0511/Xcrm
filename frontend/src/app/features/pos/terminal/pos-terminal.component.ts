import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { PosService } from '../../../core/services/pos.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { CustomerService } from '../../../core/services/customer.service';
import { PosCashShift, PosOrder, PaymentMethod } from '../../../core/models/pos.model';
import { Product, ProductCategory } from '../../../core/models/inventory.model';
import { Customer } from '../../../core/models/customer.model';
import { Branch } from '../../../core/models/tenant.model';
import { ApiResponse } from '../../../core/models/api-response.model';

interface CartItem {
  product: Product;
  quantity: number;
  unit_price: number;
}

@Component({
  selector: 'app-pos-terminal',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="h-[calc(100vh-8.5rem)] max-w-7xl mx-auto flex flex-col space-y-3">
      <!-- Top Bar: Shift Status & Branch Selector -->
      <div class="flex items-center justify-between shrink-0 bg-[#0B1021] border border-[#172347] rounded-xl px-4 py-2.5 shadow-xs">
        <div class="flex items-center gap-3">
          <div class="flex items-center gap-2">
            <h1 class="text-base font-bold text-white tracking-tight">Terminal de Punto de Venta (POS)</h1>
            <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#102A43] text-[#38BDF8] border border-[#172347]">
              Mostrador
            </span>
          </div>

          <!-- Active Branch Selector -->
          <select
            [ngModel]="selectedBranchId()"
            (ngModelChange)="onBranchChange($event)"
            class="px-2.5 py-1 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
          >
            @for (br of branches(); track br.id) {
              <option [value]="br.id">{{ br.name }} ({{ br.code }})</option>
            }
          </select>
        </div>

        <div class="flex items-center gap-3">
          <!-- Shift Status Indicator -->
          @if (activeShift()) {
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span class="text-xs text-[#B8C2DA]">
                Caja Abierta (Fondo: Q{{ activeShift()?.opening_amount | number:'1.2-2' }} · Esperado: <strong class="text-white">Q{{ activeShift()?.closing_expected_amount | number:'1.2-2' }}</strong>)
              </span>
              <button
                (click)="openCloseShiftModal()"
                class="px-2.5 py-1 rounded bg-[#381014] hover:bg-[#5C161D] text-[#FF5A69] border border-[#5C161D] text-xs font-semibold transition cursor-pointer"
              >
                Cerrar Caja
              </button>
            </div>
          } @else {
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-rose-500"></span>
              <span class="text-xs text-[#FF5A69] font-medium">Caja Cerrada</span>
              <button
                (click)="openOpenShiftModal()"
                class="px-3 py-1 rounded bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-semibold transition cursor-pointer"
              >
                Abrir Turno
              </button>
            </div>
          }
        </div>
      </div>

      <!-- Main Layout: Catalog on Left, Order Ticket on Right -->
      <div class="flex-1 flex gap-3 min-h-0">
        <!-- LEFT: Products Catalog Grid -->
        <div class="flex-1 bg-[#0B1021] border border-[#172347] rounded-xl flex flex-col overflow-hidden shadow-xs">
          <!-- Catalog Search & Category Filters -->
          <div class="p-3 border-b border-[#172347] bg-[#070B1A] space-y-2.5 shrink-0">
            <div class="relative">
              <svg class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#627096]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
              <input
                type="text"
                [(ngModel)]="searchProductQuery"
                (ngModelChange)="filterProducts()"
                placeholder="Escanear código de barras o buscar por nombre / SKU..."
                class="w-full pl-9 pr-4 py-2 bg-[#0B1021] border border-[#1E293B] rounded-lg text-xs text-white placeholder-[#627096] focus:outline-hidden focus:border-[#2B7BFF]"
              />
            </div>

            <!-- Category Pills -->
            <div class="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              <button
                (click)="selectCategory(null)"
                [class.bg-[#2B7BFF]]="selectedCategory() === null"
                [class.text-white]="selectedCategory() === null"
                [class.bg-[#0B1021]]="selectedCategory() !== null"
                [class.text-[#8C9BBF]]="selectedCategory() !== null"
                class="px-3 py-1 rounded-lg border border-[#1E293B] transition cursor-pointer font-medium whitespace-nowrap"
              >
                Todos
              </button>
              @for (cat of categories(); track cat.id) {
                <button
                  (click)="selectCategory(cat.id)"
                  [class.bg-[#2B7BFF]]="selectedCategory() === cat.id"
                  [class.text-white]="selectedCategory() === cat.id"
                  [class.bg-[#0B1021]]="selectedCategory() !== cat.id"
                  [class.text-[#8C9BBF]]="selectedCategory() !== cat.id"
                  class="px-3 py-1 rounded-lg border border-[#1E293B] transition cursor-pointer font-medium whitespace-nowrap"
                >
                  {{ cat.name }}
                </button>
              }
            </div>
          </div>

          <!-- Product Grid -->
          <div class="flex-1 overflow-y-auto p-3">
            @if (loadingProducts()) {
              <div class="py-16 text-center text-xs text-[#8C9BBF]">Cargando catálogo...</div>
            } @else if (filteredProducts().length === 0) {
              <div class="py-16 text-center text-xs text-[#8C9BBF]">No hay productos que coincidan con la búsqueda.</div>
            } @else {
              <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
                @for (prod of filteredProducts(); track prod.id) {
                  <button
                    (click)="addToCart(prod)"
                    class="p-3 rounded-xl bg-[#070B1A] border border-[#1E293B] hover:border-[#2B7BFF] transition text-left flex flex-col justify-between group cursor-pointer"
                  >
                    <div>
                      <div class="flex items-center justify-between text-[10px] text-[#627096] font-mono mb-1">
                        <span>{{ prod.sku }}</span>
                        @if (prod.type === 'service') {
                          <span class="text-[#D8B4FE]">Servicio</span>
                        } @else if (prod.total_stock <= 0) {
                          <span class="text-[#FF5A69]">
                            {{ prod.total_stock | number:'1.0-0' }} disp.
                          </span>
                        } @else {
                          <span class="text-emerald-400">
                            {{ prod.total_stock | number:'1.0-0' }} disp.
                          </span>
                        }
                      </div>
                      <h4 class="text-xs font-semibold text-white group-hover:text-[#38BDF8] line-clamp-2 leading-snug">
                        {{ prod.name }}
                      </h4>
                    </div>

                    <div class="mt-3 pt-2 border-t border-[#172347] flex items-center justify-between">
                      <span class="text-sm font-bold text-white font-mono">
                        Q{{ prod.sale_price | number:'1.2-2' }}
                      </span>
                      <span class="w-6 h-6 rounded-lg bg-[#131B36] group-hover:bg-[#2B7BFF] group-hover:text-white text-[#38BDF8] text-xs flex items-center justify-center font-bold">
                        +
                      </span>
                    </div>
                  </button>
                }
              </div>
            }
          </div>
        </div>

        <!-- RIGHT: Order Ticket & Checkout Panel -->
        <div class="w-96 bg-[#0B1021] border border-[#172347] rounded-xl flex flex-col overflow-hidden shadow-xs shrink-0">
          <!-- Ticket Header -->
          <div class="p-3.5 border-b border-[#172347] bg-[#070B1A] flex items-center justify-between shrink-0">
            <div>
              <h3 class="text-xs font-bold text-white uppercase tracking-wider">Ticket de Venta</h3>
              <div class="text-[10px] text-[#8C9BBF] mt-0.5">
                {{ cart().length }} artículo(s) seleccionado(s)
              </div>
            </div>

            @if (cart().length > 0) {
              <button
                (click)="clearCart()"
                class="text-[11px] text-[#FF5A69] hover:underline cursor-pointer"
              >
                Vaciar
              </button>
            }
          </div>

          <!-- Customer selector -->
          <div class="p-3 border-b border-[#172347] bg-[#070B1A]/40 shrink-0">
            <label class="block text-[10px] font-medium text-[#8C9BBF] mb-1">Cliente / NIT</label>
            <select
              [(ngModel)]="selectedCustomerId"
              class="w-full px-2.5 py-1.5 bg-[#0B1021] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
            >
              <option [value]="null">Consumidor Final (CF)</option>
              @for (c of customers(); track c.id) {
                <option [value]="c.id">{{ c.name }} (NIT: {{ c.tax_id || 'C/F' }})</option>
              }
            </select>
          </div>

          <!-- Cart items list -->
          <div class="flex-1 overflow-y-auto p-3 space-y-2 divide-y divide-[#172347]/50">
            @if (cart().length === 0) {
              <div class="h-full flex flex-col items-center justify-center text-center text-[#8C9BBF] py-8 text-xs">
                <svg class="w-10 h-10 mb-2 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path>
                </svg>
                El ticket está vacío.<br />Selecciona productos del catálogo.
              </div>
            } @else {
              @for (item of cart(); track item.product.id) {
                <div class="pt-2 flex items-center justify-between gap-2 text-xs">
                  <div class="flex-1 min-w-0">
                    <div class="font-semibold text-white truncate">{{ item.product.name }}</div>
                    <div class="text-[10px] text-[#8C9BBF] font-mono">
                      Q{{ item.unit_price | number:'1.2-2' }} c/u
                    </div>
                  </div>

                  <!-- Quantity controls -->
                  <div class="flex items-center gap-1 shrink-0">
                    <button
                      (click)="decreaseQty(item)"
                      class="w-6 h-6 rounded bg-[#131B36] text-[#B8C2DA] hover:bg-[#1C284C] flex items-center justify-center font-bold cursor-pointer"
                    >
                      -
                    </button>
                    <span class="w-8 text-center font-mono font-bold text-white text-xs">
                      {{ item.quantity }}
                    </span>
                    <button
                      (click)="increaseQty(item)"
                      class="w-6 h-6 rounded bg-[#131B36] text-[#B8C2DA] hover:bg-[#1C284C] flex items-center justify-center font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <div class="text-right font-mono font-bold text-white text-xs w-16">
                    Q{{ (item.quantity * item.unit_price) | number:'1.2-2' }}
                  </div>

                  <button
                    (click)="removeFromCart(item)"
                    class="text-[#FF5A69] hover:text-white cursor-pointer px-1 text-sm"
                  >
                    &times;
                  </button>
                </div>
              }
            }
          </div>

          <!-- Checkout & Totals Summary -->
          <div class="p-3.5 border-t border-[#172347] bg-[#070B1A] shrink-0 space-y-3">
            <div class="space-y-1.5 text-xs text-[#8C9BBF]">
              <div class="flex justify-between">
                <span>Subtotal (Base Imponible)</span>
                <span class="font-mono text-white">Q{{ subtotalAmount() | number:'1.2-2' }}</span>
              </div>
              <div class="flex justify-between">
                <span>IVA (12% SAT)</span>
                <span class="font-mono text-white">Q{{ taxAmount() | number:'1.2-2' }}</span>
              </div>
              <div class="flex justify-between text-sm font-bold text-white pt-1.5 border-t border-[#172347]">
                <span>Total a Cobrar</span>
                <span class="font-mono text-lg text-[#38BDF8]">Q{{ totalAmount() | number:'1.2-2' }}</span>
              </div>
            </div>

            <!-- Payment Method Tabs -->
            <div class="grid grid-cols-3 gap-1 pt-1">
              <button
                (click)="paymentMethod.set('cash')"
                [class.bg-[#2B7BFF]]="paymentMethod() === 'cash'"
                [class.text-white]="paymentMethod() === 'cash'"
                [class.bg-[#0B1021]]="paymentMethod() !== 'cash'"
                [class.text-[#8C9BBF]]="paymentMethod() !== 'cash'"
                class="py-1.5 rounded-lg border border-[#1E293B] text-[11px] font-semibold transition cursor-pointer"
              >
                Efectivo
              </button>
              <button
                (click)="paymentMethod.set('card')"
                [class.bg-[#2B7BFF]]="paymentMethod() === 'card'"
                [class.text-white]="paymentMethod() === 'card'"
                [class.bg-[#0B1021]]="paymentMethod() !== 'card'"
                [class.text-[#8C9BBF]]="paymentMethod() !== 'card'"
                class="py-1.5 rounded-lg border border-[#1E293B] text-[11px] font-semibold transition cursor-pointer"
              >
                Tarjeta
              </button>
              <button
                (click)="paymentMethod.set('transfer')"
                [class.bg-[#2B7BFF]]="paymentMethod() === 'transfer'"
                [class.text-white]="paymentMethod() === 'transfer'"
                [class.bg-[#0B1021]]="paymentMethod() !== 'transfer'"
                [class.text-[#8C9BBF]]="paymentMethod() !== 'transfer'"
                class="py-1.5 rounded-lg border border-[#1E293B] text-[11px] font-semibold transition cursor-pointer"
              >
                Transferencia
              </button>
            </div>

            <!-- Cash tender calculation if cash selected -->
            @if (paymentMethod() === 'cash') {
              <div class="space-y-1.5">
                <div class="flex items-center gap-2">
                  <span class="text-[10px] text-[#8C9BBF] shrink-0">Efectivo Recibido:</span>
                  <input
                    type="number"
                    [(ngModel)]="amountReceived"
                    placeholder="0.00"
                    class="w-full px-2.5 py-1 bg-[#0B1021] border border-[#1E293B] rounded text-xs text-white font-mono text-right focus:outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>

                <!-- Quick tender bills -->
                <div class="flex items-center gap-1.5 justify-end text-[10px]">
                  <button
                    (click)="setExactCash()"
                    class="px-2 py-0.5 rounded bg-[#131B36] hover:bg-[#1C284C] text-[#38BDF8] border border-[#1E293B] cursor-pointer"
                  >
                    Exacto
                  </button>
                  <button
                    (click)="addCash(50)"
                    class="px-2 py-0.5 rounded bg-[#131B36] hover:bg-[#1C284C] text-[#B8C2DA] border border-[#1E293B] cursor-pointer"
                  >
                    +Q50
                  </button>
                  <button
                    (click)="addCash(100)"
                    class="px-2 py-0.5 rounded bg-[#131B36] hover:bg-[#1C284C] text-[#B8C2DA] border border-[#1E293B] cursor-pointer"
                  >
                    +Q100
                  </button>
                  <button
                    (click)="addCash(200)"
                    class="px-2 py-0.5 rounded bg-[#131B36] hover:bg-[#1C284C] text-[#B8C2DA] border border-[#1E293B] cursor-pointer"
                  >
                    +Q200
                  </button>
                </div>

                @if (changeAmount() > 0) {
                  <div class="flex justify-between text-xs font-bold text-emerald-400 pt-1">
                    <span>Cambio / Vuelto:</span>
                    <span class="font-mono text-sm">Q{{ changeAmount() | number:'1.2-2' }}</span>
                  </div>
                }
              </div>
            }

            <!-- Checkout Primary Button -->
            <button
              (click)="onProcessCheckout()"
              [disabled]="cart().length === 0 || submitting() || !activeShift()"
              class="w-full py-3 rounded-xl bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-bold uppercase tracking-wider transition shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{{ submitting() ? 'Procesando Venta...' : 'Completar Venta & Cobrar' }}</span>
              <span class="font-mono font-bold">Q{{ totalAmount() | number:'1.2-2' }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- MODAL: APERTURA DE CAJA -->
      @if (showOpenShiftModal()) {
        <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="bg-[#0B1021] border border-[#172347] rounded-xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[#172347] pb-3">
              <h3 class="text-sm font-bold text-white uppercase tracking-wider">Apertura de Turno de Caja</h3>
              <button (click)="showOpenShiftModal.set(false)" class="text-[#8C9BBF] hover:text-white cursor-pointer font-bold text-lg">&times;</button>
            </div>

            <form [formGroup]="openShiftForm" (ngSubmit)="onOpenShiftSubmit()" class="space-y-3.5">
              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Fondo Inicial de Caja Chica (Q) *</label>
                <input
                  type="number"
                  step="0.01"
                  formControlName="opening_amount"
                  placeholder="ej. 200.00"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white font-mono focus:outline-hidden focus:border-[#2B7BFF]"
                />
              </div>

              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Notas / Observaciones</label>
                <input
                  type="text"
                  formControlName="notes"
                  placeholder="ej. Turno matutino"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                />
              </div>

              <div class="flex items-center justify-end gap-2 pt-3 border-t border-[#172347]">
                <button
                  type="button"
                  (click)="showOpenShiftModal.set(false)"
                  class="px-3.5 py-1.5 rounded-lg bg-[#131B36] text-[#B8C2DA] text-xs font-semibold hover:bg-[#1C284C] transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="openShiftForm.invalid || submitting()"
                  class="px-4 py-1.5 rounded-lg bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  Abrir Turno
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- MODAL: CIERRE Y ARQUEO DE CAJA -->
      @if (showCloseShiftModal()) {
        <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="bg-[#0B1021] border border-[#172347] rounded-xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[#172347] pb-3">
              <h3 class="text-sm font-bold text-white uppercase tracking-wider">Arqueo y Cierre de Turno</h3>
              <button (click)="showCloseShiftModal.set(false)" class="text-[#8C9BBF] hover:text-white cursor-pointer font-bold text-lg">&times;</button>
            </div>

            <div class="p-3 bg-[#070B1A] rounded-lg border border-[#172347] text-xs space-y-1.5">
              <div class="flex justify-between text-[#8C9BBF]">
                <span>Fondo Inicial:</span>
                <span class="font-mono text-white">Q{{ activeShift()?.opening_amount | number:'1.2-2' }}</span>
              </div>
              <div class="flex justify-between text-[#8C9BBF]">
                <span>Efectivo Total Esperado en Gaveta:</span>
                <span class="font-mono font-bold text-[#38BDF8]">Q{{ activeShift()?.closing_expected_amount | number:'1.2-2' }}</span>
              </div>
            </div>

            <div class="space-y-3">
              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Efectivo Contado Físico (Arqueo) (Q) *</label>
                <input
                  type="number"
                  step="0.01"
                  [(ngModel)]="countedClosingCash"
                  placeholder="ej. 480.00"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white font-mono focus:outline-hidden focus:border-[#2B7BFF]"
                />
              </div>

              @if (countedClosingCash !== null) {
                <div class="p-2.5 rounded-lg border text-xs flex justify-between items-center"
                  [ngClass]="closingDifference() === 0 ? 'border-emerald-800 bg-emerald-950/40 text-emerald-400' : 'border-rose-800 bg-rose-950/40 text-[#FF5A69]'"
                >
                  <span>Diferencia de Cuadre:</span>
                  <span class="font-mono font-bold">
                    Q{{ closingDifference() | number:'1.2-2' }}
                  </span>
                </div>
              }

              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Notas de Cierre</label>
                <input
                  type="text"
                  [(ngModel)]="closingNotes"
                  placeholder="ej. Cuadre final de ventas"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                />
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-3 border-t border-[#172347]">
              <button
                type="button"
                (click)="showCloseShiftModal.set(false)"
                class="px-3.5 py-1.5 rounded-lg bg-[#131B36] text-[#B8C2DA] text-xs font-semibold hover:bg-[#1C284C] transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="onCloseShiftSubmit()"
                [disabled]="countedClosingCash === null || submitting()"
                class="px-4 py-1.5 rounded-lg bg-[#FF3347] hover:bg-[#E02438] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                Confirmar Cierre de Caja
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL: TICKET DE VENTA COMPLETADA -->
      @if (lastOrder()) {
        <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="bg-white text-slate-900 rounded-xl max-w-xs w-full p-5 shadow-2xl space-y-3 font-mono text-xs">
            <div class="text-center border-b border-dashed border-slate-300 pb-3">
              <h4 class="font-bold text-sm tracking-tight">XPERTS CRM POS</h4>
              <p class="text-[10px] text-slate-500">Ticket de Venta #{{ lastOrder()?.order_number }}</p>
              <p class="text-[10px] text-slate-500">{{ lastOrder()?.created_at | date:'dd/MM/yyyy HH:mm' }}</p>
              <p class="text-[10px] text-slate-600 mt-1">Cliente: {{ lastOrder()?.customer_name }}</p>
            </div>

            <div class="space-y-1.5 border-b border-dashed border-slate-300 pb-3">
              @for (it of lastOrder()?.items; track it.id) {
                <div class="flex justify-between text-[11px]">
                  <span class="truncate">{{ it.quantity }}x {{ it.description }}</span>
                  <span class="font-bold shrink-0">Q{{ it.total | number:'1.2-2' }}</span>
                </div>
              }
            </div>

            <div class="space-y-1 text-[11px] pt-1">
              <div class="flex justify-between">
                <span>Subtotal:</span>
                <span>Q{{ lastOrder()?.subtotal | number:'1.2-2' }}</span>
              </div>
              <div class="flex justify-between">
                <span>IVA (12%):</span>
                <span>Q{{ lastOrder()?.tax_total | number:'1.2-2' }}</span>
              </div>
              <div class="flex justify-between font-bold text-sm pt-1 border-t border-slate-300">
                <span>TOTAL:</span>
                <span>Q{{ lastOrder()?.total | number:'1.2-2' }}</span>
              </div>
              @if (lastOrder()?.payment_method === 'cash') {
                <div class="flex justify-between text-slate-600 pt-1">
                  <span>Recibido:</span>
                  <span>Q{{ lastOrder()?.amount_received | number:'1.2-2' }}</span>
                </div>
                <div class="flex justify-between text-emerald-700 font-bold">
                  <span>Cambio:</span>
                  <span>Q{{ lastOrder()?.change_returned | number:'1.2-2' }}</span>
                </div>
              }
            </div>

            <div class="text-center pt-3 text-[10px] text-slate-500">
              ¡Gracias por su compra!
            </div>

            <button
              (click)="lastOrder.set(null)"
              class="w-full mt-2 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold font-sans cursor-pointer"
            >
              Cerrar Ticket & Nueva Venta
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class PosTerminalComponent implements OnInit {
  private readonly posService = inject(PosService);
  private readonly inventoryService = inject(InventoryService);
  private readonly customerService = inject(CustomerService);
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);

  readonly branches = signal<Branch[]>([]);
  readonly selectedBranchId = signal<string | null>(null);

  readonly products = signal<Product[]>([]);
  readonly categories = signal<ProductCategory[]>([]);
  readonly customers = signal<Customer[]>([]);

  readonly activeShift = signal<PosCashShift | null>(null);
  readonly cart = signal<CartItem[]>([]);
  readonly lastOrder = signal<PosOrder | null>(null);

  readonly loadingProducts = signal(false);
  readonly submitting = signal(false);
  readonly showOpenShiftModal = signal(false);
  readonly showCloseShiftModal = signal(false);

  searchProductQuery = '';
  selectedCategory = signal<number | null>(null);
  selectedCustomerId: string | null = null;
  paymentMethod = signal<PaymentMethod>('cash');
  amountReceived: number | null = null;

  countedClosingCash: number | null = null;
  closingNotes = '';

  closingDifference(): number {
    if (this.countedClosingCash === null) return 0;
    const expected = this.activeShift()?.closing_expected_amount || 0;
    return this.countedClosingCash - expected;
  }

  readonly openShiftForm = this.fb.group({
    opening_amount: [200.00, [Validators.required, Validators.min(0)]],
    notes: [''],
  });

  // Computed cart calculations
  readonly totalAmount = computed(() =>
    this.cart().reduce((sum, item) => sum + (item.quantity * item.unit_price), 0)
  );
  readonly taxAmount = computed(() => {
    const total = this.totalAmount();
    return total - (total / 1.12);
  });
  readonly subtotalAmount = computed(() => this.totalAmount() - this.taxAmount());
  readonly changeAmount = computed(() => {
    if (this.paymentMethod() !== 'cash' || this.amountReceived === null) return 0;
    return Math.max(0, this.amountReceived - this.totalAmount());
  });

  readonly filteredProducts = computed(() => {
    let list = this.products();
    if (this.selectedCategory() !== null) {
      list = list.filter((p) => p.category_id === this.selectedCategory());
    }
    if (this.searchProductQuery.trim()) {
      const q = this.searchProductQuery.toLowerCase();
      list = list.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.includes(q))
      );
    }
    return list;
  });

  ngOnInit(): void {
    this.loadBranches();
    this.loadCatalog();
    this.loadCustomers();
  }

  loadBranches(): void {
    this.http.get<ApiResponse<Branch[]>>('/api/v1/branches').subscribe({
      next: (res) => {
        if (res.success && res.data && res.data.length > 0) {
          this.branches.set(res.data);
          this.selectedBranchId.set(res.data[0].id);
          this.checkActiveShift();
        }
      },
      error: () => {},
    });
  }

  onBranchChange(branchId: string): void {
    this.selectedBranchId.set(branchId);
    this.checkActiveShift();
  }

  checkActiveShift(): void {
    const brId = this.selectedBranchId();
    if (!brId) return;

    this.posService.getActiveShift(brId).subscribe({
      next: (res) => this.activeShift.set(res.data),
      error: () => this.activeShift.set(null),
    });
  }

  loadCatalog(): void {
    this.loadingProducts.set(true);
    this.inventoryService.getProducts({ page: 1 }).subscribe({
      next: (res) => {
        this.loadingProducts.set(false);
        this.products.set(res.data || []);
      },
      error: () => this.loadingProducts.set(false),
    });

    this.inventoryService.getCategories().subscribe({
      next: (res) => this.categories.set(res.data || []),
      error: () => {},
    });
  }

  loadCustomers(): void {
    this.customerService.getCustomers({ per_page: 100 }).subscribe({
      next: (res) => this.customers.set(res.data || []),
      error: () => {},
    });
  }

  selectCategory(catId: number | null): void {
    this.selectedCategory.set(catId);
  }

  filterProducts(): void {
    // Handled by filteredProducts computed
  }

  addToCart(product: Product): void {
    this.cart.update((items) => {
      const existing = items.find((i) => i.product.id === product.id);
      if (existing) {
        return items.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...items, { product, quantity: 1, unit_price: product.sale_price }];
    });
  }

  increaseQty(item: CartItem): void {
    this.cart.update((items) =>
      items.map((i) => (i.product.id === item.product.id ? { ...i, quantity: i.quantity + 1 } : i))
    );
  }

  decreaseQty(item: CartItem): void {
    if (item.quantity <= 1) {
      this.removeFromCart(item);
      return;
    }
    this.cart.update((items) =>
      items.map((i) => (i.product.id === item.product.id ? { ...i, quantity: i.quantity - 1 } : i))
    );
  }

  removeFromCart(item: CartItem): void {
    this.cart.update((items) => items.filter((i) => i.product.id !== item.product.id));
  }

  clearCart(): void {
    this.cart.set([]);
    this.amountReceived = null;
  }

  setExactCash(): void {
    this.amountReceived = this.totalAmount();
  }

  addCash(amount: number): void {
    this.amountReceived = (this.amountReceived || 0) + amount;
  }

  openOpenShiftModal(): void {
    this.openShiftForm.reset({ opening_amount: 200, notes: '' });
    this.showOpenShiftModal.set(true);
  }

  openCloseShiftModal(): void {
    this.countedClosingCash = this.activeShift()?.closing_expected_amount || 0;
    this.closingNotes = '';
    this.showCloseShiftModal.set(true);
  }

  onOpenShiftSubmit(): void {
    if (this.openShiftForm.invalid || !this.selectedBranchId()) return;

    this.submitting.set(true);
    const val = this.openShiftForm.value as any;

    this.posService.openShift({
      branch_id: this.selectedBranchId()!,
      opening_amount: val.opening_amount,
      notes: val.notes,
    }).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.showOpenShiftModal.set(false);
        this.activeShift.set(res.data);
      },
      error: () => this.submitting.set(false),
    });
  }

  onCloseShiftSubmit(): void {
    const shift = this.activeShift();
    if (!shift || this.countedClosingCash === null) return;

    this.submitting.set(true);
    this.posService.closeShift({
      shift_id: shift.id,
      closing_counted_amount: this.countedClosingCash,
      notes: this.closingNotes,
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.showCloseShiftModal.set(false);
        this.activeShift.set(null);
      },
      error: () => this.submitting.set(false),
    });
  }

  onProcessCheckout(): void {
    const branchId = this.selectedBranchId();
    if (!branchId || this.cart().length === 0) return;

    this.submitting.set(true);

    const items = this.cart().map((item) => ({
      product_id: item.product.id,
      quantity: item.quantity,
      unit_price: item.unit_price,
    }));

    this.posService.checkout({
      branch_id: branchId,
      customer_id: this.selectedCustomerId,
      payment_method: this.paymentMethod(),
      amount_received: this.paymentMethod() === 'cash' ? (this.amountReceived || this.totalAmount()) : this.totalAmount(),
      items,
    }).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.lastOrder.set(res.data);
        this.clearCart();
        this.checkActiveShift();
        this.loadCatalog(); // Refresh stock
      },
      error: () => this.submitting.set(false),
    });
  }
}
