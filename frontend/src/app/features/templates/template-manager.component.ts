import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { TemplateService } from '../../core/services/template.service';
import { TenantService } from '../../core/services/tenant.service';
import {
  NotificationTemplate,
  NotificationDispatch,
  TemplatePreview,
  SaveTemplatePayload,
} from '../../core/models/template.model';

@Component({
  selector: 'app-template-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto p-4 sm:p-6">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div class="flex items-center gap-3.5">
          <span class="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0 shadow-xs">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
            </svg>
          </span>
          <div>
            <h1 class="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
              Plantillas & Notificaciones
              <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Motor Multicanal
              </span>
            </h1>
            <p class="text-xs text-slate-500 mt-0.5">
              Administración de plantillas transaccionales (Correo, WhatsApp y Notificaciones) para
              <strong class="text-slate-800">{{ tenantService.currentTenant()?.commercial_name }}</strong>.
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            (click)="activeView.set('templates')"
            [ngClass]="activeView() === 'templates' ? 'bg-indigo-600 text-white font-semibold' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'"
            class="px-3.5 py-2 rounded-lg text-xs transition shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16m-7 6h7"></path>
            </svg>
            Catálogo de Plantillas
          </button>
          <button
            (click)="loadDispatches(); activeView.set('dispatches')"
            [ngClass]="activeView() === 'dispatches' ? 'bg-indigo-600 text-white font-semibold' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'"
            class="px-3.5 py-2 rounded-lg text-xs transition shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            Historial de Envíos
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

      <!-- VIEW: Plantillas -->
      @if (activeView() === 'templates') {
        <!-- Filter Bar -->
        <div class="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-200 pb-3 text-xs">
          <!-- Channel Tabs -->
          <div class="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
            <button
              (click)="selectedChannel.set('')"
              [ngClass]="selectedChannel() === '' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
              class="px-3 py-1.5 rounded-lg transition whitespace-nowrap cursor-pointer"
            >
              Todos los Canales
            </button>
            <button
              (click)="selectedChannel.set('email')"
              [ngClass]="selectedChannel() === 'email' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
              class="px-3 py-1.5 rounded-lg transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer"
            >
              <span class="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
              Correo (Email)
            </button>
            <button
              (click)="selectedChannel.set('whatsapp')"
              [ngClass]="selectedChannel() === 'whatsapp' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
              class="px-3 py-1.5 rounded-lg transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer"
            >
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              WhatsApp
            </button>
          </div>

          <!-- Category Select -->
          <div class="flex items-center gap-2 self-end sm:self-auto">
            <span class="text-slate-500 font-medium text-xs">Categoría:</span>
            <select
              [(ngModel)]="selectedCategory"
              class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            >
              <option value="">Todas las Categorías</option>
              <option value="crm">Comercial & Ventas (CRM)</option>
              <option value="fiscal">Facturación & Pagos (FEL)</option>
              <option value="appointments">Citas & Turnos</option>
              <option value="auth">Seguridad & Usuarios</option>
            </select>
          </div>
        </div>

        <!-- Template Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          @for (template of filteredTemplates(); track (template.code + '_' + template.channel)) {
            <div class="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs hover:border-slate-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4">
              <div>
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <span
                      class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border"
                      [ngClass]="{
                        'bg-blue-50 text-blue-700 border-blue-200': template.channel === 'email',
                        'bg-emerald-50 text-emerald-700 border-emerald-200': template.channel === 'whatsapp',
                        'bg-purple-50 text-purple-700 border-purple-200': template.channel === 'sms'
                      }"
                    >
                      {{ template.channel }}
                    </span>
                    <h3 class="text-sm font-bold text-slate-900 mt-2">{{ template.name }}</h3>
                    <span class="text-[11px] font-mono text-slate-400">code: {{ template.code }}</span>
                  </div>

                  @if (template.is_customized) {
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      Personalizada
                    </span>
                  } @else {
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                      Sistema
                    </span>
                  }
                </div>

                @if (template.subject) {
                  <div class="mt-3 p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-700 font-medium">
                    <span class="text-slate-400 block text-[10px] font-bold uppercase">Asunto:</span>
                    <span class="truncate block">{{ template.subject }}</span>
                  </div>
                }

                <!-- Variables chips -->
                <div class="mt-3">
                  <span class="text-[10px] text-slate-400 uppercase font-semibold block mb-1">Variables Disponibles:</span>
                  <div class="flex flex-wrap gap-1">
                    @for (v of template.available_variables; track v) {
                      <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                        {{ '{' + '{' + v + '}' + '}' }}
                      </span>
                    }
                  </div>
                </div>
              </div>

              <!-- Actions -->
              <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  (click)="openPreview(template)"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <svg class="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                  </svg>
                  Vista Previa
                </button>

                <button
                  (click)="openEditor(template)"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                  </svg>
                  Editar
                </button>
              </div>
            </div>
          }
        </div>
      }

      <!-- VIEW: Historial de Envíos (Dispatches) -->
      @if (activeView() === 'dispatches') {
        <div class="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div class="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-900">Últimos Envíos y Notificaciones Transaccionales</h3>
            <button
              (click)="loadDispatches()"
              class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition cursor-pointer"
            >
              Actualizar
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs text-slate-700">
              <thead class="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th class="px-5 py-3.5">Destinatario</th>
                  <th class="px-5 py-3.5">Plantilla</th>
                  <th class="px-5 py-3.5">Canal</th>
                  <th class="px-5 py-3.5">Asunto / Resumen</th>
                  <th class="px-5 py-3.5 text-center">Estado</th>
                  <th class="px-5 py-3.5">Fecha</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @if (dispatches().length === 0) {
                  <tr>
                    <td colspan="6" class="px-6 py-12 text-center text-slate-400">
                      No hay registros de envíos recientes en este tenant.
                    </td>
                  </tr>
                } @else {
                  @for (dispatch of dispatches(); track dispatch.id) {
                    <tr class="hover:bg-slate-50/80 transition">
                      <td class="px-5 py-3.5 font-semibold text-slate-900">{{ dispatch.recipient }}</td>
                      <td class="px-5 py-3.5 font-mono text-[11px]">{{ dispatch.template_code }}</td>
                      <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase" [ngClass]="dispatch.channel === 'email' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'">
                          {{ dispatch.channel }}
                        </span>
                      </td>
                      <td class="px-5 py-3.5 truncate max-w-xs">{{ dispatch.subject || dispatch.content }}</td>
                      <td class="px-5 py-3.5 text-center">
                        <span
                          class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                          [ngClass]="dispatch.status === 'sent' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'"
                        >
                          {{ dispatch.status === 'sent' ? 'Enviado' : 'Fallido' }}
                        </span>
                      </td>
                      <td class="px-5 py-3.5 font-mono text-[11px] text-slate-400">
                        {{ dispatch.sent_at || dispatch.created_at | date:'dd/MM/yyyy HH:mm' }}
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- MODAL: Editor de Plantilla -->
      @if (editingTemplate()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div class="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-2xl text-slate-900 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 class="text-base font-bold text-slate-900">Editar Plantilla: {{ editingTemplate()?.name }}</h3>
                <span class="text-xs text-slate-400 font-mono">code: {{ editingTemplate()?.code }} | Canal: {{ editingTemplate()?.channel }}</span>
              </div>
              <button (click)="editingTemplate.set(null)" class="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <!-- Subject (if email) -->
            @if (editingTemplate()?.channel === 'email') {
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Línea de Asunto</label>
                <input
                  type="text"
                  [(ngModel)]="editorForm.subject"
                  placeholder="Asunto del correo con variables..."
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            }

            <!-- Insert Variable Bar -->
            <div>
              <span class="block text-xs font-semibold text-slate-700 mb-1.5">Variables Disponibles (Clic para insertar):</span>
              <div class="flex flex-wrap gap-1.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                @for (v of editingTemplate()?.available_variables; track v) {
                  <button
                    type="button"
                    (click)="insertVariable(v)"
                    class="px-2 py-1 rounded bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-[11px] font-mono text-slate-700 hover:text-indigo-700 transition cursor-pointer"
                  >
                    + {{ '{' + '{' + v + '}' + '}' }}
                  </button>
                }
              </div>
            </div>

            <!-- Body HTML -->
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Cuerpo del Mensaje (HTML / Texto)</label>
              <textarea
                [(ngModel)]="editorForm.body_html"
                rows="10"
                class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-xs text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              ></textarea>
            </div>

            <div class="flex items-center justify-between pt-3 border-t border-slate-200">
              <div>
                @if (editingTemplate()?.is_customized) {
                  <button
                    type="button"
                    (click)="resetTemplate(editingTemplate()!)"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                  >
                    Restaurar Predeterminada
                  </button>
                }
              </div>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  (click)="editingTemplate.set(null)"
                  class="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  (click)="saveTemplate()"
                  class="px-5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs cursor-pointer"
                >
                  Guardar Cambios
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- MODAL: Vista Previa y Prueba de Envío -->
      @if (previewData()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div class="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl text-slate-900 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 class="text-base font-bold text-slate-900">Vista Previa: {{ previewData()?.name }}</h3>
                <span class="text-xs text-slate-400 font-mono">Renderizado en Vivo con Identidad de Marca</span>
              </div>
              <button (click)="previewData.set(null)" class="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            @if (previewData()?.subject) {
              <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <span class="text-slate-400 font-bold uppercase text-[10px] block">Asunto:</span>
                <span class="text-slate-900 font-semibold">{{ previewData()?.subject }}</span>
              </div>
            }

            <!-- Rendered Container -->
            <div class="border border-slate-200 rounded-xl p-4 bg-slate-50 max-h-96 overflow-y-auto">
              <div [innerHTML]="sanitizedPreviewHtml()"></div>
            </div>

            <!-- Send Test Action -->
            <div class="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div class="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="email"
                  [(ngModel)]="testRecipient"
                  placeholder="ejemplo@correo.com"
                  class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 w-full sm:w-64 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  (click)="sendTest()"
                  [disabled]="sendingTest() || !testRecipient"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-xs whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  {{ sendingTest() ? 'Enviando...' : 'Enviar Prueba' }}
                </button>
              </div>

              <button
                type="button"
                (click)="previewData.set(null)"
                class="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer self-end sm:self-auto"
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
export class TemplateManagerComponent implements OnInit {
  protected readonly templateService = inject(TemplateService);
  protected readonly tenantService = inject(TenantService);
  private readonly sanitizer = inject(DomSanitizer);

  templates = signal<NotificationTemplate[]>([]);
  dispatches = signal<NotificationDispatch[]>([]);
  activeView = signal<'templates' | 'dispatches'>('templates');
  selectedChannel = signal<string>('');
  selectedCategory = signal<string>('');

  editingTemplate = signal<NotificationTemplate | null>(null);
  editorForm = {
    subject: '',
    body_html: '',
  };

  previewData = signal<TemplatePreview | null>(null);
  testRecipient = '';
  sendingTest = signal(false);

  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  filteredTemplates = computed(() => {
    let list = this.templates();
    const ch = this.selectedChannel();
    const cat = this.selectedCategory();

    if (ch) list = list.filter((t) => t.channel === ch);
    if (cat) list = list.filter((t) => t.category === cat);

    return list;
  });

  sanitizedPreviewHtml = computed<SafeHtml>(() => {
    const raw = this.previewData()?.body_html || '';
    return this.sanitizer.bypassSecurityTrustHtml(raw);
  });

  ngOnInit(): void {
    this.loadTemplates();
  }

  loadTemplates(): void {
    this.templateService.getTemplates().subscribe({
      next: (res) => this.templates.set(res.data ?? []),
      error: () => this.errorMessage.set('Error al cargar plantillas.'),
    });
  }

  loadDispatches(): void {
    this.templateService.getDispatches().subscribe({
      next: (res) => this.dispatches.set(res.data ?? []),
    });
  }

  openEditor(template: NotificationTemplate): void {
    this.editingTemplate.set(template);
    this.editorForm = {
      subject: template.subject || '',
      body_html: template.body_html || '',
    };
  }

  insertVariable(varName: string): void {
    const token = `{{${varName}}}`;
    this.editorForm.body_html += ` ${token}`;
  }

  saveTemplate(): void {
    const tpl = this.editingTemplate();
    if (!tpl) return;

    this.templateService
      .saveOverride(tpl.code, {
        channel: tpl.channel,
        subject: this.editorForm.subject,
        body_html: this.editorForm.body_html,
      })
      .subscribe({
        next: () => {
          this.editingTemplate.set(null);
          this.successMessage.set(`Plantilla [${tpl.name}] guardada exitosamente.`);
          this.loadTemplates();
        },
        error: (err) => this.errorMessage.set(err.error?.message || 'Error al guardar plantilla.'),
      });
  }

  resetTemplate(tpl: NotificationTemplate): void {
    if (!confirm(`¿Restaurar la plantilla [${tpl.name}] a la versión predeterminada del sistema?`)) return;

    this.templateService.resetDefault(tpl.code, tpl.channel).subscribe({
      next: () => {
        this.editingTemplate.set(null);
        this.successMessage.set(`Plantilla restaurada a los valores del sistema.`);
        this.loadTemplates();
      },
    });
  }

  openPreview(tpl: NotificationTemplate): void {
    this.templateService.preview(tpl.code, tpl.channel).subscribe({
      next: (res) => {
        if (res.data) {
          this.previewData.set(res.data);
          this.testRecipient = 'prueba@empresa.com';
        }
      },
    });
  }

  sendTest(): void {
    const prev = this.previewData();
    if (!prev || !this.testRecipient) return;

    this.sendingTest.set(true);
    this.templateService.sendTest(prev.template_code, this.testRecipient, prev.channel).subscribe({
      next: () => {
        this.sendingTest.set(false);
        this.successMessage.set(`Notificación de prueba enviada a ${this.testRecipient}.`);
      },
      error: () => {
        this.sendingTest.set(false);
        this.errorMessage.set('Error al enviar la prueba.');
      },
    });
  }
}

