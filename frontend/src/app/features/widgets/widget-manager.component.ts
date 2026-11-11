import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WidgetService } from '../../core/services/widget.service';
import { TenantService } from '../../core/services/tenant.service';
import { WebWidget, SaveWidgetPayload, WidgetSession } from '../../core/models/widget.model';

@Component({
  selector: 'app-widget-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto p-4 sm:p-6">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div class="flex items-center gap-3.5">
          <span class="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0 shadow-xs">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
            </svg>
          </span>
          <div>
            <h1 class="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
              Widgets Web Embebibles
              <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Script Embebible
              </span>
            </h1>
            <p class="text-xs text-slate-500 mt-0.5">
              Genera asistentes de chat en vivo para páginas web externas con captura automática de prospectos hacia el CRM.
            </p>
          </div>
        </div>

        <button
          (click)="openCreateModal()"
          class="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs cursor-pointer flex items-center gap-1.5 self-start md:self-auto"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
          </svg>
          Nuevo Widget de Chat
        </button>
      </div>

      <!-- Alert Messages -->
      @if (successMessage()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
          <div class="flex items-center gap-2">
            <svg class="w-4 h-4 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
            </svg>
            <span>{{ successMessage() }}</span>
          </div>
          <button (click)="successMessage.set(null)" class="text-emerald-600 hover:text-emerald-900 font-bold">&times;</button>
        </div>
      }

      @if (errorMessage()) {
        <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <div class="flex items-center gap-2">
            <svg class="w-4 h-4 text-rose-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <span>{{ errorMessage() }}</span>
          </div>
          <button (click)="errorMessage.set(null)" class="text-rose-600 hover:text-rose-900 font-bold">&times;</button>
        </div>
      }

      <!-- Stats Bar -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div class="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            {{ activeWidgetsCount() }}
          </div>
          <div>
            <span class="text-xs text-slate-500 block">Widgets Activos</span>
            <span class="text-sm font-bold text-slate-900">{{ widgets().length }} configurados</span>
          </div>
        </div>

        <div class="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div class="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            {{ totalConversations() }}
          </div>
          <div>
            <span class="text-xs text-slate-500 block">Conversaciones Iniciadas</span>
            <span class="text-sm font-bold text-slate-900">Visitantes Externos</span>
          </div>
        </div>

        <div class="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div class="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            {{ totalMessages() }}
          </div>
          <div>
            <span class="text-xs text-slate-500 block">Mensajes Procesados</span>
            <span class="text-sm font-bold text-slate-900">Sincronizados al CRM</span>
          </div>
        </div>
      </div>

      <!-- Widgets Grid -->
      @if (loading()) {
        <div class="py-16 text-center text-slate-400 bg-white border border-slate-200/90 rounded-xl shadow-xs">
          <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-3"></div>
          <p class="text-sm font-medium text-slate-600">Cargando widgets...</p>
        </div>
      } @else if (widgets().length === 0) {
        <div class="py-16 text-center text-slate-500 bg-white border border-slate-200/90 rounded-xl shadow-xs space-y-3">
          <svg class="w-12 h-12 text-slate-300 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
          </svg>
          <p class="text-sm font-semibold text-slate-700">No tienes widgets web creados aún</p>
          <p class="text-xs text-slate-400 max-w-sm mx-auto">Crea un widget para incrustar un botón de chat flotante en la tienda o sitio web de tu empresa.</p>
          <button
            (click)="openCreateModal()"
            class="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs cursor-pointer"
          >
            Crear Primer Widget
          </button>
        </div>
      } @else {
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          @for (widget of widgets(); track widget.id) {
            <div class="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-slate-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4">
              <div>
                <!-- Top Status & Key -->
                <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h3 class="text-base font-bold text-slate-900">{{ widget.name }}</h3>
                    <p class="text-xs text-slate-500 mt-0.5">{{ widget.subtitle }}</p>
                  </div>

                  <div class="flex items-center gap-2">
                    <span
                      class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border flex items-center gap-1.5"
                      [ngClass]="widget.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'"
                    >
                      <span class="w-1.5 h-1.5 rounded-full" [ngClass]="widget.is_active ? 'bg-emerald-500' : 'bg-slate-400'"></span>
                      {{ widget.is_active ? 'Activo' : 'Pausado' }}
                    </span>
                  </div>
                </div>

                <!-- Info Badges -->
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 my-4 text-xs">
                  <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span class="text-slate-400 block text-[10px] uppercase font-semibold">Color & Posición</span>
                    <div class="flex items-center gap-1.5 mt-1 font-semibold text-slate-800">
                      <span class="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0" [style.backgroundColor]="widget.primary_color"></span>
                      <span>{{ widget.position === 'bottom-right' ? 'Der.' : 'Izq.' }}</span>
                    </div>
                  </div>

                  <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span class="text-slate-400 block text-[10px] uppercase font-semibold">Conversaciones</span>
                    <span class="text-sm font-bold text-slate-800 mt-1 block">{{ widget.total_conversations }}</span>
                  </div>

                  <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span class="text-slate-400 block text-[10px] uppercase font-semibold">Mensajes Totales</span>
                    <span class="text-sm font-bold text-slate-800 mt-1 block">{{ widget.total_messages }}</span>
                  </div>
                </div>

                <!-- Embed Script Box -->
                <div>
                  <div class="flex items-center justify-between mb-1.5">
                    <span class="text-xs font-semibold text-slate-700">Código para el Sitio Web (HTML)</span>
                    <button
                      (click)="copyScript(widget.embed_script)"
                      class="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer flex items-center gap-1"
                    >
                      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path>
                      </svg>
                      Copiar Snippet
                    </button>
                  </div>
                  <pre class="p-3 rounded-lg bg-slate-900 text-slate-200 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap select-all">{{ widget.embed_script }}</pre>
                </div>
              </div>

              <!-- Action Buttons -->
              <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <button
                    (click)="openSimulator(widget)"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path>
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                    Probar en Vivo
                  </button>
                  <button
                    (click)="openSessions(widget)"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition cursor-pointer"
                  >
                    Conversaciones
                  </button>
                </div>

                <div class="flex items-center gap-2">
                  <button
                    (click)="openEditModal(widget)"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                  >
                    Editar
                  </button>
                  <button
                    (click)="toggleWidget(widget)"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                  >
                    {{ widget.is_active ? 'Pausar' : 'Activar' }}
                  </button>
                  <button
                    (click)="deleteWidget(widget)"
                    class="px-2 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- MODAL: Crear / Editar Widget -->
      @if (showFormModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div class="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-slate-900 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 class="text-base font-bold text-slate-900">
                {{ editingWidgetId ? 'Editar Widget' : 'Nuevo Widget de Chat Web' }}
              </h3>
              <button (click)="showFormModal.set(false)" class="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <div class="space-y-3.5 text-xs">
              <div>
                <label class="block font-semibold text-slate-700 mb-1">Nombre Interno del Widget</label>
                <input
                  type="text"
                  [(ngModel)]="formData.name"
                  placeholder="ej. Chat Web Tienda Principal"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Título de Cabecera</label>
                  <input
                    type="text"
                    [(ngModel)]="formData.title"
                    placeholder="ej. ¿Necesitas ayuda?"
                    class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Subtítulo</label>
                  <input
                    type="text"
                    [(ngModel)]="formData.subtitle"
                    placeholder="ej. En línea para atenderte"
                    class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label class="block font-semibold text-slate-700 mb-1">Mensaje de Bienvenida Automático</label>
                <textarea
                  [(ngModel)]="formData.welcome_message"
                  rows="2"
                  placeholder="¡Hola! ¿En qué podemos apoyarte hoy?"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                ></textarea>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Color de Marca</label>
                  <div class="flex items-center gap-2">
                    <input
                      type="color"
                      [(ngModel)]="formData.primary_color"
                      class="w-9 h-9 rounded-lg border border-slate-300 p-0.5 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      [(ngModel)]="formData.primary_color"
                      class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono text-xs text-slate-800 uppercase focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Posición en Pantalla</label>
                  <select
                    [(ngModel)]="formData.position"
                    class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 focus:outline-hidden"
                  >
                    <option value="bottom-right">Esquina Inferior Derecha</option>
                    <option value="bottom-left">Esquina Inferior Izquierda</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block font-semibold text-slate-700 mb-1">Dominios Autorizados (Separados por coma o vacío para todos)</label>
                <input
                  type="text"
                  [(ngModel)]="allowedDomainsInput"
                  placeholder="ej. miempresa.com, mitienda.gt, localhost"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
                <span class="text-[10px] text-slate-400">Restringe qué páginas web pueden ejecutar este script (CORS protection).</span>
              </div>

              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                <input
                  type="checkbox"
                  id="requireContact"
                  [(ngModel)]="formData.require_contact_info"
                  class="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                />
                <label for="requireContact" class="text-xs text-slate-700 font-medium cursor-pointer">
                  Exigir datos de contacto (Nombre, Correo y Teléfono) para crear prospecto en CRM
                </label>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                (click)="showFormModal.set(false)"
                class="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="saveWidget()"
                class="px-5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs cursor-pointer"
              >
                {{ editingWidgetId ? 'Guardar Cambios' : 'Crear Widget' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL: Simulador en Vivo -->
      @if (simulatingWidget()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div class="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full h-[650px] shadow-2xl flex flex-col overflow-hidden relative">
            <!-- Simulated Browser Bar -->
            <div class="bg-slate-100 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="w-3 h-3 rounded-full bg-rose-400"></span>
                <span class="w-3 h-3 rounded-full bg-amber-400"></span>
                <span class="w-3 h-3 rounded-full bg-emerald-400"></span>
                <span class="text-xs font-mono text-slate-500 ml-2 px-3 py-0.5 rounded-md bg-white border border-slate-200">
                  https://sitio-externo-cliente.com
                </span>
              </div>
              <button (click)="simulatingWidget.set(null)" class="text-slate-400 hover:text-slate-700 font-bold cursor-pointer text-lg">&times;</button>
            </div>

            <!-- Simulated Web Page Canvas -->
            <div class="flex-1 bg-gradient-to-br from-slate-50 to-slate-100 p-8 flex flex-col items-center justify-center relative overflow-hidden select-none">
              <div class="text-center max-w-md space-y-3 opacity-60">
                <div class="w-16 h-16 rounded-2xl bg-slate-300 mx-auto animate-pulse"></div>
                <h2 class="text-xl font-bold text-slate-700">Sitio Web del Cliente</h2>
                <p class="text-xs text-slate-500">Este entorno emula el navegador del visitante. Interactúa con el botón de chat abajo a la derecha para probar la sincronización en tiempo real con el CRM.</p>
              </div>

              <!-- Floating Chat Button Simulator -->
              <button
                (click)="toggleSimChat()"
                class="absolute bottom-6 right-6 w-14 h-14 rounded-full text-white shadow-xl flex items-center justify-center transition-transform hover:scale-105 cursor-pointer z-20"
                [style.backgroundColor]="simulatingWidget()?.primary_color || '#2B7BFF'"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
                </svg>
              </button>

              <!-- Interactive Floating Chat Window Simulator -->
              @if (simChatOpen) {
                <div class="absolute bottom-24 right-6 w-80 sm:w-96 h-[460px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden z-20 animate-fade-in">
                  <!-- Chat Header -->
                  <div class="p-4 text-white flex items-center justify-between" [style.backgroundColor]="simulatingWidget()?.primary_color || '#2B7BFF'">
                    <div>
                      <h4 class="font-bold text-sm">{{ simulatingWidget()?.title }}</h4>
                      <p class="text-[11px] opacity-80">{{ simulatingWidget()?.subtitle }}</p>
                    </div>
                    <button (click)="simChatOpen = false" class="text-white hover:opacity-80 text-lg font-bold cursor-pointer">&times;</button>
                  </div>

                  <!-- Chat Messages Container -->
                  <div class="flex-1 p-4 bg-slate-50 overflow-y-auto space-y-2 text-xs">
                    <!-- Welcome message -->
                    <div class="bg-white border border-slate-200 rounded-xl p-3 max-w-[85%] text-slate-800 shadow-2xs">
                      {{ simulatingWidget()?.welcome_message }}
                    </div>

                    @for (msg of simMessages; track msg.id) {
                      <div
                        class="p-2.5 rounded-xl max-w-[85%] shadow-2xs leading-relaxed"
                        [ngClass]="msg.sender_type === 'visitor' ? 'bg-indigo-600 text-white ml-auto' : 'bg-white border border-slate-200 text-slate-800 mr-auto'"
                      >
                        {{ msg.message }}
                      </div>
                    }
                  </div>

                  <!-- Optional Contact Form for Visitor -->
                  @if (simulatingWidget()?.require_contact_info && !simVisitorReady) {
                    <div class="p-3 bg-white border-t border-slate-200 space-y-2 text-xs">
                      <span class="font-semibold text-slate-700 block text-[11px]">Identifícate para iniciar el chat:</span>
                      <input
                        type="text"
                        [(ngModel)]="simVisitorName"
                        placeholder="Tu Nombre Completo"
                        class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-hidden"
                      />
                      <input
                        type="email"
                        [(ngModel)]="simVisitorEmail"
                        placeholder="tu.correo@empresa.com"
                        class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-hidden"
                      />
                      <button
                        (click)="simVisitorReady = true"
                        [disabled]="!simVisitorName || !simVisitorEmail"
                        class="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs cursor-pointer disabled:opacity-50"
                      >
                        Comenzar Conversación
                      </button>
                    </div>
                  } @else {
                    <!-- Input Message Bar -->
                    <div class="p-2.5 bg-white border-t border-slate-200 flex gap-2">
                      <input
                        type="text"
                        [(ngModel)]="simInputText"
                        (keyup.enter)="sendSimMessage()"
                        placeholder="Escribe tu consulta..."
                        class="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-hidden"
                      />
                      <button
                        (click)="sendSimMessage()"
                        class="px-3 py-1.5 rounded-lg text-white font-semibold text-xs cursor-pointer shadow-xs"
                        [style.backgroundColor]="simulatingWidget()?.primary_color || '#2B7BFF'"
                      >
                        Enviar
                      </button>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }

      <!-- MODAL: Lista de Conversaciones de un Widget -->
      @if (viewingSessionsWidget()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div class="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-2xl text-slate-900 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 class="text-base font-bold text-slate-900">Conversaciones del Widget: {{ viewingSessionsWidget()?.name }}</h3>
                <span class="text-xs text-slate-400 font-mono">key: {{ viewingSessionsWidget()?.widget_key }}</span>
              </div>
              <button (click)="viewingSessionsWidget.set(null)" class="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs text-slate-700">
                <thead class="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th class="px-4 py-3">Visitante</th>
                    <th class="px-4 py-3">Correo / Teléfono</th>
                    <th class="px-4 py-3">Estado</th>
                    <th class="px-4 py-3">CRM Lead</th>
                    <th class="px-4 py-3">Última Actividad</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @if (sessions().length === 0) {
                    <tr>
                      <td colspan="5" class="px-4 py-8 text-center text-slate-400">
                        No hay sesiones registradas aún en este widget.
                      </td>
                    </tr>
                  } @else {
                    @for (s of sessions(); track s.id) {
                      <tr class="hover:bg-slate-50/80 transition">
                        <td class="px-4 py-3 font-semibold text-slate-900">{{ s.visitor_name || 'Visitante Anónimo' }}</td>
                        <td class="px-4 py-3 text-slate-600">{{ s.visitor_email || '-' }}</td>
                        <td class="px-4 py-3">
                          <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                            {{ s.status }}
                          </span>
                        </td>
                        <td class="px-4 py-3">
                          @if (s.lead_id) {
                            <span class="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-mono text-[10px]">Prospecto Creado</span>
                          } @else if (s.customer_id) {
                            <span class="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-mono text-[10px]">Cliente Vinculado</span>
                          } @else {
                            <span class="text-slate-400">-</span>
                          }
                        </td>
                        <td class="px-4 py-3 font-mono text-[11px] text-slate-400">
                          {{ s.last_activity_at | date:'dd/MM/yyyy HH:mm' }}
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>

            <div class="flex justify-end pt-3 border-t border-slate-200">
              <button
                type="button"
                (click)="viewingSessionsWidget.set(null)"
                class="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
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
export class WidgetManagerComponent implements OnInit {
  protected readonly widgetService = inject(WidgetService);
  protected readonly tenantService = inject(TenantService);

  widgets = signal<WebWidget[]>([]);
  loading = signal(false);
  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  // Form Modal state
  showFormModal = signal(false);
  editingWidgetId: number | null = null;
  allowedDomainsInput = '';
  formData: SaveWidgetPayload = {
    name: '',
    title: '¿Necesitas ayuda?',
    subtitle: 'Estamos en línea para atenderte',
    welcome_message: '¡Hola! ¿En qué podemos apoyarte hoy?',
    primary_color: '#2B7BFF',
    position: 'bottom-right',
    theme_mode: 'light',
    allowed_domains: [],
    require_contact_info: true,
    is_active: true,
  };

  // Simulator state
  simulatingWidget = signal<WebWidget | null>(null);
  simChatOpen = false;
  simSessionToken: string | null = null;
  simMessages: { id: number; sender_type: string; message: string }[] = [];
  simInputText = '';
  simVisitorReady = false;
  simVisitorName = 'Carlos Morales';
  simVisitorEmail = 'cmorales@cliente.com';

  // Sessions Modal state
  viewingSessionsWidget = signal<WebWidget | null>(null);
  sessions = signal<WidgetSession[]>([]);

  activeWidgetsCount = computed(() => this.widgets().filter((w) => w.is_active).length);
  totalConversations = computed(() => this.widgets().reduce((acc, w) => acc + (w.total_conversations || 0), 0));
  totalMessages = computed(() => this.widgets().reduce((acc, w) => acc + (w.total_messages || 0), 0));

  ngOnInit(): void {
    this.loadWidgets();
  }

  loadWidgets(): void {
    this.loading.set(true);
    this.widgetService.getWidgets().subscribe({
      next: (res) => {
        this.widgets.set(res.data ?? []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  openCreateModal(): void {
    this.editingWidgetId = null;
    this.allowedDomainsInput = '';
    this.formData = {
      name: '',
      title: '¿Necesitas ayuda?',
      subtitle: 'Estamos en línea para atenderte',
      welcome_message: '¡Hola! ¿En qué podemos apoyarte hoy?',
      primary_color: '#2B7BFF',
      position: 'bottom-right',
      theme_mode: 'light',
      allowed_domains: [],
      require_contact_info: true,
      is_active: true,
    };
    this.showFormModal.set(true);
  }

  openEditModal(widget: WebWidget): void {
    this.editingWidgetId = widget.id;
    this.allowedDomainsInput = (widget.allowed_domains || []).join(', ');
    this.formData = {
      name: widget.name,
      title: widget.title,
      subtitle: widget.subtitle,
      welcome_message: widget.welcome_message,
      primary_color: widget.primary_color,
      position: widget.position,
      theme_mode: widget.theme_mode,
      allowed_domains: widget.allowed_domains,
      require_contact_info: widget.require_contact_info,
      is_active: widget.is_active,
    };
    this.showFormModal.set(true);
  }

  saveWidget(): void {
    if (!this.formData.name) {
      this.errorMessage.set('El nombre del widget es obligatorio.');
      return;
    }

    const domains = this.allowedDomainsInput
      ? this.allowedDomainsInput.split(',').map((d) => d.trim()).filter(Boolean)
      : [];

    const payload: SaveWidgetPayload = {
      ...this.formData,
      allowed_domains: domains,
    };

    if (this.editingWidgetId) {
      this.widgetService.updateWidget(this.editingWidgetId, payload).subscribe({
        next: () => {
          this.showFormModal.set(false);
          this.successMessage.set('Widget actualizado exitosamente.');
          this.loadWidgets();
        },
      });
    } else {
      this.widgetService.createWidget(payload).subscribe({
        next: () => {
          this.showFormModal.set(false);
          this.successMessage.set('Widget creado exitosamente.');
          this.loadWidgets();
        },
      });
    }
  }

  toggleWidget(widget: WebWidget): void {
    this.widgetService.toggleWidget(widget.id).subscribe({
      next: (res) => {
        this.successMessage.set(res.message || 'Estado actualizado.');
        this.loadWidgets();
      },
    });
  }

  deleteWidget(widget: WebWidget): void {
    if (!confirm(`¿Eliminar definitivamente el widget [${widget.name}]?`)) return;

    this.widgetService.deleteWidget(widget.id).subscribe({
      next: () => {
        this.successMessage.set('Widget eliminado.');
        this.loadWidgets();
      },
    });
  }

  copyScript(script: string): void {
    navigator.clipboard.writeText(script).then(() => {
      this.successMessage.set('Código embebible copiado al portapapeles.');
    });
  }

  openSimulator(widget: WebWidget): void {
    this.simulatingWidget.set(widget);
    this.simChatOpen = true;
    this.simSessionToken = null;
    this.simMessages = [];
    this.simInputText = '';
    this.simVisitorReady = !widget.require_contact_info;
    this.initSimulatorSession();
  }

  toggleSimChat(): void {
    this.simChatOpen = !this.simChatOpen;
    if (this.simChatOpen) {
      this.initSimulatorSession();
    }
  }

  initSimulatorSession(): void {
    const w = this.simulatingWidget();
    if (!w) return;

    this.widgetService.initPublicSession(w.widget_key, this.simSessionToken || undefined).subscribe({
      next: (res) => {
        if (res.data?.session_token) {
          this.simSessionToken = res.data.session_token;
          this.simMessages = res.data.messages || [];
        }
      },
    });
  }

  sendSimMessage(): void {
    const w = this.simulatingWidget();
    if (!w || !this.simSessionToken || !this.simInputText.trim()) return;

    const text = this.simInputText.trim();
    this.simInputText = '';

    this.widgetService
      .sendPublicMessage(w.widget_key, {
        session_token: this.simSessionToken,
        message: text,
        visitor_name: this.simVisitorName,
        visitor_email: this.simVisitorEmail,
      })
      .subscribe({
        next: (res) => {
          if (res.data) {
            if (res.data.visitor_message) this.simMessages.push(res.data.visitor_message);
            if (res.data.reply) this.simMessages.push(res.data.reply);
          }
        },
      });
  }

  openSessions(widget: WebWidget): void {
    this.viewingSessionsWidget.set(widget);
    this.widgetService.getWidgetSessions(widget.id).subscribe({
      next: (res) => this.sessions.set(res.data ?? []),
    });
  }
}
