import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LeadService } from '../../../core/services/lead.service';
import { TenantService } from '../../../core/services/tenant.service';
import { Lead } from '../../../core/models/lead.model';

@Component({
  selector: 'app-leads',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto">
      <!-- Top Action Bar -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-white tracking-tight">Prospectos Comerciales (Leads)</h2>
          <p class="text-xs text-slate-400 mt-1">
            Captura, calificación y conversión de oportunidades para
            <strong class="text-slate-300">{{ tenantService.currentTenant()?.commercial_name }}</strong>
          </p>
        </div>

        <button
          (click)="openCreateModal()"
          class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition shadow-sm flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
          </svg>
          Nuevo Prospecto
        </button>
      </div>

      <!-- Filters & Search Toolbar -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-3 shadow-sm">
        <div class="w-full md:w-96 relative">
          <input
            type="text"
            [value]="searchQuery()"
            (input)="onSearchInput($event)"
            placeholder="Buscar por título, nombre, empresa, código o correo..."
            class="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
          <svg class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
          </svg>
        </div>

        <div class="flex items-center gap-3 w-full md:w-auto">
          <select
            [value]="selectedStatus()"
            (change)="onStatusChange($event)"
            class="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs focus:outline-none cursor-pointer"
          >
            <option value="">Todos los Estados</option>
            <option value="new">Nuevo</option>
            <option value="contacted">Contactado</option>
            <option value="qualified">Calificado</option>
            <option value="unqualified">No Calificado</option>
            <option value="converted">Convertido</option>
          </select>

          <select
            [value]="selectedRating()"
            (change)="onRatingChange($event)"
            class="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs focus:outline-none cursor-pointer"
          >
            <option value="">Cualquier Calificación</option>
            <option value="hot">🔥 Caliente (Alta Intención)</option>
            <option value="warm">⚡ Tibio (En Evaluación)</option>
            <option value="cold">❄️ Frío (Inicial)</option>
          </select>
        </div>
      </div>

      <!-- Alerts -->
      @if (successMessage()) {
        <div class="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm flex items-center justify-between">
          <span>{{ successMessage() }}</span>
          <button (click)="successMessage.set(null)" class="text-emerald-400 hover:text-white cursor-pointer">&times;</button>
        </div>
      }

      @if (errorMessage()) {
        <div class="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-center justify-between">
          <span>{{ errorMessage() }}</span>
          <button (click)="errorMessage.set(null)" class="text-rose-400 hover:text-white cursor-pointer">&times;</button>
        </div>
      }

      <!-- Leads Table -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-slate-300">
            <thead class="bg-slate-800/60 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th class="px-6 py-3.5">Código / Fecha</th>
                <th class="px-6 py-3.5">Oportunidad / Título</th>
                <th class="px-6 py-3.5">Contacto / Empresa</th>
                <th class="px-6 py-3.5">Origen & Calificación</th>
                <th class="px-6 py-3.5 text-right">Valor Estimado</th>
                <th class="px-6 py-3.5">Estado</th>
                <th class="px-6 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/80">
              @if (loading()) {
                <tr>
                  <td colspan="7" class="px-6 py-8 text-center text-slate-500">
                    Cargando prospectos comerciales...
                  </td>
                </tr>
              } @else if (leads().length === 0) {
                <tr>
                  <td colspan="7" class="px-6 py-8 text-center text-slate-500">
                    No se encontraron prospectos registrados.
                  </td>
                </tr>
              } @else {
                @for (item of leads(); track item.id) {
                  <tr class="hover:bg-slate-800/40 transition">
                    <td class="px-6 py-4">
                      <span class="block font-mono text-xs font-semibold text-indigo-400">
                        {{ item.code }}
                      </span>
                      <span class="text-[10px] text-slate-500 block">
                        {{ item.created_at ? (item.created_at | date:'dd/MM/yyyy') : '' }}
                      </span>
                    </td>
                    <td class="px-6 py-4">
                      <div class="font-medium text-white truncate max-w-xs">{{ item.title }}</div>
                      @if (item.notes) {
                        <div class="text-[11px] text-slate-400 truncate max-w-xs">{{ item.notes }}</div>
                      }
                    </td>
                    <td class="px-6 py-4 text-xs">
                      <div class="text-slate-200 font-medium">{{ item.full_name }}</div>
                      @if (item.company_name) {
                        <div class="text-[11px] text-slate-400 font-semibold truncate max-w-xs">{{ item.company_name }}</div>
                      }
                      <div class="text-[11px] text-slate-500 font-mono">{{ item.phone ?? item.email ?? '-' }}</div>
                    </td>
                    <td class="px-6 py-4">
                      <div class="flex items-center gap-2">
                        <span class="inline-block text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          {{ item.source }}
                        </span>
                        @if (item.rating === 'hot') {
                          <span class="text-[11px] font-bold text-rose-400">🔥 Caliente</span>
                        } @else if (item.rating === 'warm') {
                          <span class="text-[11px] font-medium text-amber-400">⚡ Tibio</span>
                        } @else {
                          <span class="text-[11px] text-slate-400">❄️ Frío</span>
                        }
                      </div>
                    </td>
                    <td class="px-6 py-4 text-right font-mono text-xs text-slate-200 font-semibold">
                      {{ tenantService.currentTenant()?.currency ?? 'GTQ' }} {{ item.estimated_value | number:'1.2-2' }}
                    </td>
                    <td class="px-6 py-4">
                      @if (item.status === 'converted') {
                        <span class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                          ✓ Convertido
                        </span>
                      } @else if (item.status === 'qualified') {
                        <span class="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded">
                          Calificado
                        </span>
                      } @else if (item.status === 'contacted') {
                        <span class="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                          Contactado
                        </span>
                      } @else if (item.status === 'unqualified') {
                        <span class="text-[11px] text-slate-500 bg-slate-800 px-2 py-0.5 rounded">Descartado</span>
                      } @else {
                        <span class="text-[11px] text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded">Nuevo</span>
                      }
                    </td>
                    <td class="px-6 py-4 text-right">
                      <div class="flex items-center justify-end gap-2">
                        @if (item.status !== 'converted') {
                          <button
                            (click)="openConvertModal(item)"
                            class="px-2.5 py-1 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-sm cursor-pointer"
                            title="Convertir a Cliente"
                          >
                            Convertir
                          </button>
                        }
                        <button
                          (click)="onEditLead(item)"
                          class="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded transition cursor-pointer"
                          title="Editar Prospecto"
                        >
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path>
                          </svg>
                        </button>
                        <button
                          (click)="onDeleteLead(item)"
                          class="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition cursor-pointer"
                          title="Eliminar Prospecto"
                        >
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Create / Edit Lead Modal -->
      @if (showModal()) {
        <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div class="bg-slate-900 border border-slate-800 rounded-xl max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
              <h3 class="text-lg font-bold text-white">
                {{ isEditing() ? 'Editar Prospecto' : 'Registrar Nuevo Prospecto' }}
              </h3>
              <button (click)="showModal.set(false)" class="text-slate-400 hover:text-white cursor-pointer">&times;</button>
            </div>

            <form [formGroup]="form" (ngSubmit)="onSubmitForm()" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Código Único *</label>
                  <input
                    type="text"
                    formControlName="code"
                    placeholder="ej. LEAD-001"
                    class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Título / Interés *</label>
                  <input
                    type="text"
                    formControlName="title"
                    placeholder="ej. Interés en 25 licencias CRM"
                    class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Nombre *</label>
                  <input
                    type="text"
                    formControlName="first_name"
                    placeholder="Nombre del contacto"
                    class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Apellido</label>
                  <input
                    type="text"
                    formControlName="last_name"
                    placeholder="Apellido"
                    class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Empresa / Negocio</label>
                <input
                  type="text"
                  formControlName="company_name"
                  placeholder="ej. Corporación ABC S.A."
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    formControlName="email"
                    placeholder="correo@empresa.com"
                    class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Teléfono</label>
                  <input
                    type="text"
                    formControlName="phone"
                    placeholder="+502 5555-0000"
                    class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Canal de Origen</label>
                  <select
                    formControlName="source"
                    class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs focus:outline-none"
                  >
                    <option value="web">Sitio Web</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="referral">Referido</option>
                    <option value="phone">Llamada Telefónica</option>
                    <option value="campaign">Campaña Digital</option>
                    <option value="event">Feria / Evento</option>
                    <option value="other">Otro</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Calificación</label>
                  <select
                    formControlName="rating"
                    class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs focus:outline-none"
                  >
                    <option value="hot">🔥 Caliente (Alta)</option>
                    <option value="warm">⚡ Tibio (Media)</option>
                    <option value="cold">❄️ Frío (Baja)</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Estado</label>
                  <select
                    formControlName="status"
                    class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs focus:outline-none"
                  >
                    <option value="new">Nuevo</option>
                    <option value="contacted">Contactado</option>
                    <option value="qualified">Calificado</option>
                    <option value="unqualified">No Calificado</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Valor Estimado (GTQ)</label>
                <input
                  type="number"
                  step="0.01"
                  formControlName="estimated_value"
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Notas y Requerimientos</label>
                <textarea
                  rows="3"
                  formControlName="notes"
                  placeholder="Detalles sobre lo que busca el cliente..."
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                ></textarea>
              </div>

              <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-800 mt-6">
                <button
                  type="button"
                  (click)="showModal.set(false)"
                  class="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-xs transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="form.invalid || saving()"
                  class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {{ saving() ? 'Guardando...' : (isEditing() ? 'Actualizar Prospecto' : 'Guardar Prospecto') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Convert to Customer Modal -->
      @if (showConvertModal()) {
        <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div class="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl">
            <div class="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <h3 class="text-base font-bold text-white">Convertir Prospecto a Cliente</h3>
              <button (click)="showConvertModal.set(false)" class="text-slate-400 hover:text-white cursor-pointer">&times;</button>
            </div>

            <p class="text-xs text-slate-400 mb-4">
              Se creará automáticamente la cuenta de cliente con los datos de 
              <strong class="text-white">{{ activeLeadForConvert()?.full_name }}</strong>.
            </p>

            <form [formGroup]="convertForm" (ngSubmit)="onConfirmConvert()" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">Código de Cliente (Opcional)</label>
                <input
                  type="text"
                  formControlName="code"
                  placeholder="Auto-generado si se deja en blanco"
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold uppercase text-slate-300 mb-1">NIT (SAT Guatemala)</label>
                <input
                  type="text"
                  formControlName="tax_id"
                  placeholder="ej. 5432167-9 o CF"
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-800 mt-6">
                <button
                  type="button"
                  (click)="showConvertModal.set(false)"
                  class="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-xs transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="converting()"
                  class="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {{ converting() ? 'Convirtiendo...' : 'Confirmar Conversión' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class LeadsComponent implements OnInit {
  private readonly leadService = inject(LeadService);
  private readonly fb = inject(FormBuilder);
  readonly tenantService = inject(TenantService);

  readonly leads = signal<Lead[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly converting = signal(false);
  readonly showModal = signal(false);
  readonly showConvertModal = signal(false);
  readonly isEditing = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly activeLeadForConvert = signal<Lead | null>(null);

  readonly searchQuery = signal('');
  readonly selectedStatus = signal('');
  readonly selectedRating = signal('');

  readonly successMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(30)]],
    title: ['', [Validators.required, Validators.maxLength(200)]],
    first_name: ['', [Validators.required, Validators.maxLength(100)]],
    last_name: [''],
    company_name: [''],
    email: ['', [Validators.email]],
    phone: [''],
    source: ['web'],
    rating: ['warm'],
    status: ['new'],
    estimated_value: [0],
    notes: [''],
  });

  readonly convertForm = this.fb.group({
    code: [''],
    tax_id: [''],
  });

  ngOnInit(): void {
    this.loadLeads();
  }

  loadLeads(): void {
    this.loading.set(true);
    this.leadService
      .getLeads({
        search: this.searchQuery(),
        status: this.selectedStatus(),
        rating: this.selectedRating(),
      })
      .subscribe({
        next: (res) => {
          this.loading.set(false);
          if (res.success && res.data) {
            this.leads.set(res.data);
          }
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(err.error?.error?.message ?? 'Error al cargar prospectos.');
        },
      });
  }

  onSearchInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchQuery.set(val);
    this.loadLeads();
  }

  onStatusChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.selectedStatus.set(val);
    this.loadLeads();
  }

  onRatingChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.selectedRating.set(val);
    this.loadLeads();
  }

  openCreateModal(): void {
    this.isEditing.set(false);
    this.editingId.set(null);
    this.form.reset({
      source: 'web',
      rating: 'warm',
      status: 'new',
      estimated_value: 0,
    });
    this.showModal.set(true);
  }

  onEditLead(item: Lead): void {
    this.isEditing.set(true);
    this.editingId.set(item.id);
    this.form.patchValue({
      code: item.code,
      title: item.title,
      first_name: item.first_name,
      last_name: item.last_name ?? '',
      company_name: item.company_name ?? '',
      email: item.email ?? '',
      phone: item.phone ?? '',
      source: item.source,
      rating: item.rating,
      status: item.status,
      estimated_value: item.estimated_value,
      notes: item.notes ?? '',
    });
    this.showModal.set(true);
  }

  onSubmitForm(): void {
    if (this.form.invalid) return;

    this.saving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const val = this.form.getRawValue();

    if (this.isEditing() && this.editingId()) {
      this.leadService
        .updateLead(this.editingId()!, {
          code: val.code!,
          title: val.title!,
          first_name: val.first_name!,
          last_name: val.last_name ?? undefined,
          company_name: val.company_name ?? undefined,
          email: val.email ?? undefined,
          phone: val.phone ?? undefined,
          source: (val.source as any) ?? 'web',
          rating: (val.rating as any) ?? 'warm',
          status: (val.status as any) ?? 'new',
          estimated_value: Number(val.estimated_value) || 0,
          notes: val.notes ?? undefined,
        })
        .subscribe({
          next: (res) => {
            this.saving.set(false);
            if (res.success) {
              this.successMessage.set('Prospecto actualizado exitosamente.');
              this.showModal.set(false);
              this.loadLeads();
            }
          },
          error: (err) => {
            this.saving.set(false);
            this.errorMessage.set(err.error?.error?.message ?? 'Error al actualizar el prospecto.');
          },
        });
    } else {
      this.leadService
        .createLead({
          code: val.code!,
          title: val.title!,
          first_name: val.first_name!,
          last_name: val.last_name ?? undefined,
          company_name: val.company_name ?? undefined,
          email: val.email ?? undefined,
          phone: val.phone ?? undefined,
          source: (val.source as any) ?? 'web',
          rating: (val.rating as any) ?? 'warm',
          status: (val.status as any) ?? 'new',
          estimated_value: Number(val.estimated_value) || 0,
          notes: val.notes ?? undefined,
        })
        .subscribe({
          next: (res) => {
            this.saving.set(false);
            if (res.success) {
              this.successMessage.set('Prospecto registrado exitosamente.');
              this.showModal.set(false);
              this.loadLeads();
            }
          },
          error: (err) => {
            this.saving.set(false);
            this.errorMessage.set(err.error?.error?.message ?? 'Error al registrar el prospecto.');
          },
        });
    }
  }

  onDeleteLead(item: Lead): void {
    if (!confirm(`¿Está seguro de eliminar el prospecto "${item.title}"?`)) return;

    this.leadService.deleteLead(item.id).subscribe({
      next: (res) => {
        if (res.success) {
          this.successMessage.set('Prospecto eliminado correctamente.');
          this.loadLeads();
        }
      },
      error: (err) => {
        this.errorMessage.set(err.error?.error?.message ?? 'No se pudo eliminar el prospecto.');
      },
    });
  }

  openConvertModal(lead: Lead): void {
    this.activeLeadForConvert.set(lead);
    this.convertForm.reset({
      code: '',
      tax_id: '',
    });
    this.showConvertModal.set(true);
  }

  onConfirmConvert(): void {
    const lead = this.activeLeadForConvert();
    if (!lead) return;

    this.converting.set(true);
    const { code, tax_id } = this.convertForm.getRawValue();

    this.leadService
      .convertLead(lead.id, {
        code: code || undefined,
        tax_id: tax_id || undefined,
      })
      .subscribe({
        next: (res) => {
          this.converting.set(false);
          if (res.success) {
            this.successMessage.set(res.message ?? 'Prospecto convertido exitosamente a cliente.');
            this.showConvertModal.set(false);
            this.loadLeads();
          }
        },
        error: (err) => {
          this.converting.set(false);
          this.errorMessage.set(err.error?.error?.message ?? 'Error al convertir el prospecto.');
        },
      });
  }
}

