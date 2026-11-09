import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AppointmentService } from '../../core/services/appointment.service';
import { CustomerService } from '../../core/services/customer.service';
import { InventoryService } from '../../core/services/inventory.service';
import { Appointment, AppointmentStatus } from '../../core/models/appointment.model';
import { Customer } from '../../core/models/customer.model';
import { Product } from '../../core/models/inventory.model';
import { Branch } from '../../core/models/tenant.model';
import { ApiResponse } from '../../core/models/api-response.model';

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto pb-12">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-xl font-bold text-slate-100 tracking-tight">Agenda de Citas & Turnos Especializados</h1>
            <span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#2A1838] text-[#D8B4FE] border border-[#482068]">
              Servicios & Citas
            </span>
          </div>
          <p class="text-xs text-[#8C9BBF] mt-1">
            Programación de citas para clínicas, barberías, salones y talleres con recordatorios automatizados por WhatsApp.
          </p>
        </div>

        <button
          (click)="openCreateModal()"
          class="px-4 py-2 rounded-lg bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-semibold transition shadow-sm flex items-center gap-2 cursor-pointer self-start md:self-auto"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
          </svg>
          Nueva Cita
        </button>
      </div>

      <!-- KPI Summary Cards -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div class="bg-[#0B1021] border border-[#172347] rounded-xl p-4 shadow-xs">
          <div class="text-[11px] font-semibold text-[#8C9BBF] uppercase tracking-wider">Citas Totales</div>
          <div class="text-2xl font-bold text-white mt-1">{{ totalCount() }}</div>
          <div class="text-[11px] text-[#38BDF8] mt-1">Registradas en agenda</div>
        </div>

        <div class="bg-[#0B1021] border border-[#172347] rounded-xl p-4 shadow-xs">
          <div class="text-[11px] font-semibold text-[#8C9BBF] uppercase tracking-wider">Confirmadas</div>
          <div class="text-2xl font-bold text-emerald-400 mt-1">{{ confirmedCount() }}</div>
          <div class="text-[11px] text-[#8C9BBF] mt-1">Listas para atención</div>
        </div>

        <div class="bg-[#0B1021] border border-[#172347] rounded-xl p-4 shadow-xs">
          <div class="text-[11px] font-semibold text-[#8C9BBF] uppercase tracking-wider">Completadas / Atendidas</div>
          <div class="text-2xl font-bold text-[#38BDF8] mt-1">{{ completedCount() }}</div>
          <div class="text-[11px] text-[#8C9BBF] mt-1">Servicios finalizados</div>
        </div>

        <div class="bg-[#0B1021] border border-[#172347] rounded-xl p-4 shadow-xs">
          <div class="text-[11px] font-semibold text-[#8C9BBF] uppercase tracking-wider">Ingresos Proyectados</div>
          <div class="text-2xl font-bold text-[#2B7BFF] mt-1">Q{{ projectedRevenue() | number:'1.2-2' }}</div>
          <div class="text-[11px] text-[#8C9BBF] mt-1">Valor total de agenda</div>
        </div>
      </div>

      <!-- Alert Banners -->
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

      <!-- Filter Bar -->
      <div class="bg-[#0B1021] border border-[#172347] rounded-xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
        <div class="flex items-center gap-2 w-full sm:w-auto">
          <!-- Branch filter -->
          <select
            [(ngModel)]="filterBranchId"
            (ngModelChange)="loadAppointments()"
            class="px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
          >
            <option value="">Todas las sucursales</option>
            @for (br of branches(); track br.id) {
              <option [value]="br.id">{{ br.name }}</option>
            }
          </select>

          <!-- Status filter -->
          <select
            [(ngModel)]="filterStatus"
            (ngModelChange)="loadAppointments()"
            class="px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
          >
            <option value="">Todos los estados</option>
            <option value="scheduled">Programada</option>
            <option value="confirmed">Confirmada</option>
            <option value="in_progress">En Atención</option>
            <option value="completed">Completada</option>
            <option value="cancelled">Cancelada</option>
          </select>
        </div>
      </div>

      <!-- Main Appointments Table -->
      <div class="bg-[#0B1021] border border-[#172347] rounded-xl overflow-hidden shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-[#B8C2DA]">
            <thead class="bg-[#070B1A] text-[11px] font-semibold uppercase tracking-wider text-[#627096] border-b border-[#172347]">
              <tr>
                <th class="py-3 px-4">Fecha & Horario</th>
                <th class="py-3 px-4">Servicio / Cita</th>
                <th class="py-3 px-4">Cliente / Paciente</th>
                <th class="py-3 px-4">Sucursal / Sede</th>
                <th class="py-3 px-4 text-right">Precio</th>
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
                      <span>Cargando agenda de citas...</span>
                    </div>
                  </td>
                </tr>
              } @else if (appointments().length === 0) {
                <tr>
                  <td colspan="7" class="py-12 text-center text-[#8C9BBF]">
                    No hay citas agendadas con los filtros seleccionados.
                  </td>
                </tr>
              } @else {
                @for (appt of appointments(); track appt.id) {
                  <tr class="hover:bg-[#0F172A] transition">
                    <td class="py-3.5 px-4 font-mono font-medium text-white">
                      {{ appt.start_time | date:'dd/MM/yyyy' }}
                      <div class="text-[11px] text-[#38BDF8]">
                        {{ appt.start_time | date:'HH:mm' }} - {{ appt.end_time | date:'HH:mm' }}
                      </div>
                    </td>

                    <td class="py-3.5 px-4">
                      <div class="font-semibold text-white">{{ appt.title }}</div>
                      @if (appt.service_name) {
                        <div class="text-[11px] text-[#D8B4FE]">Servicio: {{ appt.service_name }}</div>
                      }
                      @if (appt.specialist_name) {
                        <div class="text-[10px] text-[#8C9BBF]">Especialista: {{ appt.specialist_name }}</div>
                      }
                    </td>

                    <td class="py-3.5 px-4">
                      <div class="font-medium text-white">{{ appt.customer_name }}</div>
                      @if (appt.customer_phone) {
                        <div class="text-[10px] text-[#627096] font-mono">{{ appt.customer_phone }}</div>
                      }
                    </td>

                    <td class="py-3.5 px-4 text-[#8C9BBF]">
                      {{ appt.branch_name }}
                    </td>

                    <td class="py-3.5 px-4 text-right font-mono font-bold text-white">
                      Q{{ appt.price | number:'1.2-2' }}
                    </td>

                    <td class="py-3.5 px-4 text-center">
                      @if (appt.status === 'confirmed') {
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#0A2E1D] text-[#34D399] border border-[#14532D]">
                          Confirmada
                        </span>
                      } @else if (appt.status === 'completed') {
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#102A43] text-[#38BDF8] border border-[#1E3A5F]">
                          Completada
                        </span>
                      } @else if (appt.status === 'cancelled') {
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#381014] text-[#FF5A69] border border-[#5C161D]">
                          Cancelada
                        </span>
                      } @else {
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#38260F] text-[#FBBF24] border border-[#5C3F16]">
                          Programada
                        </span>
                      }
                    </td>

                    <td class="py-3.5 px-4 text-right space-x-1">
                      @if (appt.status === 'scheduled') {
                        <button
                          (click)="changeStatus(appt, 'confirmed')"
                          title="Confirmar cita"
                          class="px-2.5 py-1 rounded bg-[#0A2E1D] hover:bg-[#14532D] text-[#34D399] border border-[#14532D] text-[11px] font-medium transition cursor-pointer"
                        >
                          Confirmar
                        </button>
                      }

                      @if (appt.status === 'confirmed') {
                        <button
                          (click)="changeStatus(appt, 'completed')"
                          title="Marcar como atendida / completada"
                          class="px-2.5 py-1 rounded bg-[#102A43] hover:bg-[#1E3A5F] text-[#38BDF8] border border-[#1E3A5F] text-[11px] font-medium transition cursor-pointer"
                        >
                          Atendida
                        </button>
                      }

                      @if (appt.customer_phone) {
                        <button
                          (click)="sendWhatsAppReminder(appt)"
                          title="Enviar recordatorio automático por WhatsApp"
                          class="px-2.5 py-1 rounded bg-[#131B36] hover:bg-[#1C284C] text-[#25D366] border border-[#1E293B] text-[11px] font-medium transition cursor-pointer"
                        >
                          WhatsApp
                        </button>
                      }

                      @if (appt.status !== 'cancelled' && appt.status !== 'completed') {
                        <button
                          (click)="changeStatus(appt, 'cancelled')"
                          title="Cancelar cita"
                          class="px-2 py-1 rounded bg-[#381014] hover:bg-[#5C161D] text-[#FF5A69] border border-[#5C161D] text-[11px] font-medium transition cursor-pointer"
                        >
                          &times;
                        </button>
                      }
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- MODAL: AGENDAR NUEVA CITA -->
      @if (showCreateModal()) {
        <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="bg-[#0B1021] border border-[#172347] rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[#172347] pb-3">
              <h2 class="text-sm font-bold text-white uppercase tracking-wider">Agendar Cita / Servicio</h2>
              <button (click)="showCreateModal.set(false)" class="text-[#8C9BBF] hover:text-white cursor-pointer font-bold text-lg">&times;</button>
            </div>

            <form [formGroup]="form" (ngSubmit)="onCreateAppointment()" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <!-- Cliente -->
                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Cliente / Paciente *</label>
                  <select
                    formControlName="customer_id"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  >
                    @for (c of customers(); track c.id) {
                      <option [value]="c.id">{{ c.name }} ({{ c.phone || 'Sin tel' }})</option>
                    }
                  </select>
                </div>

                <!-- Título -->
                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Título de la Cita / Motivo *</label>
                  <input
                    type="text"
                    formControlName="title"
                    placeholder="ej. Sesión de Barbería Premium / Consulta General"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>

                <!-- Sucursal -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Sucursal / Sede *</label>
                  <select
                    formControlName="branch_id"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  >
                    @for (br of branches(); track br.id) {
                      <option [value]="br.id">{{ br.name }} ({{ br.code }})</option>
                    }
                  </select>
                </div>

                <!-- Servicio / Producto -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Servicio del Catálogo</label>
                  <select
                    formControlName="product_id"
                    (change)="onServiceSelected($event)"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  >
                    <option [value]="null">Servicio personalizado...</option>
                    @for (p of services(); track p.id) {
                      <option [value]="p.id">{{ p.name }} (Q{{ p.sale_price | number:'1.2-2' }})</option>
                    }
                  </select>
                </div>

                <!-- Fecha y Hora Inicio -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Fecha y Hora de Inicio *</label>
                  <input
                    type="datetime-local"
                    formControlName="start_time"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>

                <!-- Fecha y Hora Fin -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Hora Estimada de Fin</label>
                  <input
                    type="datetime-local"
                    formControlName="end_time"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>

                <!-- Precio -->
                <div>
                  <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Precio Acordado (Q)</label>
                  <input
                    type="number"
                    step="0.01"
                    formControlName="price"
                    class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white font-mono focus:outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>
              </div>

              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Notas Clínicas / Técnicas</label>
                <textarea
                  formControlName="notes"
                  rows="2"
                  placeholder="Detalles adicionales sobre la atención..."
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                ></textarea>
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
                  [disabled]="form.invalid || submitting()"
                  class="px-4 py-2 rounded-lg bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  {{ submitting() ? 'Agendando...' : 'Guardar Cita' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class AppointmentsComponent implements OnInit {
  private readonly appointmentService = inject(AppointmentService);
  private readonly customerService = inject(CustomerService);
  private readonly inventoryService = inject(InventoryService);
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);

  readonly appointments = signal<Appointment[]>([]);
  readonly customers = signal<Customer[]>([]);
  readonly branches = signal<Branch[]>([]);
  readonly services = signal<Product[]>([]);

  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly showCreateModal = signal(false);

  readonly successMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  filterBranchId = '';
  filterStatus = '';

  // Computed metrics
  readonly totalCount = computed(() => this.appointments().length);
  readonly confirmedCount = computed(() => this.appointments().filter((a) => a.status === 'confirmed').length);
  readonly completedCount = computed(() => this.appointments().filter((a) => a.status === 'completed').length);
  readonly projectedRevenue = computed(() =>
    this.appointments()
      .filter((a) => a.status !== 'cancelled')
      .reduce((sum, a) => sum + (Number(a.price) || 0), 0)
  );

  readonly form = this.fb.group({
    customer_id: ['', [Validators.required]],
    branch_id: ['', [Validators.required]],
    product_id: [null as number | null],
    title: ['', [Validators.required, Validators.maxLength(255)]],
    start_time: ['', [Validators.required]],
    end_time: [''],
    price: [0, [Validators.min(0)]],
    notes: [''],
  });

  ngOnInit(): void {
    this.loadBranches();
    this.loadCustomers();
    this.loadServices();
    this.loadAppointments();
  }

  loadBranches(): void {
    this.http.get<ApiResponse<Branch[]>>('/api/v1/branches').subscribe({
      next: (res) => {
        if (res.success && res.data && res.data.length > 0) {
          this.branches.set(res.data);
          this.form.patchValue({ branch_id: res.data[0].id });
        }
      },
      error: () => {},
    });
  }

  loadCustomers(): void {
    this.customerService.getCustomers({ per_page: 100 }).subscribe({
      next: (res) => {
        if (res.data && res.data.length > 0) {
          this.customers.set(res.data);
          this.form.patchValue({ customer_id: res.data[0].id });
        }
      },
      error: () => {},
    });
  }

  loadServices(): void {
    this.inventoryService.getProducts({ type: 'service' }).subscribe({
      next: (res) => this.services.set(res.data || []),
      error: () => {},
    });
  }

  loadAppointments(): void {
    this.loading.set(true);
    const params: any = {};
    if (this.filterBranchId) params.branch_id = this.filterBranchId;
    if (this.filterStatus) params.status = this.filterStatus;

    this.appointmentService.getAppointments(params).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.appointments.set(res.data || []);
      },
      error: () => this.loading.set(false),
    });
  }

  openCreateModal(): void {
    const now = new Date();
    now.setMinutes(0, 0, 0);
    now.setHours(now.getHours() + 1);
    const startStr = now.toISOString().slice(0, 16);

    const end = new Date(now.getTime() + 45 * 60000);
    const endStr = end.toISOString().slice(0, 16);

    this.form.reset({
      branch_id: this.branches()[0]?.id || '',
      customer_id: this.customers()[0]?.id || '',
      title: 'Consulta / Servicio',
      start_time: startStr,
      end_time: endStr,
      price: 0,
      notes: '',
    });
    this.showCreateModal.set(true);
  }

  onServiceSelected(event: any): void {
    const prodId = Number(event.target.value);
    const service = this.services().find((s) => s.id === prodId);
    if (service) {
      this.form.patchValue({
        title: service.name,
        price: service.sale_price,
      });
    }
  }

  onCreateAppointment(): void {
    if (this.form.invalid) return;

    this.submitting.set(true);
    this.errorMessage.set(null);

    const val = this.form.value as any;

    this.appointmentService.createAppointment(val).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.showCreateModal.set(false);
        this.successMessage.set(`Cita "${res.data.title}" agendada exitosamente.`);
        this.loadAppointments();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err.error?.message || 'Error al agendar la cita. Verifique disponibilidad de horario.');
      },
    });
  }

  changeStatus(appt: Appointment, status: AppointmentStatus): void {
    this.appointmentService.updateStatus(appt.id, status).subscribe({
      next: () => {
        this.successMessage.set(`Cita actualizada a estado "${status}".`);
        this.loadAppointments();
      },
      error: () => this.errorMessage.set('Error al actualizar estado de la cita.'),
    });
  }

  sendWhatsAppReminder(appt: Appointment): void {
    this.appointmentService.sendReminder(appt.id).subscribe({
      next: (res) => {
        if (res.success) {
          this.successMessage.set(res.message);
          this.loadAppointments();
        } else {
          this.errorMessage.set(res.message);
        }
      },
      error: () => this.errorMessage.set('Error al despachar recordatorio por WhatsApp.'),
    });
  }
}

