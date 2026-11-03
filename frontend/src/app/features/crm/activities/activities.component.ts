import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivityService } from '../../../core/services/activity.service';
import { CustomerService } from '../../../core/services/customer.service';
import { OpportunityService } from '../../../core/services/opportunity.service';
import { TenantService } from '../../../core/services/tenant.service';
import { Activity } from '../../../core/models/activity.model';
import { Customer } from '../../../core/models/customer.model';
import { Opportunity } from '../../../core/models/opportunity.model';

@Component({
  selector: 'app-activities',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto">
      <!-- Top Action Bar -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-white tracking-tight">Tareas y Actividades Comerciales</h2>
          <p class="text-xs text-slate-400 mt-1">
            Agenda comercial, llamadas, reuniones y control de compromisos para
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
          Nueva Actividad
        </button>
      </div>

      <!-- Metrics KPI Overview -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <div class="text-xs text-slate-400 font-medium">Tareas Pendientes</div>
            <div class="text-xl font-bold text-amber-400 mt-1">
              {{ pendingCount() }}
            </div>
          </div>
          <div class="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
          </div>
        </div>

        <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <div class="text-xs text-slate-400 font-medium">Llamadas y Reuniones</div>
            <div class="text-xl font-bold text-blue-400 mt-1">
              {{ callsAndMeetingsCount() }}
            </div>
          </div>
          <div class="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path>
            </svg>
          </div>
        </div>

        <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <div class="text-xs text-slate-400 font-medium">Actividades Completadas</div>
            <div class="text-xl font-bold text-emerald-400 mt-1">
              {{ completedCount() }}
            </div>
          </div>
          <div class="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
          </div>
        </div>

        <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <div class="text-xs text-slate-400 font-medium">Total de Registros</div>
            <div class="text-xl font-bold text-white mt-1">
              {{ activities().length }}
            </div>
          </div>
          <div class="w-10 h-10 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
            </svg>
          </div>
        </div>
      </div>

      <!-- Filters & Search Toolbar -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-3 shadow-sm">
        <div class="w-full md:w-96 relative">
          <input
            type="text"
            [value]="searchQuery()"
            (input)="onSearchInput($event)"
            placeholder="Buscar por asunto de actividad..."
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
            <option value="pending">Pendiente</option>
            <option value="completed">Completada</option>
            <option value="cancelled">Cancelada</option>
          </select>

          <select
            [value]="selectedType()"
            (change)="onTypeChange($event)"
            class="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs focus:outline-none cursor-pointer"
          >
            <option value="">Todos los Tipos</option>
            <option value="task">📋 Tarea</option>
            <option value="call">📞 Llamada</option>
            <option value="meeting">🤝 Reunión</option>
            <option value="note">📝 Nota</option>
            <option value="reminder">⏰ Recordatorio</option>
          </select>
        </div>
      </div>

      <!-- Activities Feed / List -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl shadow-sm overflow-hidden">
        <div *ngIf="isLoading()" class="py-16 text-center text-slate-500 text-sm">
          <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500 mb-3"></div>
          <p>Cargando actividades...</p>
        </div>

        <div *ngIf="!isLoading() && activities().length === 0" class="py-16 text-center text-slate-500">
          <svg class="w-12 h-12 mx-auto text-slate-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
          </svg>
          <p class="text-sm font-medium text-slate-300">No hay actividades registradas</p>
          <p class="text-xs text-slate-500 mt-1">Programa una nueva llamada, reunión o tarea comercial.</p>
        </div>

        <div *ngIf="!isLoading() && activities().length > 0" class="divide-y divide-slate-800">
          <div
            *ngFor="let act of activities()"
            class="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-800/40 transition"
          >
            <div class="flex items-start gap-3.5">
              <!-- Type Icon -->
              <div
                class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-base"
                [ngClass]="{
                  'bg-blue-500/10 text-blue-400 border border-blue-500/20': act.type === 'call',
                  'bg-purple-500/10 text-purple-400 border border-purple-500/20': act.type === 'meeting',
                  'bg-amber-500/10 text-amber-400 border border-amber-500/20': act.type === 'task',
                  'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20': act.type === 'note',
                  'bg-rose-500/10 text-rose-400 border border-rose-500/20': act.type === 'reminder'
                }"
              >
                <span *ngIf="act.type === 'call'">📞</span>
                <span *ngIf="act.type === 'meeting'">🤝</span>
                <span *ngIf="act.type === 'task'">📋</span>
                <span *ngIf="act.type === 'note'">📝</span>
                <span *ngIf="act.type === 'reminder'">⏰</span>
              </div>

              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <h4 class="text-sm font-semibold text-white">{{ act.subject }}</h4>
                  <span
                    class="px-2 py-0.5 text-[10px] font-medium rounded-full"
                    [ngClass]="{
                      'bg-rose-500/10 text-rose-400 border border-rose-500/20': act.priority === 'urgent',
                      'bg-amber-500/10 text-amber-400 border border-amber-500/20': act.priority === 'high',
                      'bg-blue-500/10 text-blue-400 border border-blue-500/20': act.priority === 'medium',
                      'bg-slate-700 text-slate-300': act.priority === 'low'
                    }"
                  >
                    {{ act.priority | uppercase }}
                  </span>
                  <span
                    class="px-2 py-0.5 text-[10px] font-medium rounded-full"
                    [ngClass]="{
                      'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20': act.status === 'completed',
                      'bg-amber-500/10 text-amber-400 border border-amber-500/20': act.status === 'pending',
                      'bg-slate-700 text-slate-400': act.status === 'cancelled'
                    }"
                  >
                    {{ act.status === 'completed' ? 'Completada' : act.status === 'pending' ? 'Pendiente' : 'Cancelada' }}
                  </span>
                </div>

                <p *ngIf="act.description" class="text-xs text-slate-400 mt-1 line-clamp-2">
                  {{ act.description }}
                </p>

                <div class="flex items-center gap-4 text-[11px] text-slate-500 mt-2 flex-wrap">
                  <span *ngIf="act.due_date" class="flex items-center gap-1">
                    <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                    </svg>
                    Vence: {{ act.due_date | date:'medium' }}
                  </span>
                  <span *ngIf="act.customer" class="text-slate-400">
                    🏢 Cliente: <strong class="text-slate-300">{{ act.customer.name }}</strong>
                  </span>
                  <span *ngIf="act.opportunity" class="text-indigo-400">
                    💼 Trato: {{ act.opportunity.name }}
                  </span>
                  <span *ngIf="act.assigned_user" class="text-slate-400">
                    👤 Asignado: {{ act.assigned_user.name }}
                  </span>
                </div>

                <div *ngIf="act.result" class="mt-2 text-xs text-emerald-400 bg-emerald-500/5 border border-emerald-500/15 rounded-lg p-2">
                  <strong>Resultado:</strong> {{ act.result }}
                </div>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="flex items-center gap-2 self-end md:self-center shrink-0">
              <button
                *ngIf="act.status === 'pending'"
                (click)="openCompleteModal(act)"
                class="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
              >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                </svg>
                Completar
              </button>
              <button
                (click)="deleteActivity(act)"
                class="p-1.5 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-rose-400 transition cursor-pointer"
                title="Eliminar"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Create Activity Modal -->
      <div *ngIf="showCreateModal()" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
        <div class="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl animate-fade-in">
          <div class="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
            <h3 class="text-base font-bold text-white">Programar Actividad Comercial</h3>
            <button (click)="closeCreateModal()" class="text-slate-400 hover:text-white transition">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>

          <form [formGroup]="actForm" (ngSubmit)="submitCreateActivity()" class="p-6 space-y-4">
            <div *ngIf="modalError()" class="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {{ modalError() }}
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Tipo de Actividad *</label>
                <select
                  formControlName="type"
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="task">📋 Tarea</option>
                  <option value="call">📞 Llamada</option>
                  <option value="meeting">🤝 Reunión</option>
                  <option value="note">📝 Nota</option>
                  <option value="reminder">⏰ Recordatorio</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Prioridad *</label>
                <select
                  formControlName="priority"
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="low">Baja</option>
                  <option value="medium">Media</option>
                  <option value="high">Alta</option>
                  <option value="urgent">Urgente</option>
                </select>
              </div>

              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-slate-300 mb-1">Asunto *</label>
                <input
                  type="text"
                  formControlName="subject"
                  placeholder="Ej: Llamada de seguimiento de propuesta comercial"
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-slate-300 mb-1">Cliente Vinculado</label>
                <select
                  formControlName="customer_id"
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="">Ninguno (Opcional)</option>
                  <option *ngFor="let c of customers()" [value]="c.id">
                    {{ c.name }} {{ c.tax_id ? '(NIT: ' + c.tax_id + ')' : '' }}
                  </option>
                </select>
              </div>

              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-slate-300 mb-1">Fecha y Hora Límite</label>
                <input
                  type="datetime-local"
                  formControlName="due_date"
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-slate-300 mb-1">Detalles / Descripción</label>
                <textarea
                  rows="3"
                  formControlName="description"
                  placeholder="Puntos a tratar o notas de la actividad..."
                  class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                ></textarea>
              </div>
            </div>

            <div class="flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                (click)="closeCreateModal()"
                class="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 text-xs hover:bg-slate-800 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                [disabled]="actForm.invalid || isSaving()"
                class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium transition shadow-sm cursor-pointer"
              >
                {{ isSaving() ? 'Guardando...' : 'Crear Actividad' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Complete Activity Modal -->
      <div *ngIf="showCompleteModal()" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
        <div class="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
          <div class="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
            <h3 class="text-base font-bold text-emerald-400">Marcar Actividad como Completada</h3>
            <button (click)="closeCompleteModal()" class="text-slate-400 hover:text-white transition">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>

          <div class="p-6 space-y-4">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Notas de Resolución / Resultado</label>
              <textarea
                rows="4"
                [(ngModel)]="completeResult"
                placeholder="Indica las conclusiones o acuerdos alcanzados..."
                class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              ></textarea>
            </div>

            <div class="flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                (click)="closeCompleteModal()"
                class="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 text-xs hover:bg-slate-800 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="confirmComplete()"
                class="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition shadow-sm cursor-pointer"
              >
                Completar Actividad
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ActivitiesComponent implements OnInit {
  private actService = inject(ActivityService);
  private customerService = inject(CustomerService);
  public tenantService = inject(TenantService);
  private fb = inject(FormBuilder);

  activities = signal<Activity[]>([]);
  customers = signal<Customer[]>([]);

  isLoading = signal(true);
  isSaving = signal(false);
  searchQuery = signal('');
  selectedStatus = signal('');
  selectedType = signal('');

  showCreateModal = signal(false);
  modalError = signal('');

  showCompleteModal = signal(false);
  selectedActivityForComplete = signal<Activity | null>(null);
  completeResult = '';

  pendingCount = computed(() => {
    return this.activities().filter(a => a.status === 'pending').length;
  });

  callsAndMeetingsCount = computed(() => {
    return this.activities().filter(a => a.type === 'call' || a.type === 'meeting').length;
  });

  completedCount = computed(() => {
    return this.activities().filter(a => a.status === 'completed').length;
  });

  actForm = this.fb.group({
    type: ['task', [Validators.required]],
    priority: ['medium', [Validators.required]],
    subject: ['', [Validators.required, Validators.maxLength(255)]],
    customer_id: [''],
    due_date: [''],
    description: [''],
  });

  ngOnInit(): void {
    this.loadActivities();
    this.loadCustomers();
  }

  loadActivities(): void {
    this.isLoading.set(true);
    this.actService.getActivities({
      search: this.searchQuery(),
      status: this.selectedStatus(),
      type: this.selectedType(),
      per_page: 50,
    }).subscribe({
      next: (res) => {
        this.activities.set(res.data || []);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  loadCustomers(): void {
    this.customerService.getCustomers({ per_page: 100 }).subscribe({
      next: (res) => this.customers.set(res.data || [])
    });
  }

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
    this.loadActivities();
  }

  onStatusChange(event: Event): void {
    this.selectedStatus.set((event.target as HTMLSelectElement).value);
    this.loadActivities();
  }

  onTypeChange(event: Event): void {
    this.selectedType.set((event.target as HTMLSelectElement).value);
    this.loadActivities();
  }

  openCreateModal(): void {
    this.actForm.patchValue({
      type: 'task',
      priority: 'medium',
      subject: '',
      customer_id: '',
      due_date: '',
      description: '',
    });
    this.modalError.set('');
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  submitCreateActivity(): void {
    if (this.actForm.invalid) return;

    this.isSaving.set(true);
    this.modalError.set('');
    const fv = this.actForm.value;

    this.actService.createActivity({
      type: fv.type as any,
      priority: fv.priority as any,
      subject: fv.subject!,
      customer_id: fv.customer_id || undefined,
      due_date: fv.due_date || undefined,
      description: fv.description || undefined,
    }).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.closeCreateModal();
        this.loadActivities();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.modalError.set(err.error?.message || 'Error al registrar la actividad comercial.');
      }
    });
  }

  openCompleteModal(act: Activity): void {
    this.selectedActivityForComplete.set(act);
    this.completeResult = '';
    this.showCompleteModal.set(true);
  }

  closeCompleteModal(): void {
    this.showCompleteModal.set(false);
    this.selectedActivityForComplete.set(null);
  }

  confirmComplete(): void {
    const act = this.selectedActivityForComplete();
    if (!act) return;

    this.actService.completeActivity(act.id, this.completeResult).subscribe({
      next: () => {
        this.closeCompleteModal();
        this.loadActivities();
      }
    });
  }

  deleteActivity(act: Activity): void {
    if (confirm(`¿Eliminar la actividad "${act.subject}"?`)) {
      this.actService.deleteActivity(act.id).subscribe({
        next: () => this.loadActivities()
      });
    }
  }
}

