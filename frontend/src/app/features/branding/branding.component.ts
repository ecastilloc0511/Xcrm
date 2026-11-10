import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BrandingService } from '../../core/services/branding.service';
import { TenantService } from '../../core/services/tenant.service';
import { TenantBranding, UpdateBrandingPayload } from '../../core/models/branding.model';

@Component({
  selector: 'app-branding',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto p-4 sm:p-6">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div class="flex items-center gap-3.5">
          <span class="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0 shadow-xs">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"></path>
            </svg>
          </span>
          <div>
            <h1 class="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
              Tenant Branding Engine
              <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Design Tokens
              </span>
            </h1>
            <p class="text-xs text-slate-500 mt-0.5">
              Personalización visual de la empresa: logotipos, paleta de colores CSS, tipografía y documentos para
              <strong class="text-slate-800">{{ tenantService.currentTenant()?.commercial_name }}</strong>.
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2.5">
          <button
            (click)="resetDefaults()"
            [disabled]="saving()"
            class="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 transition shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <svg class="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
            </svg>
            Restaurar Predeterminados
          </button>
          <button
            (click)="saveBranding()"
            [disabled]="saving()"
            class="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            @if (saving()) {
              <div class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Guardando...</span>
            } @else {
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
              </svg>
              <span>Guardar Identidad</span>
            }
          </button>
        </div>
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

      <!-- Live Preview Card -->
      <div class="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 class="text-sm font-bold text-slate-900 flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Previsualización en Vivo de la Identidad Empresarial
          </h2>
          <span class="text-[11px] font-mono text-slate-400">Tokens Reactivos CSS</span>
        </div>

        <div class="p-6 rounded-xl border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-6" [style.backgroundColor]="form.theme_mode === 'dark' ? '#0F172A' : '#F8FAFC'">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center p-2 shadow-xs overflow-hidden">
              @if (form.logo_url) {
                <img [src]="form.logo_url" alt="Logo de Empresa" class="w-full h-full object-contain" />
              } @else {
                <span class="font-extrabold text-lg text-slate-800 tracking-tight">XCRM</span>
              }
            </div>
            <div>
              <h3 class="text-base font-bold tracking-tight" [style.color]="form.theme_mode === 'dark' ? '#FFFFFF' : '#0F172A'" [style.fontFamily]="form.font_family">
                {{ tenantService.currentTenant()?.commercial_name }}
              </h3>
              <p class="text-xs" [style.color]="form.theme_mode === 'dark' ? '#94A3B8' : '#64748B'">
                Plataforma Empresarial Multi-Tenant
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold shadow-xs">
              <span class="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0" [style.backgroundColor]="form.primary_color"></span>
              <span class="font-mono text-[11px]">{{ form.primary_color }}</span>
            </div>

            <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold shadow-xs">
              <span class="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0" [style.backgroundColor]="form.accent_color"></span>
              <span class="font-mono text-[11px]">{{ form.accent_color }}</span>
            </div>

            <button
              class="px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-xs transition"
              [style.backgroundColor]="form.primary_color"
            >
              Botón Primario
            </button>
            <span
              class="px-2.5 py-1 rounded-full text-xs font-semibold text-white"
              [style.backgroundColor]="form.accent_color"
            >
              Badge Acento
            </span>
          </div>
        </div>
      </div>

      <!-- Settings Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Col 1: Paleta de Colores y Modo -->
        <div class="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5">
          <h3 class="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <svg class="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"></path>
            </svg>
            Paleta de Colores CSS
          </h3>

          <div class="space-y-4 text-xs">
            <!-- Color Primario -->
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Color Primario (Acciones & Botones)</label>
              <div class="flex items-center gap-2">
                <input
                  type="color"
                  [(ngModel)]="form.primary_color"
                  (ngModelChange)="onLiveChange()"
                  class="w-10 h-10 rounded-lg border border-slate-300 p-0.5 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  [(ngModel)]="form.primary_color"
                  (ngModelChange)="onLiveChange()"
                  placeholder="#2B7BFF"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800 uppercase text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>

            <!-- Color Secundario -->
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Color Secundario (Superficies & Contenedores)</label>
              <div class="flex items-center gap-2">
                <input
                  type="color"
                  [(ngModel)]="form.secondary_color"
                  (ngModelChange)="onLiveChange()"
                  class="w-10 h-10 rounded-lg border border-slate-300 p-0.5 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  [(ngModel)]="form.secondary_color"
                  (ngModelChange)="onLiveChange()"
                  placeholder="#0A1024"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800 uppercase text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>

            <!-- Color Acento -->
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Color de Acento (Éxito, Destacados & Badges)</label>
              <div class="flex items-center gap-2">
                <input
                  type="color"
                  [(ngModel)]="form.accent_color"
                  (ngModelChange)="onLiveChange()"
                  class="w-10 h-10 rounded-lg border border-slate-300 p-0.5 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  [(ngModel)]="form.accent_color"
                  (ngModelChange)="onLiveChange()"
                  placeholder="#10B981"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800 uppercase text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>

            <!-- Color Barra Lateral -->
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Color de Barra Lateral (Sidebar)</label>
              <div class="flex items-center gap-2">
                <input
                  type="color"
                  [(ngModel)]="form.sidebar_color"
                  (ngModelChange)="onLiveChange()"
                  class="w-10 h-10 rounded-lg border border-slate-300 p-0.5 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  [(ngModel)]="form.sidebar_color"
                  (ngModelChange)="onLiveChange()"
                  placeholder="#0A1024"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800 uppercase text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>

            <!-- Modo de Tema -->
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Preferencia de Tema</label>
              <select
                [(ngModel)]="form.theme_mode"
                (ngModelChange)="onLiveChange()"
                class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                <option value="light">Modo Claro (Recomendado Corporativo)</option>
                <option value="dark">Modo Oscuro</option>
                <option value="system">Automático (Preferencia del Sistema)</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Col 2: Tipografía & Archivos de Marca -->
        <div class="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5">
          <h3 class="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <svg class="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
            </svg>
            Tipografía & Archivos
          </h3>

          <div class="space-y-4 text-xs">
            <!-- Tipografía -->
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Tipografía Corporativa</label>
              <select
                [(ngModel)]="form.font_family"
                (ngModelChange)="onLiveChange()"
                class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                <option value="Inter, sans-serif">Inter (Estándar SaaS)</option>
                <option value="'Plus Jakarta Sans', sans-serif">Plus Jakarta Sans (Moderno)</option>
                <option value="Poppins, sans-serif">Poppins (Geométrico)</option>
                <option value="Roboto, sans-serif">Roboto (Corporativo)</option>
                <option value="Outfit, sans-serif">Outfit (Editorial)</option>
              </select>
            </div>

            <!-- Upload Logotipo Principal -->
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Logotipo Principal (PNG, SVG o WebP, max 2MB)</label>
              <div class="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-xl p-4 text-center transition cursor-pointer bg-slate-50">
                <input
                  type="file"
                  (change)="onFileSelected($event, 'logo')"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  class="hidden"
                  #logoInput
                />
                <button
                  type="button"
                  (click)="logoInput.click()"
                  class="text-indigo-600 hover:text-indigo-800 font-semibold text-xs cursor-pointer"
                >
                  Subir nuevo logotipo
                </button>
                <p class="text-[11px] text-slate-400 mt-1">Recomendado: 400x120px transparente</p>
              </div>
            </div>

            <!-- Upload Favicon -->
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Favicon de Navegador (ICO, PNG o SVG)</label>
              <div class="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-xl p-4 text-center transition cursor-pointer bg-slate-50">
                <input
                  type="file"
                  (change)="onFileSelected($event, 'favicon')"
                  accept="image/x-icon,image/vnd.microsoft.icon,image/png,image/svg+xml"
                  class="hidden"
                  #favInput
                />
                <button
                  type="button"
                  (click)="favInput.click()"
                  class="text-indigo-600 hover:text-indigo-800 font-semibold text-xs cursor-pointer"
                >
                  Subir nuevo favicon
                </button>
                <p class="text-[11px] text-slate-400 mt-1">Recomendado: 32x32px o 64x64px</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Col 3: Documentos Comerciales & Fiscales -->
        <div class="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5">
          <h3 class="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <svg class="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
            Textos en Documentos
          </h3>

          <div class="space-y-4 text-xs">
            <!-- Pie de Factura FEL -->
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Pie de Página para Facturas SAT FEL</label>
              <textarea
                [(ngModel)]="form.invoice_footer_text"
                rows="3"
                placeholder="ej. Sujeto a pagos trimestrales ISR. Gracias por su preferencia."
                class="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              ></textarea>
              <span class="text-[10px] text-slate-400">Aparecerá impreso al pie de los comprobantes electrónicos SAT.</span>
            </div>

            <!-- Cláusulas Cotizaciones -->
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Cláusulas de Cotizaciones & Propuestas</label>
              <textarea
                [(ngModel)]="form.quote_disclaimer"
                rows="3"
                placeholder="ej. Cotización válida por 15 días calendario. Precios incluyen IVA."
                class="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              ></textarea>
              <span class="text-[10px] text-slate-400">Texto legal visible en las cotizaciones generadas.</span>
            </div>

            <!-- Nota de Aislamiento -->
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-[11px] flex items-start gap-2">
              <svg class="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <span>Esta configuración visual pertenece exclusivamente al tenant autenticado y se aplica de forma reactiva en el CRM, cotizaciones y widgets.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class BrandingComponent implements OnInit {
  protected readonly brandingService = inject(BrandingService);
  protected readonly tenantService = inject(TenantService);

  saving = signal(false);
  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  form: {
    primary_color: string;
    secondary_color: string;
    accent_color: string;
    sidebar_color: string;
    theme_mode: 'light' | 'dark' | 'system';
    font_family: string;
    invoice_footer_text: string;
    quote_disclaimer: string;
    logo_url: string | null;
    favicon_url: string | null;
  } = {
    primary_color: '#2B7BFF',
    secondary_color: '#0A1024',
    accent_color: '#10B981',
    sidebar_color: '#0A1024',
    theme_mode: 'light',
    font_family: 'Inter, sans-serif',
    invoice_footer_text: '',
    quote_disclaimer: '',
    logo_url: null,
    favicon_url: null,
  };

  ngOnInit(): void {
    this.loadBranding();
  }

  loadBranding(): void {
    this.brandingService.getBranding().subscribe({
      next: (res) => {
        if (res.data) {
          this.form = {
            primary_color: res.data.primary_color || '#2B7BFF',
            secondary_color: res.data.secondary_color || '#0A1024',
            accent_color: res.data.accent_color || '#10B981',
            sidebar_color: res.data.sidebar_color || '#0A1024',
            theme_mode: res.data.theme_mode || 'light',
            font_family: res.data.font_family || 'Inter, sans-serif',
            invoice_footer_text: res.data.invoice_footer_text || '',
            quote_disclaimer: res.data.quote_disclaimer || '',
            logo_url: res.data.logo_url,
            favicon_url: res.data.favicon_url,
          };
        }
      },
      error: () => {
        this.errorMessage.set('No se pudo cargar la configuración de marca.');
      },
    });
  }

  onLiveChange(): void {
    this.brandingService.applyBrandingTheme({
      ...this.form,
      id: 0,
      tenant_id: '',
      logo_dark_url: null,
      custom_css: null,
      is_active: true,
    });
  }

  saveBranding(): void {
    this.saving.set(true);
    this.successMessage.set(null);
    this.errorMessage.set(null);

    const payload: UpdateBrandingPayload = {
      primary_color: this.form.primary_color,
      secondary_color: this.form.secondary_color,
      accent_color: this.form.accent_color,
      sidebar_color: this.form.sidebar_color,
      theme_mode: this.form.theme_mode,
      font_family: this.form.font_family,
      invoice_footer_text: this.form.invoice_footer_text,
      quote_disclaimer: this.form.quote_disclaimer,
    };

    this.brandingService.updateBranding(payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.successMessage.set('Identidad de marca guardada y aplicada exitosamente.');
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(err.error?.message || 'Error al guardar la configuración de marca.');
      },
    });
  }

  onFileSelected(event: Event, assetType: string): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    this.saving.set(true);
    this.successMessage.set(null);
    this.errorMessage.set(null);

    this.brandingService.uploadAsset(file, assetType).subscribe({
      next: (res) => {
        this.saving.set(false);
        if (res.data?.branding) {
          if (assetType === 'logo') {
            this.form.logo_url = res.data.branding.logo_url;
          } else if (assetType === 'favicon') {
            this.form.favicon_url = res.data.branding.favicon_url;
          }
        }
        this.successMessage.set(`Archivo de ${assetType} subido y aplicado exitosamente.`);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(err.error?.message || 'Error al subir el archivo de marca.');
      },
    });
  }

  resetDefaults(): void {
    if (!confirm('¿Deseas restaurar la identidad de marca a los valores predeterminados corporativos?')) return;

    this.saving.set(true);
    this.brandingService.resetBranding().subscribe({
      next: (res) => {
        this.saving.set(false);
        if (res.data) {
          this.form.primary_color = res.data.primary_color;
          this.form.secondary_color = res.data.secondary_color;
          this.form.accent_color = res.data.accent_color;
          this.form.sidebar_color = res.data.sidebar_color;
          this.form.theme_mode = res.data.theme_mode;
          this.form.font_family = res.data.font_family;
          this.successMessage.set('Identidad restaurada a los valores predeterminados corporativos.');
        }
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set('Error al restaurar los valores predeterminados.');
      },
    });
  }
}
