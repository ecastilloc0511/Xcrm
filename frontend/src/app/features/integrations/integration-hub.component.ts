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
    <div class="p-6 max-w-7xl mx-auto space-y-6 text-[#F8FAFC]">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1E293B]">
        <div>
          <div class="flex items-center gap-3">
            <span class="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"></path>
              </svg>
            </span>
            <div>
              <h1 class="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Integration Hub
                <span class="text-xs font-mono font-medium px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">Connectors & Webhooks</span>
              </h1>
              <p class="text-xs text-[#94A3B8]">Catálogo central de conectores oficiales (Meta, Google, Correo, Pagos y Webhooks) aislados por empresa.</p>
            </div>
          </div>
        </div>

        <!-- Status Pill -->
        <div class="flex items-center gap-2 text-xs text-[#94A3B8]">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>{{ connectedCount() }} conexiones activas</span>
        </div>
      </div>

      <!-- Categories Filter Tabs -->
      <div class="flex items-center gap-2 border-b border-[#1E293B] pb-2 text-xs overflow-x-auto">
        <button
          (click)="selectedCategory.set('')"
          [ngClass]="selectedCategory() === '' ? 'bg-[#2B7BFF] text-white font-medium' : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'"
          class="px-3 py-1.5 rounded-lg transition whitespace-nowrap"
        >
          Todos los Proveedores
        </button>
        <button
          (click)="selectedCategory.set('messaging')"
          [ngClass]="selectedCategory() === 'messaging' ? 'bg-[#2B7BFF] text-white font-medium' : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'"
          class="px-3 py-1.5 rounded-lg transition whitespace-nowrap flex items-center gap-1.5"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          Mensajería & Meta
        </button>
        <button
          (click)="selectedCategory.set('calendar')"
          [ngClass]="selectedCategory() === 'calendar' ? 'bg-[#2B7BFF] text-white font-medium' : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'"
          class="px-3 py-1.5 rounded-lg transition whitespace-nowrap flex items-center gap-1.5"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
          Calendarios
        </button>
        <button
          (click)="selectedCategory.set('email')"
          [ngClass]="selectedCategory() === 'email' ? 'bg-[#2B7BFF] text-white font-medium' : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'"
          class="px-3 py-1.5 rounded-lg transition whitespace-nowrap flex items-center gap-1.5"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
          Correo Transaccional
        </button>
        <button
          (click)="selectedCategory.set('payments')"
          [ngClass]="selectedCategory() === 'payments' ? 'bg-[#2B7BFF] text-white font-medium' : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'"
          class="px-3 py-1.5 rounded-lg transition whitespace-nowrap flex items-center gap-1.5"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-violet-400"></span>
          Pagos & Pasarelas
        </button>
        <button
          (click)="selectedCategory.set('automation')"
          [ngClass]="selectedCategory() === 'automation' ? 'bg-[#2B7BFF] text-white font-medium' : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'"
          class="px-3 py-1.5 rounded-lg transition whitespace-nowrap flex items-center gap-1.5"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
          Automatización (n8n)
        </button>
      </div>

      <!-- Provider Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        @for (provider of filteredProviders(); track provider.id) {
          @let conn = getConnectionForProvider(provider.id);
          <div class="p-5 rounded-xl bg-[#0F172A] border border-[#1E293B] flex flex-col justify-between hover:border-[#334155] transition space-y-4">
            <div>
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3">
                  <div
                    class="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-base shadow-sm"
                    [ngClass]="{
                      'bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/30': provider.code === 'meta_whatsapp',
                      'bg-pink-500/20 text-pink-400 border border-pink-500/30': provider.code === 'meta_instagram',
                      'bg-blue-600/20 text-blue-400 border border-blue-600/30': provider.code === 'meta_messenger',
                      'bg-blue-500/20 text-blue-300 border border-blue-500/30': provider.code === 'google_calendar',
                      'bg-slate-700/50 text-white border border-slate-600': provider.code === 'resend_email',
                      'bg-indigo-600/20 text-indigo-400 border border-indigo-600/30': provider.code === 'stripe_payments',
                      'bg-amber-500/20 text-amber-400 border border-amber-500/30': provider.code === 'n8n_webhooks'
                    }"
                  >
                    @if (provider.code === 'meta_whatsapp') { WA }
                    @else if (provider.code === 'meta_instagram') { IG }
                    @else if (provider.code === 'meta_messenger') { MS }
                    @else if (provider.code === 'google_calendar') { GC }
                    @else if (provider.code === 'resend_email') { RE }
                    @else if (provider.code === 'stripe_payments') { ST }
                    @else { N8 }
                  </div>
                  <div>
                    <h3 class="text-sm font-semibold text-white">{{ provider.name }}</h3>
                    <span class="text-[10px] font-mono uppercase text-[#64748B]">{{ provider.category }}</span>
                  </div>
                </div>

                @if (conn) {
                  <span class="px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Conectado
                  </span>
                } @else {
                  <span class="px-2 py-0.5 rounded text-[10px] font-mono uppercase text-[#94A3B8] bg-[#1E293B] border border-[#334155]">
                    Disponible
                  </span>
                }
              </div>

              <p class="text-xs text-[#94A3B8] mt-3 leading-relaxed">
                {{ provider.description }}
              </p>

              <!-- Supported Capabilities Tags -->
              <div class="flex flex-wrap gap-1.5 mt-3">
                @for (cap of provider.supported_capabilities; track cap) {
                  <span class="text-[10px] px-2 py-0.5 rounded bg-[#131B2E] text-[#94A3B8] border border-[#1E293B] font-mono">
                    {{ cap }}
                  </span>
                }
              </div>

              @if (conn && conn.last_sync_at) {
                <div class="text-[10px] font-mono text-[#64748B] mt-3">
                  Última sincronización: {{ conn.last_sync_at | date:'dd/MM/yyyy HH:mm' }}
                </div>
              }
            </div>

            <!-- Actions -->
            <div class="pt-4 border-t border-[#1E293B] flex items-center justify-between gap-2">
              @if (conn) {
                <button
                  (click)="testConnection(conn.id)"
                  class="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1E293B] hover:bg-[#334155] text-white border border-[#334155] transition flex items-center gap-1.5"
                >
                  <svg class="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                  </svg>
                  Probar Conexión
                </button>
                <button
                  (click)="disconnect(conn.id)"
                  class="px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition"
                >
                  Desconectar
                </button>
              } @else {
                <button
                  (click)="openConnectModal(provider)"
                  class="w-full py-1.5 rounded-lg text-xs font-medium bg-[#2B7BFF] hover:bg-blue-600 text-white transition flex items-center justify-center gap-1.5 shadow-xs"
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

      <!-- MODAL: Conectar Proveedor -->
      @if (showConnectModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div class="bg-[#0F172A] border border-[#1E293B] rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div class="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h3 class="text-sm font-bold text-white flex items-center gap-2">
                Conectar {{ activeProvider?.name }}
              </h3>
              <button (click)="showConnectModal.set(false)" class="text-[#64748B] hover:text-white">✕</button>
            </div>

            <div class="space-y-3 text-xs">
              <div>
                <label class="block text-[#94A3B8] mb-1">Nombre Descriptivo de la Conexión</label>
                <input
                  type="text"
                  [(ngModel)]="connectForm.name"
                  placeholder="ej. Línea WhatsApp Ventas Principal"
                  class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                />
              </div>

              <!-- Campos específicos por proveedor -->
              @if (activeProvider?.code === 'meta_whatsapp') {
                <div>
                  <label class="block text-[#94A3B8] mb-1">Access Token de Meta (Permanente)</label>
                  <input
                    type="password"
                    [(ngModel)]="connectForm.credentials['access_token']"
                    placeholder="EAABw..."
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden font-mono"
                  />
                </div>
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[#94A3B8] mb-1">Phone Number ID</label>
                    <input
                      type="text"
                      [(ngModel)]="connectForm.credentials['phone_number_id']"
                      placeholder="1092837465"
                      class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden font-mono"
                    />
                  </div>
                  <div>
                    <label class="block text-[#94A3B8] mb-1">WhatsApp Business ID</label>
                    <input
                      type="text"
                      [(ngModel)]="connectForm.credentials['waba_id']"
                      placeholder="5544332211"
                      class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden font-mono"
                    />
                  </div>
                </div>
              }

              @if (activeProvider?.code === 'google_calendar') {
                <div>
                  <label class="block text-[#94A3B8] mb-1">Google Client ID</label>
                  <input
                    type="text"
                    [(ngModel)]="connectForm.credentials['client_id']"
                    placeholder="123456789.apps.googleusercontent.com"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Google Client Secret</label>
                  <input
                    type="password"
                    [(ngModel)]="connectForm.credentials['client_secret']"
                    placeholder="GOCSPX-..."
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden font-mono"
                  />
                </div>
              }

              @if (activeProvider?.code === 'resend_email') {
                <div>
                  <label class="block text-[#94A3B8] mb-1">Resend API Key</label>
                  <input
                    type="password"
                    [(ngModel)]="connectForm.credentials['api_key']"
                    placeholder="re_123456789"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label class="block text-[#94A3B8] mb-1">Correo Remitente Autorizado</label>
                  <input
                    type="email"
                    [(ngModel)]="connectForm.credentials['from_email']"
                    placeholder="notificaciones@tuempresa.com"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden"
                  />
                </div>
              }

              @if (activeProvider?.code === 'n8n_webhooks' || activeProvider?.code === 'stripe_payments') {
                <div>
                  <label class="block text-[#94A3B8] mb-1">URL de Destino / Webhook Endpoint</label>
                  <input
                    type="url"
                    [(ngModel)]="connectForm.credentials['webhook_url']"
                    placeholder="https://tu-n8n.com/webhook/crm-events"
                    class="w-full bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2 text-white focus:outline-hidden font-mono"
                  />
                </div>
              }

              <div class="p-3 rounded-lg bg-[#131B2E] border border-[#1E293B] text-[11px] text-[#94A3B8] flex items-start gap-2">
                <svg class="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
                </svg>
                <span>Tus credenciales se cifran simétricamente en el backend con AES-256 y nunca son expuestas al navegador ni a otros inquilinos.</span>
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-3 border-t border-[#1E293B]">
              <button
                (click)="showConnectModal.set(false)"
                class="px-3 py-1.5 rounded-lg text-xs text-[#94A3B8] hover:bg-[#1E293B] transition"
              >
                Cancelar
              </button>
              <button
                (click)="submitConnection()"
                class="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#2B7BFF] hover:bg-blue-600 text-white transition flex items-center gap-1.5 shadow-sm"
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
    this.loadProviders();
    this.loadConnections();
  }

  loadProviders(): void {
    this.integrationService.getProviders().subscribe({
      next: (res) => this.providers.set(res.data ?? []),
    });
  }

  loadConnections(): void {
    this.integrationService.getConnections().subscribe({
      next: (res) => this.connections.set(res.data ?? []),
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
