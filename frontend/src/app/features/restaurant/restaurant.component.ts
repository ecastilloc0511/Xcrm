import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RestaurantService } from '../../core/services/restaurant.service';
import { TenantService } from '../../core/services/tenant.service';
import {
  RestaurantTable,
  RestaurantOrder,
  RestaurantOrderItem,
} from '../../core/models/restaurant.model';
import { Branch } from '../../core/models/tenant.model';
import { ApiResponse } from '../../core/models/api-response.model';

@Component({
  selector: 'app-restaurant',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 space-y-6 max-w-7xl mx-auto">
      <!-- Header -->
      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#0A1024] p-6 rounded-2xl border border-[#172347] shadow-lg">
        <div>
          <div class="flex items-center gap-3">
            <div class="p-2.5 bg-[#2B7BFF]/10 text-[#2B7BFF] rounded-xl border border-[#2B7BFF]/20">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
              </svg>
            </div>
            <div>
              <h1 class="text-xl font-bold text-white tracking-tight">Restaurante & Comandas</h1>
              <p class="text-xs text-[#8C9BBF]">Control de salón, comandas en tiempo real, pantalla KDS para cocina y facturación con propina.</p>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <!-- View switcher -->
          <div class="bg-[#131B36] p-1 rounded-xl border border-[#1E2B52] flex items-center gap-1 text-xs font-semibold">
            <button
              (click)="activeView.set('floor')"
              [class.bg-[#2B7BFF]]="activeView() === 'floor'"
              [class.text-white]="activeView() === 'floor'"
              [class.text-[#8C9BBF]]="activeView() !== 'floor'"
              class="px-3 py-1.5 rounded-lg transition"
            >
              Salón & Mesas
            </button>
            <button
              (click)="activeView.set('kds')"
              [class.bg-[#2B7BFF]]="activeView() === 'kds'"
              [class.text-white]="activeView() === 'kds'"
              [class.text-[#8C9BBF]]="activeView() !== 'kds'"
              class="px-3 py-1.5 rounded-lg transition flex items-center gap-1.5"
            >
              <span>Pantalla Cocina (KDS)</span>
              @if (pendingKitchenCount() > 0) {
                <span class="w-2 h-2 rounded-full bg-[#FF3347] animate-pulse"></span>
              }
            </button>
          </div>

          <button
            (click)="showNewTableModal.set(true)"
            class="px-3 py-2 bg-[#131B36] hover:bg-[#1C264D] text-white border border-[#1E2B52] rounded-xl text-xs font-semibold flex items-center gap-2 transition"
          >
            <svg class="w-4 h-4 text-[#2B7BFF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
            </svg>
            <span>Nueva Mesa</span>
          </button>
        </div>
      </div>

      <!-- VIEW 1: FLOOR MAP & TABLES -->
      @if (activeView() === 'floor') {
        <!-- Area Selector Tabs -->
        <div class="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            (click)="selectedArea.set('all')"
            [class.bg-[#2B7BFF]]="selectedArea() === 'all'"
            [class.text-white]="selectedArea() === 'all'"
            [class.bg-[#0A1024]]="selectedArea() !== 'all'"
            [class.text-[#8C9BBF]]="selectedArea() !== 'all'"
            class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#172347] transition hover:border-[#2B7BFF]"
          >
            Todas las Áreas ({{ tables().length }})
          </button>
          @for (area of availableAreas(); track area) {
            <button
              (click)="selectedArea.set(area)"
              [class.bg-[#2B7BFF]]="selectedArea() === area"
              [class.text-white]="selectedArea() === area"
              [class.bg-[#0A1024]]="selectedArea() !== area"
              [class.text-[#8C9BBF]]="selectedArea() !== area"
              class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#172347] transition hover:border-[#2B7BFF]"
            >
              {{ area }}
            </button>
          }
        </div>

        <!-- Tables Grid -->
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          @for (table of filteredTables(); track table.id) {
            <div
              (click)="onSelectTable(table)"
              [class.border-emerald-500]="table.status === 'available'"
              [class.bg-emerald-950/20]="table.status === 'available'"
              [class.border-[#FF3347]]="table.status === 'occupied'"
              [class.bg-[#FF3347]/10]="table.status === 'occupied'"
              [class.border-blue-500]="table.status === 'reserved'"
              [class.bg-blue-950/20]="table.status === 'reserved'"
              class="relative p-5 rounded-2xl border bg-[#0A1024] cursor-pointer hover:scale-[1.02] transition shadow-md flex flex-col justify-between min-h-[160px]"
            >
              <div>
                <div class="flex justify-between items-start">
                  <span class="text-xs font-semibold text-[#8C9BBF] uppercase tracking-wider">{{ table.area }}</span>
                  <span
                    [class.text-emerald-400]="table.status === 'available'"
                    [class.bg-emerald-950/40]="table.status === 'available'"
                    [class.border-emerald-500/30]="table.status === 'available'"
                    [class.text-[#FF3347]]="table.status === 'occupied'"
                    [class.bg-[#FF3347]/20]="table.status === 'occupied'"
                    [class.border-[#FF3347]/30]="table.status === 'occupied'"
                    class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border"
                  >
                    {{ table.status === 'available' ? 'Libre' : (table.status === 'occupied' ? 'Ocupada' : table.status) }}
                  </span>
                </div>
                <h3 class="text-2xl font-black text-white mt-1">{{ table.table_number }}</h3>
                <p class="text-xs text-[#8C9BBF] flex items-center gap-1 mt-0.5">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
                  </svg>
                  <span>Capacidad: {{ table.capacity }} personas</span>
                </p>
              </div>

              <!-- Footer with active order details -->
              <div class="mt-4 pt-3 border-t border-[#172347]">
                @if (table.current_order) {
                  <div class="flex justify-between items-center text-xs">
                    <div>
                      <span class="text-[10px] font-mono text-[#8C9BBF] block">{{ table.current_order.order_number }}</span>
                      <span class="text-[#8C9BBF] text-[10px]">{{ table.current_order.diners_count }} comensales</span>
                    </div>
                    <div class="text-right">
                      <span class="text-xs font-black text-emerald-400">
                        {{ currency() }} {{ table.current_order.total_amount | number:'1.2-2' }}
                      </span>
                    </div>
                  </div>
                } @else {
                  <span class="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                    Tocar para abrir mesa
                  </span>
                }
              </div>
            </div>
          }
        </div>
      }

      <!-- VIEW 2: KITCHEN DISPLAY SYSTEM (KDS) -->
      @if (activeView() === 'kds') {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          @for (order of activeOrdersWithItems(); track order.id) {
            <div class="bg-[#0A1024] border border-[#172347] rounded-2xl p-5 shadow-lg flex flex-col justify-between">
              <div>
                <!-- Ticket Header -->
                <div class="flex justify-between items-start pb-3 border-b border-[#172347]">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="text-base font-black text-white">Mesa {{ order.table_number }}</span>
                      <span class="text-xs px-2 py-0.5 rounded bg-[#131B36] text-[#8C9BBF] font-mono">{{ order.order_number }}</span>
                    </div>
                    <span class="text-xs text-[#8C9BBF]">{{ order.area }} • Mesero: {{ order.waiter_name || 'Personal de Turno' }}</span>
                  </div>
                  <span class="text-xs font-mono text-[#38BDF8] bg-[#0E3A52] px-2 py-0.5 rounded">
                    {{ order.diners_count }} comensales
                  </span>
                </div>

                @if (order.notes) {
                  <div class="mt-2.5 p-2 bg-[#1A1F36] rounded-lg text-xs text-amber-300 border border-amber-500/20">
                    <span class="font-bold">Nota de comanda:</span> {{ order.notes }}
                  </div>
                }

                <!-- Items to prepare -->
                <div class="mt-3 space-y-2.5">
                  @for (item of order.items; track item.id) {
                    <div class="p-3 rounded-xl bg-[#131B36] border border-[#1E2B52] flex justify-between items-center gap-3">
                      <div class="flex-1">
                        <div class="flex items-center gap-2">
                          <span class="w-6 h-6 rounded-lg bg-[#2B7BFF]/20 text-[#2B7BFF] font-black text-xs flex items-center justify-center">
                            {{ item.quantity | number:'1.0-0' }}
                          </span>
                          <span class="text-xs font-bold text-white">{{ item.name }}</span>
                        </div>
                        @if (item.kitchen_notes) {
                          <p class="text-[11px] text-[#FF3347] font-semibold mt-1 bg-[#FF3347]/10 px-2 py-0.5 rounded border border-[#FF3347]/20 inline-block">
                            ★ {{ item.kitchen_notes }}
                          </p>
                        }
                      </div>

                      <!-- Action Button for item status -->
                      <div>
                        @if (item.kitchen_status === 'pending') {
                          <button
                            (click)="updateItemStatus(item.id, 'cooking')"
                            class="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-[10px] rounded-lg transition"
                          >
                            Cocinando
                          </button>
                        } @else if (item.kitchen_status === 'cooking') {
                          <button
                            (click)="updateItemStatus(item.id, 'ready')"
                            class="px-2.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-[10px] rounded-lg transition"
                          >
                            Listo
                          </button>
                        } @else if (item.kitchen_status === 'ready') {
                          <button
                            (click)="updateItemStatus(item.id, 'served')"
                            class="px-2.5 py-1.5 bg-[#2B7BFF] hover:bg-blue-600 text-white font-bold text-[10px] rounded-lg transition"
                          >
                            Servido
                          </button>
                        } @else {
                          <span class="text-[10px] text-slate-400 font-semibold">Despachado</span>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>
            </div>
          }
          @if (activeOrdersWithItems().length === 0) {
            <div class="col-span-full py-16 text-center bg-[#0A1024] rounded-2xl border border-[#172347]">
              <svg class="w-12 h-12 text-[#2E3C66] mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
              </svg>
              <h3 class="text-base font-bold text-white">Cocina al día</h3>
              <p class="text-xs text-[#8C9BBF] mt-1">No hay comandas pendientes de preparación en este momento.</p>
            </div>
          }
        </div>
      }

      <!-- MODAL 1: ABRIR MESA -->
      @if (showOpenOrderModal()) {
        <div class="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div class="flex justify-between items-center pb-4 border-b border-[#172347]">
              <div>
                <h3 class="text-base font-bold text-white">Abrir {{ selectedTable()?.table_number }}</h3>
                <span class="text-xs text-[#8C9BBF]">{{ selectedTable()?.area }} • Capacidad: {{ selectedTable()?.capacity }} personas</span>
              </div>
              <button (click)="showOpenOrderModal.set(false)" class="text-[#8C9BBF] hover:text-white">✕</button>
            </div>

            <div class="mt-4 space-y-4">
              <div>
                <label class="block text-xs font-semibold text-[#8C9BBF] mb-1">Número de Comensales</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  [(ngModel)]="dinersCount"
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white text-sm focus:border-[#2B7BFF] outline-hidden"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold text-[#8C9BBF] mb-1">Notas especiales (Opcional)</label>
                <textarea
                  [(ngModel)]="orderNotes"
                  rows="2"
                  placeholder="Ej: Cumpleaños, comensal alérgico al maní, etc."
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white text-sm focus:border-[#2B7BFF] outline-hidden"
                ></textarea>
              </div>

              <div class="pt-3 flex justify-end gap-2">
                <button
                  (click)="showOpenOrderModal.set(false)"
                  class="px-4 py-2 bg-[#131B36] hover:bg-[#1C264D] text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  (click)="confirmOpenOrder()"
                  class="px-5 py-2 bg-[#2B7BFF] hover:bg-blue-600 text-white rounded-xl text-xs font-semibold shadow-md"
                >
                  Abrir Mesa & Generar Comanda
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 2: GESTION DE COMANDA Y CUENTA (MESA OCUPADA) -->
      @if (showOrderDetailsModal()) {
        <div class="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl max-w-2xl w-full p-6 shadow-2xl flex flex-col max-h-[90vh]">
            <div class="flex justify-between items-center pb-4 border-b border-[#172347]">
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="text-lg font-bold text-white">Comanda {{ activeOrder()?.order_number }}</h3>
                  <span class="text-xs bg-[#2B7BFF]/20 text-[#2B7BFF] px-2 py-0.5 rounded font-mono font-bold">
                    Mesa {{ activeOrder()?.table_number }}
                  </span>
                </div>
                <span class="text-xs text-[#8C9BBF]">{{ activeOrder()?.area }} • {{ activeOrder()?.diners_count }} comensales</span>
              </div>
              <button (click)="showOrderDetailsModal.set(false)" class="text-[#8C9BBF] hover:text-white">✕</button>
            </div>

            <!-- Modal Content Split -->
            <div class="flex-1 overflow-y-auto py-4 space-y-4">
              <!-- Item list in order -->
              <div>
                <h4 class="text-xs font-bold uppercase tracking-wider text-[#8C9BBF] mb-2">Platos y Bebidas Ordenados</h4>
                <div class="space-y-2">
                  @for (item of activeOrder()?.items; track item.id) {
                    <div class="p-3 bg-[#131B36] border border-[#1E2B52] rounded-xl flex justify-between items-center text-xs">
                      <div>
                        <div class="flex items-center gap-2">
                          <span class="font-bold text-white">{{ item.quantity }}x {{ item.name }}</span>
                          <span class="text-[10px] px-1.5 py-0.2 rounded font-mono"
                            [class.bg-amber-500/20]="item.kitchen_status === 'cooking'"
                            [class.text-amber-400]="item.kitchen_status === 'cooking'"
                            [class.bg-emerald-500/20]="item.kitchen_status === 'ready'"
                            [class.text-emerald-400]="item.kitchen_status === 'ready'"
                            [class.bg-blue-500/20]="item.kitchen_status === 'served'"
                            [class.text-blue-400]="item.kitchen_status === 'served'"
                            [class.bg-slate-700]="item.kitchen_status === 'pending'"
                            [class.text-slate-300]="item.kitchen_status === 'pending'"
                          >
                            {{ item.kitchen_status }}
                          </span>
                        </div>
                        @if (item.kitchen_notes) {
                          <span class="text-[11px] text-[#FF3347] block mt-0.5">Nota: {{ item.kitchen_notes }}</span>
                        }
                      </div>
                      <div class="font-mono font-bold text-white text-right">
                        {{ currency() }} {{ item.subtotal | number:'1.2-2' }}
                      </div>
                    </div>
                  }
                  @if (!activeOrder()?.items || activeOrder()?.items?.length === 0) {
                    <div class="p-4 bg-[#131B36]/50 rounded-xl text-center text-xs text-[#8C9BBF]">
                      No hay platos agregados todavía a esta mesa.
                    </div>
                  }
                </div>
              </div>

              <!-- Quick Add Item Form -->
              <div class="p-4 bg-[#070B1A] border border-[#172347] rounded-xl">
                <h4 class="text-xs font-bold uppercase tracking-wider text-[#2B7BFF] mb-2">+ Agregar Plato o Bebida</h4>
                <div class="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <div class="md:col-span-2">
                    <input
                      type="text"
                      placeholder="Nombre del plato / bebida"
                      [(ngModel)]="newItemName"
                      class="w-full bg-[#131B36] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-xs text-white outline-hidden focus:border-[#2B7BFF]"
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      placeholder="Cantidad"
                      min="1"
                      [(ngModel)]="newItemQuantity"
                      class="w-full bg-[#131B36] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-xs text-white outline-hidden focus:border-[#2B7BFF]"
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      placeholder="Precio"
                      min="0"
                      [(ngModel)]="newItemPrice"
                      class="w-full bg-[#131B36] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-xs text-white outline-hidden focus:border-[#2B7BFF]"
                    />
                  </div>
                </div>
                <div class="mt-2 flex gap-2">
                  <input
                    type="text"
                    placeholder="Instrucciones para cocina (ej: Poco cocido, sin salsa)"
                    [(ngModel)]="newItemNotes"
                    class="flex-1 bg-[#131B36] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-xs text-white outline-hidden focus:border-[#2B7BFF]"
                  />
                  <button
                    (click)="addItemToActiveOrder()"
                    class="px-3 py-1.5 bg-[#2B7BFF] hover:bg-blue-600 text-white rounded-lg text-xs font-semibold"
                  >
                    Mandar a Cocina
                  </button>
                </div>
              </div>
            </div>

            <!-- Footer: Totals and Bill Button -->
            <div class="pt-4 border-t border-[#172347] flex justify-between items-center">
              <div>
                <span class="text-xs text-[#8C9BBF] block">Subtotal: {{ currency() }} {{ activeOrder()?.subtotal | number:'1.2-2' }}</span>
                <span class="text-xs text-[#8C9BBF] block">IVA SAT (12%): {{ currency() }} {{ activeOrder()?.tax_amount | number:'1.2-2' }}</span>
                <span class="text-base font-black text-emerald-400">Total: {{ currency() }} {{ activeOrder()?.total_amount | number:'1.2-2' }}</span>
              </div>

              <div class="flex gap-2">
                <button
                  (click)="openBillingModal()"
                  class="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
                >
                  Cobrar y Liberar Mesa
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 3: COBRAR Y LIQUIDAR (CON PROPINA) -->
      @if (showBillingModal()) {
        <div class="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 class="text-base font-bold text-white mb-1">Cierre de Cuenta & Facturación</h3>
            <span class="text-xs text-[#8C9BBF] block mb-4">Mesa {{ activeOrder()?.table_number }} • Comanda {{ activeOrder()?.order_number }}</span>

            <!-- Desglose -->
            <div class="p-3 bg-[#131B36] rounded-xl space-y-1.5 text-xs text-[#8C9BBF] mb-4">
              <div class="flex justify-between">
                <span>Subtotal Neto:</span>
                <span class="font-mono text-white">{{ currency() }} {{ activeOrder()?.subtotal | number:'1.2-2' }}</span>
              </div>
              <div class="flex justify-between">
                <span>IVA SAT Guatemala (12%):</span>
                <span class="font-mono text-white">{{ currency() }} {{ activeOrder()?.tax_amount | number:'1.2-2' }}</span>
              </div>
            </div>

            <!-- Propina -->
            <div class="mb-4">
              <label class="block text-xs font-semibold text-[#8C9BBF] mb-1.5">Propina Voluntaria</label>
              <div class="grid grid-cols-4 gap-2">
                <button
                  (click)="tipPercentage.set(0)"
                  [class.bg-[#2B7BFF]]="tipPercentage() === 0"
                  [class.text-white]="tipPercentage() === 0"
                  [class.bg-[#131B36]]="tipPercentage() !== 0"
                  class="py-2 rounded-xl text-xs font-semibold border border-[#1E2B52]"
                >
                  0%
                </button>
                <button
                  (click)="tipPercentage.set(5)"
                  [class.bg-[#2B7BFF]]="tipPercentage() === 5"
                  [class.text-white]="tipPercentage() === 5"
                  [class.bg-[#131B36]]="tipPercentage() !== 5"
                  class="py-2 rounded-xl text-xs font-semibold border border-[#1E2B52]"
                >
                  5%
                </button>
                <button
                  (click)="tipPercentage.set(10)"
                  [class.bg-[#2B7BFF]]="tipPercentage() === 10"
                  [class.text-white]="tipPercentage() === 10"
                  [class.bg-[#131B36]]="tipPercentage() !== 10"
                  class="py-2 rounded-xl text-xs font-semibold border border-[#1E2B52]"
                >
                  10% (Sugerida)
                </button>
                <button
                  (click)="tipPercentage.set(15)"
                  [class.bg-[#2B7BFF]]="tipPercentage() === 15"
                  [class.text-white]="tipPercentage() === 15"
                  [class.bg-[#131B36]]="tipPercentage() !== 15"
                  class="py-2 rounded-xl text-xs font-semibold border border-[#1E2B52]"
                >
                  15%
                </button>
              </div>
            </div>

            <!-- Gran Total -->
            <div class="p-4 bg-emerald-950/30 border border-emerald-500/30 rounded-xl mb-4 flex justify-between items-center">
              <div>
                <span class="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">Total a Cobrar</span>
                <span class="text-2xl font-black text-white">
                  {{ currency() }} {{ computedFinalTotal() | number:'1.2-2' }}
                </span>
              </div>
              <span class="text-xs text-emerald-300 font-mono">
                Propina: +{{ currency() }} {{ computedTipAmount() | number:'1.2-2' }}
              </span>
            </div>

            <div class="flex justify-end gap-2">
              <button
                (click)="showBillingModal.set(false)"
                class="px-4 py-2 bg-[#131B36] text-slate-300 rounded-xl text-xs font-semibold"
              >
                Volver
              </button>
              <button
                (click)="confirmBillOrder()"
                class="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg"
              >
                Confirmar Cobro & Liberar Mesa
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 4: NUEVA MESA -->
      @if (showNewTableModal()) {
        <div class="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <h3 class="text-base font-bold text-white mb-3">Nueva Mesa para Salón</h3>
            <div class="space-y-3 text-xs">
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Área o Sección</label>
                <input
                  type="text"
                  [(ngModel)]="newTableArea"
                  placeholder="Ej: Salón Principal, Terraza, VIP"
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                />
              </div>
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Identificador / Número</label>
                <input
                  type="text"
                  [(ngModel)]="newTableNumber"
                  placeholder="Ej: Mesa 1, T-04, Barra 2"
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                />
              </div>
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Capacidad Máxima</label>
                <input
                  type="number"
                  min="1"
                  [(ngModel)]="newTableCapacity"
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                />
              </div>
            </div>

            <div class="pt-4 flex justify-end gap-2">
              <button
                (click)="showNewTableModal.set(false)"
                class="px-4 py-2 bg-[#131B36] text-slate-300 rounded-xl text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                (click)="saveNewTable()"
                class="px-4 py-2 bg-[#2B7BFF] hover:bg-blue-600 text-white rounded-xl text-xs font-semibold"
              >
                Guardar Mesa
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class RestaurantComponent implements OnInit {
  private readonly restaurantService = inject(RestaurantService);
  private readonly tenantService = inject(TenantService);
  private readonly http = inject(HttpClient);

  readonly branches = signal<Branch[]>([]);
  readonly selectedBranchId = signal<string>('');

  readonly activeView = signal<'floor' | 'kds'>('floor');
  readonly tables = signal<RestaurantTable[]>([]);
  readonly selectedArea = signal<string>('all');

  // Modals & Active selections
  readonly showOpenOrderModal = signal(false);
  readonly showOrderDetailsModal = signal(false);
  readonly showBillingModal = signal(false);
  readonly showNewTableModal = signal(false);

  readonly selectedTable = signal<RestaurantTable | null>(null);
  readonly activeOrder = signal<RestaurantOrder | null>(null);

  // Open order form
  dinersCount = 2;
  orderNotes = '';

  // Add item form
  newItemName = '';
  newItemQuantity = 1;
  newItemPrice = 50.0;
  newItemNotes = '';

  // Billing form
  readonly tipPercentage = signal<number>(10);

  // New Table form
  newTableArea = 'Salón Principal';
  newTableNumber = 'Mesa 1';
  newTableCapacity = 4;

  readonly currency = computed(() => this.tenantService.currentTenant()?.currency ?? 'GTQ');

  readonly availableAreas = computed(() => {
    const areas = new Set<string>();
    this.tables().forEach((t) => {
      if (t.area) areas.add(t.area);
    });
    return Array.from(areas);
  });

  readonly filteredTables = computed(() => {
    const area = this.selectedArea();
    if (area === 'all') return this.tables();
    return this.tables().filter((t) => t.area === area);
  });

  readonly activeOrdersWithItems = computed(() => {
    return this.tables()
      .filter((t) => t.status === 'occupied' && t.current_order)
      .map((t) => t.current_order!);
  });

  readonly pendingKitchenCount = computed(() => {
    let count = 0;
    for (const order of this.activeOrdersWithItems()) {
      if (order.items) {
        count += order.items.filter((i) => i.kitchen_status === 'pending' || i.kitchen_status === 'cooking').length;
      }
    }
    return count;
  });

  readonly computedTipAmount = computed(() => {
    const order = this.activeOrder();
    if (!order) return 0;
    const subtotal = order.subtotal ?? 0;
    return (subtotal * this.tipPercentage()) / 100;
  });

  readonly computedFinalTotal = computed(() => {
    const order = this.activeOrder();
    if (!order) return 0;
    const subtotal = order.subtotal ?? 0;
    const tax = order.tax_amount ?? 0;
    return subtotal + tax + this.computedTipAmount();
  });

  ngOnInit(): void {
    this.http.get<ApiResponse<Branch[]>>('/api/v1/branches').subscribe({
      next: (res) => {
        const branchList = res.data ?? [];
        this.branches.set(branchList);
        if (branchList.length > 0) {
          this.selectedBranchId.set(branchList[0].id);
        }
      },
    });
    this.loadTables();
  }

  loadTables(): void {
    this.restaurantService.getTables().subscribe({
      next: (res) => {
        this.tables.set(res.data);
      },
    });
  }

  onSelectTable(table: RestaurantTable): void {
    this.selectedTable.set(table);
    if (table.status === 'available') {
      this.dinersCount = table.capacity ?? 2;
      this.orderNotes = '';
      this.showOpenOrderModal.set(true);
    } else if (table.current_order) {
      this.activeOrder.set(table.current_order);
      this.showOrderDetailsModal.set(true);
    }
  }

  confirmOpenOrder(): void {
    const table = this.selectedTable();
    if (!table) return;

    this.restaurantService
      .openOrder({
        branch_id: table.branch_id,
        table_id: table.id,
        diners_count: this.dinersCount,
        notes: this.orderNotes,
      })
      .subscribe({
        next: (res) => {
          this.showOpenOrderModal.set(false);
          this.loadTables();
          this.activeOrder.set(res.data);
          this.showOrderDetailsModal.set(true);
        },
      });
  }

  addItemToActiveOrder(): void {
    const order = this.activeOrder();
    if (!order || !this.newItemName.trim()) return;

    this.restaurantService
      .addItems(order.id, [
        {
          name: this.newItemName,
          quantity: this.newItemQuantity,
          unit_price: this.newItemPrice,
          kitchen_notes: this.newItemNotes,
        },
      ])
      .subscribe({
        next: (res) => {
          this.activeOrder.set(res.data);
          this.newItemName = '';
          this.newItemQuantity = 1;
          this.newItemNotes = '';
          this.loadTables();
        },
      });
  }

  updateItemStatus(itemId: number, newStatus: 'pending' | 'cooking' | 'ready' | 'served'): void {
    this.restaurantService.updateKitchenStatus(itemId, newStatus).subscribe({
      next: () => {
        this.loadTables();
      },
    });
  }

  openBillingModal(): void {
    this.showOrderDetailsModal.set(false);
    this.showBillingModal.set(true);
  }

  confirmBillOrder(): void {
    const order = this.activeOrder();
    if (!order) return;

    this.restaurantService
      .billOrder(order.id, {
        tip_percentage: this.tipPercentage(),
      })
      .subscribe({
        next: () => {
          this.showBillingModal.set(false);
          this.activeOrder.set(null);
          this.selectedTable.set(null);
          this.loadTables();
        },
      });
  }

  saveNewTable(): void {
    const branchId = this.selectedBranchId() || this.tables()[0]?.branch_id;
    if (!branchId) return;

    this.restaurantService
      .createTable({
        branch_id: branchId,
        area: this.newTableArea,
        table_number: this.newTableNumber,
        capacity: this.newTableCapacity,
      })
      .subscribe({
        next: () => {
          this.showNewTableModal.set(false);
          this.loadTables();
        },
      });
  }
}
