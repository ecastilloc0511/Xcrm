import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { InventoryService } from '../../../core/services/inventory.service';
import {
  Product,
  ProductCategory,
  InventoryMovement,
  ProductType,
} from '../../../core/models/inventory.model';
import { Branch } from '../../../core/models/tenant.model';
import { ApiResponse } from '../../../core/models/api-response.model';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto pb-12">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-xl font-bold text-slate-100 tracking-tight">Catálogo de Productos & Inventario</h1>
            <span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#102A43] text-[#38BDF8] border border-[#172347]">
              Multialmacén
            </span>
          </div>
          <p class="text-xs text-[#8C9BBF] mt-1">
            Control de existencias por sucursal, lista de precios en Quetzales (GTQ), alertas de stock mínimo y kardex auditado.
          </p>
        </div>

        <div class="flex items-center gap-2.5">
          <button
            (click)="openCategoryModal()"
            class="px-3.5 py-2 rounded-lg bg-[#131B36] hover:bg-[#1C284C] text-[#B8C2DA] border border-[#1E293B] text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
          >
            <svg class="w-3.5 h-3.5 text-[#38BDF8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
            </svg>
            Nueva Categoría
          </button>

          <button
            (click)="openCreateModal()"
            class="px-4 py-2 rounded-lg bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-semibold transition shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
            </svg>
            Nuevo Producto / Servicio
          </button>
        </div>
      </div>

      <!-- KPI Summary Cards -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div class="bg-[#0B1021] border border-[#172347] rounded-xl p-4 shadow-xs">
          <div class="text-[11px] font-semibold text-[#8C9BBF] uppercase tracking-wider">Total Catálogo</div>
          <div class="text-2xl font-bold text-white mt-1">{{ totalProductsCount() }}</div>
          <div class="text-[11px] text-[#38BDF8] mt-1">{{ physicalProductsCount() }} físicos · {{ serviceProductsCount() }} servicios</div>
        </div>

        <div class="bg-[#0B1021] border border-[#172347] rounded-xl p-4 shadow-xs">
          <div class="text-[11px] font-semibold text-[#8C9BBF] uppercase tracking-wider">Existencias Totales</div>
          <div class="text-2xl font-bold text-white mt-1">{{ totalStockUnits() | number:'1.0-2' }} <span class="text-xs font-normal text-[#8C9BBF]">unidades</span></div>
          <div class="text-[11px] text-emerald-400 mt-1">Repartidas en {{ branches().length }} sucursales</div>
        </div>

        <div class="bg-[#0B1021] border border-[#172347] rounded-xl p-4 shadow-xs">
          <div class="text-[11px] font-semibold text-[#8C9BBF] uppercase tracking-wider">Valorización de Stock</div>
          <div class="text-2xl font-bold text-[#2B7BFF] mt-1">Q{{ totalValuation() | number:'1.2-2' }}</div>
          <div class="text-[11px] text-[#8C9BBF] mt-1">Costo total inventariado</div>
        </div>

        <div class="bg-[#0B1021] border border-[#172347] rounded-xl p-4 shadow-xs">
          <div class="text-[11px] font-semibold text-[#8C9BBF] uppercase tracking-wider">Alertas de Stock</div>
          <div
            class="text-2xl font-bold mt-1"
            [ngClass]="lowStockAlertCount() > 0 ? 'text-[#FF3347]' : 'text-emerald-400'"
          >
            {{ lowStockAlertCount() }}
          </div>
          <div class="text-[11px] text-[#8C9BBF] mt-1">Productos por debajo del mínimo</div>
        </div>
      </div>

      <!-- Alert banners -->
      @if (successMessage()) {
        <div class="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center justify-between">
          <span>{{ successMessage() }}</span>
          <button (click)="successMessage.set(null)" class="text-emerald-400 hover:text-emerald-200 cursor-pointer font-bold">&times;</button>
        </div>
      }
      @if (errorMessage()) {
        <div class="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center justify-between">
          <span>{{ errorMessage() }}</span>
          <button (click)="errorMessage.set(null)" class="text-rose-400 hover:text-rose-200 cursor-pointer font-bold">&times;</button>
        </div>
      }

      <!-- Search and Filter Bar -->
      <div class="bg-[#0B1021] border border-[#172347] rounded-xl p-3.5 flex flex-col md:flex-row items-center justify-between gap-3 shadow-xs">
        <div class="flex-1 w-full md:w-auto relative">
          <svg class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#627096]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
          </svg>
          <input
            type="text"
            [ngModel]="searchQuery()"
            (ngModelChange)="onSearchChange($event)"
            placeholder="Buscar por código SKU, código de barra o nombre..."
            class="w-full pl-9 pr-4 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white placeholder-[#627096] focus:outline-hidden focus:border-[#2B7BFF]"
          />
        </div>

        <div class="flex items-center gap-2 w-full md:w-auto">
          <!-- Category Filter -->
          <select
            [ngModel]="selectedCategoryFilter()"
            (ngModelChange)="selectedCategoryFilter.set($event); loadProducts()"
            class="px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-[#B8C2DA] focus:outline-hidden focus:border-[#2B7BFF]"
          >
            <option value="">Todas las categorías</option>
            @for (cat of categories(); track cat.id) {
              <option [value]="cat.id">{{ cat.name }}</option>
            }
          </select>

          <!-- Type Filter -->
          <select
            [ngModel]="selectedTypeFilter()"
            (ngModelChange)="selectedTypeFilter.set($event); loadProducts()"
            class="px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-[#B8C2DA] focus:outline-hidden focus:border-[#2B7BFF]"
          >
            <option value="">Todos los tipos</option>
            <option value="product">Solo Productos Físicos</option>
            <option value="service">Solo Servicios</option>
          </select>
        </div>
      </div>

      <!-- Main Products Table -->
      <div class="bg-[#0B1021] border border-[#172347] rounded-xl overflow-hidden shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-[#B8C2DA]">
            <thead class="bg-[#070B1A] text-[11px] font-semibold uppercase tracking-wider text-[#627096] border-b border-[#172347]">
              <tr>
                <th class="py-3 px-4">SKU / Código</th>
                <th class="py-3 px-4">Nombre / Categoría</th>
                <th class="py-3 px-4">Tipo</th>
                <th class="py-3 px-4 text-right">Costo / Venta</th>
                <th class="py-3 px-4 text-center">Stock Actual</th>
                <th class="py-3 px-4 text-center">Estado</th>
                <th class="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#172347]">
              @if (loading()) {
                <tr>
                  <td colspan="7" class="py-12 text-center text-[#8C9BBF]">
                    <div class="flex items-center justify-center gap-2">
                      <div class="w-4 h-4 border-2 border-[#2B7BFF] border-t-transparent rounded-full animate-spin"></div>
                      <span>Cargando catálogo de productos...</span>
                    </div>
                  </td>
                </tr>
              } @else if (products().length === 0) {
                <tr>
                  <td colspan="7" class="py-12 text-center text-[#8C9BBF]">
                    No se encontraron productos registrados en este filtro.
                  </td>
                </tr>
              } @else {
                @for (prod of products(); track prod.id) {
                  <tr class="hover:bg-[#0F172A] transition">
                    <td class="py-3.5 px-4 font-mono font-medium text-white">
                      {{ prod.sku }}
                      @if (prod.barcode) {
                        <div class="text-[10px] text-[#627096] font-mono">{{ prod.barcode }}</div>
                      }
                    </td>

                    <td class="py-3.5 px-4">
                      <div class="font-semibold text-white">{{ prod.name }}</div>
                      <div class="text-[11px] text-[#38BDF8]">
                        {{ prod.category_name || 'Sin categoría' }}
                        <span class="text-[#627096]">· {{ prod.unit_of_measure }}</span>
                      </div>
                    </td>

                    <td class="py-3.5 px-4">
                      @if (prod.type === 'product') {
                        <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-[#102A43] text-[#38BDF8] border border-[#1E3A5F]">
                          Producto Físico
                        </span>
                      } @else {
                        <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-[#2A1838] text-[#D8B4FE] border border-[#482068]">
                          Servicio
                        </span>
                      }
                    </td>

                    <td class="py-3.5 px-4 text-right">
                      <div class="font-bold text-white">Q{{ prod.sale_price | number:'1.2-2' }}</div>
                      <div class="text-[10px] text-[#8C9BBF]">Costo: Q{{ prod.cost_price | number:'1.2-2' }}</div>
                    </td>

                    <td class="py-3.5 px-4 text-center">
                      @if (prod.type === 'service') {
                        <span class="text-[#627096] italic">N/A</span>
                      } @else {
                        <div
                          class="font-bold text-sm"
                          [ngClass]="prod.min_stock_alert > 0 && prod.total_stock <= prod.min_stock_alert ? 'text-[#FF3347]' : 'text-white'"
                        >
                          {{ prod.total_stock | number:'1.0-2' }}
                        </div>
                        @if (prod.min_stock_alert > 0) {
                          <div class="text-[10px] text-[#627096]">Mín: {{ prod.min_stock_alert }}</div>
                        }
                      }
                    </td>

                    <td class="py-3.5 px-4 text-center">
                      @if (prod.type === 'service') {
                        <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-950/60 text-emerald-400 border border-emerald-800">
                          Disponible
                        </span>
                      } @else if (prod.total_stock <= 0) {
                        <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-[#381014] text-[#FF5A69] border border-[#5C161D]">
                          Agotado
                        </span>
                      } @else if (prod.min_stock_alert > 0 && prod.total_stock <= prod.min_stock_alert) {
                        <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-[#38260F] text-[#FBBF24] border border-[#5C3F16]">
                          Stock Bajo
                        </span>
                      } @else {
                        <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-[#0A2E1D] text-[#34D399] border border-[#14532D]">
                          Normal
                        </span>
                      }
                    </td>

                    <td class="py-3.5 px-4 text-right space-x-1">
                      @if (prod.type === 'product') {
                        <button
                          (click)="openAdjustModal(prod)"
                          title="Ajustar existencias / entrada / salida"
                          class="px-2.5 py-1 rounded bg-[#131B36] hover:bg-[#1C284C] text-[#38BDF8] border border-[#1E293B] text-[11px] font-medium transition cursor-pointer"
                        >
                          Ajustar
                        </button>
                      }

                      <button
                        (click)="openKardexModal(prod)"
                        title="Ver historial de movimientos (Kardex)"
                        class="px-2.5 py-1 rounded bg-[#131B36] hover:bg-[#1C284C] text-[#B8C2DA] border border-[#1E293B] text-[11px] font-medium transition cursor-pointer"
                      >
                        Kardex
                      </button>

                      <button
                        (click)="deleteProduct(prod)"
                        title="Eliminar producto"
                        class="px-2 py-1 rounded bg-[#381014] hover:bg-[#5C161D] text-[#FF5A69] border border-[#5C161D] text-[11px] font-medium transition cursor-pointer"
                      >
                        &times;
                      </button>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- MODAL: CREAR PRODUCTO / SERVICIO -->
      @if (showCreateModal()) {
        <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="bg-[#0B1021] border border-[#172347] rounded-xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[#172347] pb-3">
              <h2 class="text-sm font-bold text-white uppercase tracking-wider">Nuevo Producto o Servicio</h2>
              <button (click)="showCreateModal.set(false)" class="text-[#8C9BBF] hover:text-white cursor-pointer font-bold text-lg">&times;</button>
            </div>

            <form [formGroup]="productForm" (ngSubmit)="onCreateProduct()" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <!-- Tipo -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Tipo de Elemento</label>
                  <select
                    formControlName="type"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  >
                    <option value="product">Producto Físico (con inventario)</option>
                    <option value="service">Servicio / Intangible</option>
                  </select>
                </div>

                <!-- Categoría -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Categoría</label>
                  <select
                    formControlName="category_id"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  >
                    <option [value]="null">Sin categoría asignada</option>
                    @for (cat of categories(); track cat.id) {
                      <option [value]="cat.id">{{ cat.name }}</option>
                    }
                  </select>
                </div>

                <!-- SKU -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Código SKU *</label>
                  <input
                    type="text"
                    formControlName="sku"
                    placeholder="ej. PROD-001"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white uppercase font-mono focus:outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>

                <!-- Código de Barras -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Código de Barras (Opcional)</label>
                  <input
                    type="text"
                    formControlName="barcode"
                    placeholder="ej. 7401234567890"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white font-mono focus:outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>

                <!-- Nombre -->
                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Nombre Comercial *</label>
                  <input
                    type="text"
                    formControlName="name"
                    placeholder="ej. Router Empresarial WiFi 6 Dual Band"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>

                <!-- Precio Costo -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Precio de Costo (Q) *</label>
                  <input
                    type="number"
                    step="0.01"
                    formControlName="cost_price"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>

                <!-- Precio Venta -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Precio de Venta (Q) *</label>
                  <input
                    type="number"
                    step="0.01"
                    formControlName="sale_price"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>

                <!-- Unidad de Medida -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Unidad SAT</label>
                  <select
                    formControlName="unit_of_measure"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  >
                    <option value="UND">UND - Unidad</option>
                    <option value="SER">SER - Servicio</option>
                    <option value="PAQ">PAQ - Paquete</option>
                    <option value="MTR">MTR - Metros</option>
                    <option value="KG">KG - Kilogramos</option>
                  </select>
                </div>

                <!-- Alerta Mínima -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Alerta Stock Mínimo</label>
                  <input
                    type="number"
                    formControlName="min_stock_alert"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>

                <!-- Sección Inventario Inicial si es físico -->
                @if (productForm.get('type')?.value === 'product') {
                  <div class="sm:col-span-2 pt-2 border-t border-[#172347]">
                    <div class="text-[11px] font-bold text-[#38BDF8] uppercase tracking-wider mb-2">
                      Existencia Inicial en Almacén (Opcional)
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Cantidad Inicial</label>
                        <input
                          type="number"
                          formControlName="initial_stock"
                          placeholder="0.00"
                          class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                        />
                      </div>
                      <div>
                        <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Sucursal / Bodega</label>
                        <select
                          formControlName="initial_branch_id"
                          class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                        >
                          <option [value]="null">Seleccionar sucursal...</option>
                          @for (br of branches(); track br.id) {
                            <option [value]="br.id">{{ br.name }} ({{ br.code }})</option>
                          }
                        </select>
                      </div>
                    </div>
                  </div>
                }
              </div>

              <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-[#172347]">
                <button
                  type="button"
                  (click)="showCreateModal.set(false)"
                  class="px-4 py-2 rounded-lg bg-[#131B36] text-[#B8C2DA] text-xs font-semibold hover:bg-[#1C284C] transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="productForm.invalid || submitting()"
                  class="px-4 py-2 rounded-lg bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  {{ submitting() ? 'Guardando...' : 'Crear Producto' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- MODAL: AJUSTAR STOCK -->
      @if (showAdjustModal() && selectedProduct()) {
        <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="bg-[#0B1021] border border-[#172347] rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[#172347] pb-3">
              <div>
                <h2 class="text-sm font-bold text-white uppercase tracking-wider">Ajuste de Stock</h2>
                <div class="text-xs text-[#38BDF8] font-mono mt-0.5">{{ selectedProduct()?.sku }} · {{ selectedProduct()?.name }}</div>
              </div>
              <button (click)="showAdjustModal.set(false)" class="text-[#8C9BBF] hover:text-white cursor-pointer font-bold text-lg">&times;</button>
            </div>

            <form [formGroup]="adjustForm" (ngSubmit)="onAdjustStock()" class="space-y-4">
              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Sucursal / Almacén *</label>
                <select
                  formControlName="branch_id"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                >
                  @for (br of branches(); track br.id) {
                    <option [value]="br.id">{{ br.name }} ({{ br.code }})</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Tipo de Movimiento *</label>
                <select
                  formControlName="type"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                >
                  <option value="entry">Entrada (+) Ingreso por compra / recepción</option>
                  <option value="exit">Salida (-) Despacho / merma / daño</option>
                  <option value="adjustment">Ajuste Manual (+/-) Conteo físico</option>
                </select>
              </div>

              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Cantidad *</label>
                <input
                  type="number"
                  step="1"
                  formControlName="quantity"
                  placeholder="ej. 10"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white font-mono focus:outline-hidden focus:border-[#2B7BFF]"
                />
              </div>

              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Motivo / Notas de Auditoría</label>
                <textarea
                  formControlName="notes"
                  rows="2"
                  placeholder="ej. Ajuste por conteo físico mensual o recepción de factura"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                ></textarea>
              </div>

              <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-[#172347]">
                <button
                  type="button"
                  (click)="showAdjustModal.set(false)"
                  class="px-4 py-2 rounded-lg bg-[#131B36] text-[#B8C2DA] text-xs font-semibold hover:bg-[#1C284C] transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="adjustForm.invalid || submitting()"
                  class="px-4 py-2 rounded-lg bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  {{ submitting() ? 'Procesando...' : 'Registrar Movimiento' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- MODAL: KARDEX DE MOVIMIENTOS -->
      @if (showKardexModal() && selectedProduct()) {
        <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="bg-[#0B1021] border border-[#172347] rounded-xl max-w-3xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div class="flex items-center justify-between border-b border-[#172347] pb-3 shrink-0">
              <div>
                <h2 class="text-sm font-bold text-white uppercase tracking-wider">Kardex de Movimientos Auditados</h2>
                <div class="text-xs text-[#38BDF8] font-mono mt-0.5">
                  {{ selectedProduct()?.sku }} · {{ selectedProduct()?.name }} · Stock Actual: {{ selectedProduct()?.total_stock }}
                </div>
              </div>
              <button (click)="showKardexModal.set(false)" class="text-[#8C9BBF] hover:text-white cursor-pointer font-bold text-lg">&times;</button>
            </div>

            <div class="overflow-y-auto flex-1">
              @if (kardexMovements().length === 0) {
                <div class="py-12 text-center text-[#8C9BBF] text-xs">
                  No se registran movimientos para este producto aún.
                </div>
              } @else {
                <table class="w-full text-left text-xs text-[#B8C2DA]">
                  <thead class="bg-[#070B1A] text-[10px] font-semibold uppercase tracking-wider text-[#627096] border-b border-[#172347] sticky top-0">
                    <tr>
                      <th class="py-2.5 px-3">Fecha</th>
                      <th class="py-2.5 px-3">Sucursal</th>
                      <th class="py-2.5 px-3">Tipo</th>
                      <th class="py-2.5 px-3 text-right">Cantidad</th>
                      <th class="py-2.5 px-3 text-right">Saldo</th>
                      <th class="py-2.5 px-3">Notas</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#172347]">
                    @for (mov of kardexMovements(); track mov.id) {
                      <tr class="hover:bg-[#0F172A] transition">
                        <td class="py-2.5 px-3 font-mono text-[11px] text-white">
                          {{ mov.created_at | date:'dd/MM/yyyy HH:mm' }}
                        </td>
                        <td class="py-2.5 px-3 text-[#38BDF8]">{{ mov.branch_name }}</td>
                        <td class="py-2.5 px-3">
                          @if (mov.type === 'entry') {
                            <span class="text-emerald-400 font-semibold uppercase text-[10px]">Entrada</span>
                          } @else if (mov.type === 'exit' || mov.type === 'sale') {
                            <span class="text-[#FF3347] font-semibold uppercase text-[10px]">Salida</span>
                          } @else {
                            <span class="text-[#FBBF24] font-semibold uppercase text-[10px]">Ajuste</span>
                          }
                        </td>
                        <td
                          class="py-2.5 px-3 text-right font-mono font-bold"
                          [ngClass]="mov.quantity >= 0 ? 'text-emerald-400' : 'text-[#FF3347]'"
                        >
                          {{ mov.quantity >= 0 ? '+' : '' }}{{ mov.quantity | number:'1.0-2' }}
                        </td>
                        <td class="py-2.5 px-3 text-right font-mono text-white font-semibold">
                          {{ mov.stock_after | number:'1.0-2' }}
                        </td>
                        <td class="py-2.5 px-3 text-[11px] text-[#8C9BBF] max-w-[200px] truncate" [title]="mov.notes || ''">
                          {{ mov.notes || '—' }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              }
            </div>

            <div class="flex items-center justify-end pt-3 border-t border-[#172347] shrink-0">
              <button
                (click)="showKardexModal.set(false)"
                class="px-4 py-2 rounded-lg bg-[#131B36] text-[#B8C2DA] text-xs font-semibold hover:bg-[#1C284C] transition cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL: NUEVA CATEGORÍA -->
      @if (showCategoryModal()) {
        <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="bg-[#0B1021] border border-[#172347] rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[#172347] pb-3">
              <h2 class="text-sm font-bold text-white uppercase tracking-wider">Nueva Categoría</h2>
              <button (click)="showCategoryModal.set(false)" class="text-[#8C9BBF] hover:text-white cursor-pointer font-bold text-lg">&times;</button>
            </div>

            <form [formGroup]="categoryForm" (ngSubmit)="onCreateCategory()" class="space-y-4">
              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Nombre de la Categoría *</label>
                <input
                  type="text"
                  formControlName="name"
                  placeholder="ej. Servidores & Redes"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                />
              </div>

              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Código (Opcional)</label>
                <input
                  type="text"
                  formControlName="code"
                  placeholder="ej. CAT-REDES"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white font-mono uppercase focus:outline-hidden focus:border-[#2B7BFF]"
                />
              </div>

              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Descripción</label>
                <textarea
                  formControlName="description"
                  rows="2"
                  placeholder="Descripción opcional"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                ></textarea>
              </div>

              <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-[#172347]">
                <button
                  type="button"
                  (click)="showCategoryModal.set(false)"
                  class="px-4 py-2 rounded-lg bg-[#131B36] text-[#B8C2DA] text-xs font-semibold hover:bg-[#1C284C] transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="categoryForm.invalid || submitting()"
                  class="px-4 py-2 rounded-lg bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  {{ submitting() ? 'Creando...' : 'Crear Categoría' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class ProductsComponent implements OnInit {
  private readonly inventoryService = inject(InventoryService);
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);

  readonly products = signal<Product[]>([]);
  readonly categories = signal<ProductCategory[]>([]);
  readonly branches = signal<Branch[]>([]);
  readonly kardexMovements = signal<InventoryMovement[]>([]);

  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly showCreateModal = signal(false);
  readonly showAdjustModal = signal(false);
  readonly showKardexModal = signal(false);
  readonly showCategoryModal = signal(false);

  readonly selectedProduct = signal<Product | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly searchQuery = signal('');
  readonly selectedCategoryFilter = signal('');
  readonly selectedTypeFilter = signal('');

  // Computed metrics
  readonly totalProductsCount = computed(() => this.products().length);
  readonly physicalProductsCount = computed(() => this.products().filter((p) => p.type === 'product').length);
  readonly serviceProductsCount = computed(() => this.products().filter((p) => p.type === 'service').length);
  readonly totalStockUnits = computed(() =>
    this.products().reduce((acc, p) => acc + (p.type === 'product' ? p.total_stock : 0), 0)
  );
  readonly totalValuation = computed(() =>
    this.products().reduce((acc, p) => acc + (p.type === 'product' ? p.total_stock * p.cost_price : 0), 0)
  );
  readonly lowStockAlertCount = computed(() =>
    this.products().filter((p) => p.type === 'product' && p.min_stock_alert > 0 && p.total_stock <= p.min_stock_alert).length
  );

  readonly productForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    sku: ['', [Validators.required, Validators.maxLength(60)]],
    barcode: [''],
    category_id: [null as number | null],
    type: ['product' as ProductType, [Validators.required]],
    unit_of_measure: ['UND'],
    cost_price: [0, [Validators.required, Validators.min(0)]],
    sale_price: [0, [Validators.required, Validators.min(0)]],
    tax_rate: [12.00],
    min_stock_alert: [0],
    initial_stock: [0],
    initial_branch_id: [null as string | null],
  });

  readonly adjustForm = this.fb.group({
    branch_id: ['', [Validators.required]],
    type: ['entry' as 'entry' | 'exit' | 'adjustment', [Validators.required]],
    quantity: [1, [Validators.required, Validators.min(0.01)]],
    notes: [''],
  });

  readonly categoryForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    code: [''],
    description: [''],
  });

  ngOnInit(): void {
    this.loadBranches();
    this.loadCategories();
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true);
    const params: any = {};
    if (this.searchQuery()) params.search = this.searchQuery();
    if (this.selectedCategoryFilter()) params.category_id = this.selectedCategoryFilter();
    if (this.selectedTypeFilter()) params.type = this.selectedTypeFilter();

    this.inventoryService.getProducts(params).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.products.set(res.data || []);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.error?.message || 'Error al cargar productos.');
      },
    });
  }

  loadCategories(): void {
    this.inventoryService.getCategories().subscribe({
      next: (res) => this.categories.set(res.data || []),
      error: () => {},
    });
  }

  loadBranches(): void {
    this.http.get<ApiResponse<Branch[]>>('/api/v1/branches').subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.branches.set(res.data);
          if (res.data.length > 0) {
            this.adjustForm.patchValue({ branch_id: res.data[0].id });
            this.productForm.patchValue({ initial_branch_id: res.data[0].id });
          }
        }
      },
      error: () => {},
    });
  }

  onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.loadProducts();
  }

  openCreateModal(): void {
    this.productForm.reset({
      type: 'product',
      unit_of_measure: 'UND',
      cost_price: 0,
      sale_price: 0,
      tax_rate: 12.00,
      min_stock_alert: 0,
      initial_stock: 0,
      initial_branch_id: this.branches()[0]?.id || null,
    });
    this.showCreateModal.set(true);
  }

  openCategoryModal(): void {
    this.categoryForm.reset();
    this.showCategoryModal.set(true);
  }

  openAdjustModal(product: Product): void {
    this.selectedProduct.set(product);
    this.adjustForm.reset({
      branch_id: this.branches()[0]?.id || '',
      type: 'entry',
      quantity: 1,
      notes: '',
    });
    this.showAdjustModal.set(true);
  }

  openKardexModal(product: Product): void {
    this.selectedProduct.set(product);
    this.kardexMovements.set([]);
    this.showKardexModal.set(true);

    this.inventoryService.getKardex(product.id).subscribe({
      next: (res) => this.kardexMovements.set(res.data || []),
      error: () => this.errorMessage.set('Error al cargar historial del Kardex.'),
    });
  }

  onCreateProduct(): void {
    if (this.productForm.invalid) return;

    this.submitting.set(true);
    this.errorMessage.set(null);

    const val = this.productForm.value as any;
    this.inventoryService.createProduct(val).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.showCreateModal.set(false);
        this.successMessage.set(`Producto "${res.data.name}" creado exitosamente.`);
        this.loadProducts();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err.error?.message || 'Error al crear producto.');
      },
    });
  }

  onCreateCategory(): void {
    if (this.categoryForm.invalid) return;

    this.submitting.set(true);
    this.errorMessage.set(null);

    const val = this.categoryForm.value as any;
    this.inventoryService.createCategory(val).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.showCategoryModal.set(false);
        this.successMessage.set(`Categoría "${res.data.name}" creada.`);
        this.loadCategories();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err.error?.message || 'Error al crear categoría.');
      },
    });
  }

  onAdjustStock(): void {
    if (this.adjustForm.invalid || !this.selectedProduct()) return;

    this.submitting.set(true);
    this.errorMessage.set(null);

    const val = this.adjustForm.value as any;
    this.inventoryService.adjustStock(this.selectedProduct()!.id, val).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.showAdjustModal.set(false);
        this.successMessage.set(res.message);
        this.loadProducts();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err.error?.message || 'Error al registrar ajuste.');
      },
    });
  }

  deleteProduct(product: Product): void {
    if (!confirm(`¿Está seguro de eliminar el producto "${product.name}"?`)) return;

    this.inventoryService.deleteProduct(product.id).subscribe({
      next: () => {
        this.successMessage.set(`Producto "${product.name}" eliminado.`);
        this.loadProducts();
      },
      error: (err) => this.errorMessage.set(err.error?.message || 'Error al eliminar producto.'),
    });
  }
}
