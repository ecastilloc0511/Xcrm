import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IntegrationService } from '../../core/services/integration.service';
import {
  IntegrationProvider,
  TenantIntegration,
} from '../../core/models/integration.model';

@Component({
  selector: 'app-integration-hub',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 text-slate-900">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div class="flex items-center gap-3.5">
          <span class="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center justify-center shrink-0 shadow-xs">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"></path>
            </svg>
          </span>
          <div>
            <h1 class="text-xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5">
              Integration Hub
              <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-300">
                Connectors & Webhooks
              </span>
            </h1>
            <p class="text-xs text-slate-600 font-medium mt-0.5">
              Catálogo central de conectores oficiales (Meta, Google, Correo, Pagos y Webhooks) aislados por empresa.
            </p>
          </div>
        </div>

        <!-- Status Pill -->
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-300 text-xs text-slate-800 font-bold shadow-xs self-start md:self-auto">
          <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{{ connectedCount() }} conexiones activas</span>
        </div>
      </div>

      <!-- Categories Filter Tabs -->
      <div class="flex items-center gap-2 border-b border-slate-200 pb-3 text-xs overflow-x-auto">
        <button
          (click)="selectedCategory.set('')"
          [ngClass]="selectedCategory() === '' ? 'bg-indigo-600 text-white font-bold shadow-sm border border-indigo-600' : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-100 font-semibold border border-slate-300 shadow-2xs'"
          class="px-3.5 py-2 rounded-lg transition whitespace-nowrap cursor-pointer"
        >
          Todos los Proveedores
        </button>
        <button
          (click)="selectedCategory.set('messaging')"
          [ngClass]="selectedCategory() === 'messaging' ? 'bg-indigo-600 text-white font-bold shadow-sm border border-indigo-600' : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-100 font-semibold border border-slate-300 shadow-2xs'"
          class="px-3.5 py-2 rounded-lg transition whitespace-nowrap flex items-center gap-2 cursor-pointer"
        >
          <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
          Mensajería & Meta
        </button>
        <button
          (click)="selectedCategory.set('calendar')"
          [ngClass]="selectedCategory() === 'calendar' ? 'bg-indigo-600 text-white font-bold shadow-sm border border-indigo-600' : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-100 font-semibold border border-slate-300 shadow-2xs'"
          class="px-3.5 py-2 rounded-lg transition whitespace-nowrap flex items-center gap-2 cursor-pointer"
        >
          <span class="w-2 h-2 rounded-full bg-sky-500"></span>
          Calendarios
        </button>
        <button
          (click)="selectedCategory.set('email')"
          [ngClass]="selectedCategory() === 'email' ? 'bg-indigo-600 text-white font-bold shadow-sm border border-indigo-600' : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-100 font-semibold border border-slate-300 shadow-2xs'"
          class="px-3.5 py-2 rounded-lg transition whitespace-nowrap flex items-center gap-2 cursor-pointer"
        >
          <span class="w-2 h-2 rounded-full bg-purple-500"></span>
          Correo Transaccional
        </button>
        <button
          (click)="selectedCategory.set('payments')"
          [ngClass]="selectedCategory() === 'payments' ? 'bg-indigo-600 text-white font-bold shadow-sm border border-indigo-600' : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-100 font-semibold border border-slate-300 shadow-2xs'"
          class="px-3.5 py-2 rounded-lg transition whitespace-nowrap flex items-center gap-2 cursor-pointer"
        >
          <span class="w-2 h-2 rounded-full bg-indigo-500"></span>
          Pagos & Pasarelas
        </button>
        <button
          (click)="selectedCategory.set('automation')"
          [ngClass]="selectedCategory() === 'automation' ? 'bg-indigo-600 text-white font-bold shadow-sm border border-indigo-600' : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-100 font-semibold border border-slate-300 shadow-2xs'"
          class="px-3.5 py-2 rounded-lg transition whitespace-nowrap flex items-center gap-2 cursor-pointer"
        >
          <span class="w-2 h-2 rounded-full bg-amber-500"></span>
          Automatización (n8n)
        </button>
      </div>

      <!-- Loading State -->
      @if (loading()) {
        <div class="py-16 text-center text-slate-400 bg-white border border-slate-200/90 rounded-xl shadow-xs">
          <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-3"></div>
          <p class="text-sm font-medium text-slate-600">Cargando catálogo de conectores...</p>
        </div>
      } @else if (filteredProviders().length === 0) {
        <div class="py-16 text-center text-slate-500 bg-white border border-slate-200/90 rounded-xl shadow-xs">
          <svg class="w-12 h-12 text-slate-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
          </svg>
          <p class="text-sm font-semibold text-slate-700">No se encontraron conectores en esta categoría</p>
          <p class="text-xs text-slate-400 mt-1">Selecciona otra pestaña o ejecuta el semillado de proveedores.</p>
        </div>
      } @else {
        <!-- Provider Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          @for (provider of filteredProviders(); track provider.id) {
            @let conn = getConnectionForProvider(provider.id);
            <div class="p-5 rounded-xl bg-white border border-slate-300 flex flex-col justify-between hover:border-indigo-400 hover:shadow-md transition-all space-y-4 shadow-xs">
              <div>
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-center gap-3">
                    <div
                      class="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm shadow-xs border"
                      [ngClass]="{
                        'bg-emerald-50 text-emerald-800 border-emerald-300': provider.code === 'meta_whatsapp',
                        'bg-cyan-50 text-cyan-800 border-cyan-300': provider.code === 'telegram_bot',
                        'bg-pink-50 text-pink-800 border-pink-300': provider.code === 'meta_instagram',
                        'bg-blue-50 text-blue-800 border-blue-300': provider.code === 'meta_messenger',
                        'bg-sky-50 text-sky-800 border-sky-300': provider.code === 'google_calendar',
                        'bg-purple-50 text-purple-800 border-purple-300': provider.code === 'resend_email',
                        'bg-indigo-50 text-indigo-800 border-indigo-300': provider.code === 'stripe_payments',
                        'bg-amber-50 text-amber-800 border-amber-300': provider.code === 'n8n_webhooks'
                      }"
                    >
                      @if (provider.code === 'meta_whatsapp') { WA }
                      @else if (provider.code === 'telegram_bot') { TG }
                      @else if (provider.code === 'meta_instagram') { IG }
                      @else if (provider.code === 'meta_messenger') { MS }
                      @else if (provider.code === 'google_calendar') { GC }
                      @else if (provider.code === 'resend_email') { RE }
                      @else if (provider.code === 'stripe_payments') { ST }
                      @else { N8 }
                    </div>
                    <div>
                      <h3 class="text-sm font-bold text-slate-900">{{ provider.name }}</h3>
                      <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500">{{ provider.category }}</span>
                    </div>
                  </div>

                  @if (conn) {
                    <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-300 flex items-center gap-1.5">
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Conectado
                    </span>
                  } @else {
                    <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-slate-700 bg-slate-100 border border-slate-300">
                      Disponible
                    </span>
                  }
                </div>

                <p class="text-xs text-slate-700 mt-3 leading-relaxed font-normal">
                  {{ provider.description }}
                </p>

                <!-- Supported Capabilities Tags -->
                <div class="flex flex-wrap gap-1.5 mt-3">
                  @for (cap of provider.supported_capabilities; track cap) {
                    <span class="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-300 font-mono font-medium">
                      {{ cap }}
                    </span>
                  }
                </div>

                @if (conn && conn.last_sync_at) {
                  <div class="text-[11px] font-mono text-slate-600 mt-3 flex items-center gap-1.5 font-medium">
                    <svg class="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                    Última sinc: {{ conn.last_sync_at | date:'dd/MM/yyyy HH:mm' }}
                  </div>
                }
              </div>

              <!-- Actions -->
              <div class="pt-4 border-t border-slate-200 flex items-center justify-between gap-2">
                @if (conn) {
                  <button
                    (click)="testConnection(conn.id)"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                    </svg>
                    Probar Conexión
                  </button>
                  <button
                    (click)="disconnect(conn.id)"
                    class="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition cursor-pointer"
                  >
                    Desconectar
                  </button>
                } @else {
                  <button
                    (click)="openConnectModal(provider)"
                    class="w-full py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
                    </svg>
                    Conectar Proveedor
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }

      <!-- MODAL: Conectar Proveedor -->
      @if (showConnectModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div class="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-slate-900">
            <div class="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
                Conectar {{ activeProvider?.name }}
              </h3>
              <button (click)="showConnectModal.set(false)" class="text-slate-400 hover:text-slate-700 font-bold cursor-pointer text-lg">&times;</button>
            </div>

            <div class="space-y-3.5 text-xs">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Nombre Descriptivo de la Conexión</label>
                <input
                  type="text"
                  [(ngModel)]="connectForm.name"
                  placeholder="ej. Línea WhatsApp Ventas Principal"
                  class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition text-xs"
                />
              </div>

              <!-- Campos específicos por proveedor -->
              @if (activeProvider?.code === 'meta_whatsapp') {
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Access Token de Meta (Permanente)</label>
                  <input
                    type="password"
                    [(ngModel)]="connectForm.credentials['access_token']"
                    placeholder="EAABw..."
                    class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
                  />
                </div>
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Phone Number ID</label>
                    <input
                      type="text"
                      [(ngModel)]="connectForm.credentials['phone_number_id']"
                      placeholder="1092837465"
                      class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Business ID</label>
                    <input
                      type="text"
                      [(ngModel)]="connectForm.credentials['waba_id']"
                      placeholder="5544332211"
                      class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
                    />
                  </div>
                </div>
              }

              @if (activeProvider?.code === 'telegram_bot') {
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Telegram Bot Token (obtenido en &#64;BotFather)</label>
                  <input
                    type="password"
                    [(ngModel)]="connectForm.credentials['bot_token']"
                    placeholder="123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
                    class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
                  />
                  <div class="mt-1.5 p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-[11px] text-sky-900 leading-relaxed">
                    <strong>Pasos para conectar:</strong>
                    <ol class="list-decimal ml-4 mt-1 space-y-0.5">
                      <li>Abre Telegram y busca el bot oficial <strong>&#64;BotFather</strong>.</li>
                      <li>Envía el comando <code>/newbot</code> y sigue los pasos para asignarle un nombre.</li>
                      <li>Copia el <strong>HTTP API Token</strong> generado y pégalo aquí arriba.</li>
                    </ol>
                  </div>
                </div>
              }

              @if (activeProvider?.code === 'google_calendar') {
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Google Client ID</label>
                  <input
                    type="text"
                    [(ngModel)]="connectForm.credentials['client_id']"
                    placeholder="123456789.apps.googleusercontent.com"
                    class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Google Client Secret</label>
                  <input
                    type="password"
                    [(ngModel)]="connectForm.credentials['client_secret']"
                    placeholder="GOCSPX-..."
                    class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
                  />
                </div>
              }

              @if (activeProvider?.code === 'resend_email') {
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Resend API Key</label>
                  <input
                    type="password"
                    [(ngModel)]="connectForm.credentials['api_key']"
                    placeholder="re_123456789"
                    class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Correo Remitente Autorizado</label>
                  <input
                    type="email"
                    [(ngModel)]="connectForm.credentials['from_email']"
                    placeholder="notificaciones@tuempresa.com"
                    class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                  />
                </div>
              }

              @if (activeProvider?.code === 'n8n_webhooks' || activeProvider?.code === 'stripe_payments') {
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">URL de Destino / Webhook Endpoint</label>
                  <input
                    type="url"
                    [(ngModel)]="connectForm.credentials['webhook_url']"
                    placeholder="https://tu-n8n.com/webhook/crm-events"
                    class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
                  />
                </div>
              }

              <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 flex items-start gap-2.5">
                <svg class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
                </svg>
                <span>Tus credenciales se cifran simétricamente en el backend con AES-256 y nunca son expuestas al navegador ni a otros inquilinos.</span>
              </div>
            </div>

            <div class="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
              <button
                (click)="showConnectModal.set(false)"
                class="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                (click)="submitConnection()"
                class="px-5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                Validar & Guardar
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class IntegrationHubComponent implements OnInit {
  private readonly integrationService = inject(IntegrationService);

  providers = signal<IntegrationProvider[]>([]);
  connections = signal<TenantIntegration[]>([]);
  selectedCategory = signal<string>('');
  loading = signal<boolean>(false);

  showConnectModal = signal(false);
  activeProvider: IntegrationProvider | null = null;

  connectForm: {
    name: string;
    credentials: Record<string, string>;
  } = {
    name: '',
    credentials: {},
  };

  filteredProviders = computed(() => {
    const cat = this.selectedCategory();
    if (!cat) return this.providers();
    return this.providers().filter((p) => p.category === cat);
  });

  connectedCount = computed(() => this.connections().length);

  ngOnInit(): void {
    this.refreshAll();
  }

  refreshAll(): void {
    this.loading.set(true);
    this.loadProviders();
    this.loadConnections();
  }

  loadProviders(): void {
    this.integrationService.getProviders().subscribe({
      next: (res) => {
        this.providers.set(res.data ?? []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  loadConnections(): void {
    this.integrationService.getConnections().subscribe({
      next: (res) => this.connections.set(res.data ?? []),
      error: () => {},
    });
  }

  getConnectionForProvider(providerId: number): TenantIntegration | undefined {
    return this.connections().find((c) => c.provider_id === providerId);
  }

  openConnectModal(provider: IntegrationProvider): void {
    this.activeProvider = provider;
    this.connectForm = {
      name: `${provider.name} - Conexión Principal`,
      credentials: {},
    };
    this.showConnectModal.set(true);
  }

  submitConnection(): void {
    if (!this.activeProvider || !this.connectForm.name) return;

    this.integrationService
      .connectProvider({
        provider_id: this.activeProvider.id,
        name: this.connectForm.name,
        credentials: this.connectForm.credentials,
      })
      .subscribe({
        next: () => {
          this.showConnectModal.set(false);
          this.refreshAll();
        },
      });
  }

  testConnection(id: number): void {
    this.integrationService.testConnection(id).subscribe({
      next: () => this.refreshAll(),
    });
  }

  disconnect(id: number): void {
    if (!confirm('¿Estás seguro de desconectar esta integración?')) return;
    this.integrationService.disconnect(id).subscribe({
      next: () => this.refreshAll(),
    });
  }
}
