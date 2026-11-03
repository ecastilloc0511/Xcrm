import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CustomerService } from '../../../core/services/customer.service';
import { TenantService } from '../../../core/services/tenant.service';
import { Customer } from '../../../core/models/customer.model';

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto">
      <!-- Top Action Bar -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-slate-900 tracking-tight">Cartera de Clientes</h2>
          <p class="text-xs text-slate-500 mt-1">
            Gestión comercial y cuentas para
            <strong class="text-slate-800">{{ tenantService.currentTenant()?.commercial_name }}</strong>
          </p>
        </div>

        <button
          (click)="openCreateModal()"
          class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-xs flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
          </svg>
          Nuevo Cliente
        </button>
      </div>

      <!-- Filters & Search Toolbar -->
      <div class="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-3 shadow-xs">
        <div class="w-full md:w-96 relative">
          <input
            type="text"
            [value]="searchQuery()"
            (input)="onSearchInput($event)"
            placeholder="Buscar por nombre, código, NIT o correo..."
            class="w-full pl-9 pr-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder-slate-400 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
          />
          <svg class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
          </svg>
        </div>

        <div class="flex items-center gap-3 w-full md:w-auto">
          <select
            [value]="selectedStatus()"
            (change)="onStatusChange($event)"
            class="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:outline-none cursor-pointer"
          >
            <option value="">Todos los Estados</option>
            <option value="active">Activos</option>
            <option value="inactive">Inactivos</option>
            <option value="blocked">Bloqueados</option>
          </select>

          <select
            [value]="selectedType()"
            (change)="onTypeChange($event)"
            class="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:outline-none cursor-pointer"
          >
            <option value="">Todos los Tipos</option>
            <option value="individual">Persona Individual</option>
            <option value="company">Empresa / Jurídico</option>
          </select>
        </div>
      </div>

      <!-- Alerts -->
      @if (successMessage()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
          <span>{{ successMessage() }}</span>
          <button (click)="successMessage.set(null)" class="text-emerald-600 hover:text-emerald-900 cursor-pointer font-bold">&times;</button>
        </div>
      }

      @if (errorMessage()) {
        <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <span>{{ errorMessage() }}</span>
          <button (click)="errorMessage.set(null)" class="text-rose-600 hover:text-rose-900 cursor-pointer font-bold">&times;</button>
        </div>
      }

      <!-- Customers Table -->
      <div class="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-slate-700">
            <thead class="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th class="px-5 py-3.5">Código / NIT</th>
                <th class="px-5 py-3.5">Nombre / Razón Social</th>
                <th class="px-5 py-3.5">Contacto Principal</th>
                <th class="px-5 py-3.5">Teléfono / Email</th>
                <th class="px-5 py-3.5 text-right">Límite Crédito</th>
                <th class="px-5 py-3.5">Estado</th>
                <th class="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @if (loading()) {
                <tr>
                  <td colspan="7" class="px-6 py-12 text-center text-slate-400">
                    <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mb-2"></div>
                    <p>Cargando cartera de clientes...</p>
                  </td>
                </tr>
              } @else if (customers().length === 0) {
                <tr>
                  <td colspan="7" class="px-6 py-12 text-center text-slate-400">
                    No se encontraron clientes registrados.
                  </td>
                </tr>
              } @else {
                @for (item of customers(); track item.id) {
                  <tr class="hover:bg-slate-50/80 transition">
                    <td class="px-5 py-3.5">
                      <span class="block font-mono text-xs font-semibold text-indigo-600">
                        {{ item.code }}
                      </span>
                      @if (item.tax_id) {
                        <span class="inline-block mt-0.5 text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-mono">
                          NIT: {{ item.tax_id }}
                        </span>
                      }
                    </td>
                    <td class="px-5 py-3.5">
                      <div class="font-semibold text-slate-900 truncate max-w-xs">{{ item.name }}</div>
                      @if (item.commercial_name) {
                        <div class="text-[11px] text-slate-500 truncate max-w-xs">{{ item.commercial_name }}</div>
                      }
                    </td>
                    <td class="px-5 py-3.5">
                      @if (item.contacts && item.contacts.length > 0) {
                        <span class="text-slate-800 font-medium block">
                          {{ item.contacts[0].first_name }} {{ item.contacts[0].last_name ?? '' }}
                        </span>
                        <span class="text-slate-400 text-[10px] block">
                          {{ item.contacts[0].position ?? 'Contacto' }}
                        </span>
                      } @else {
                        <span class="text-slate-400 italic">Sin contacto</span>
                      }
                    </td>
                    <td class="px-5 py-3.5">
                      <div class="text-slate-700 font-mono">{{ item.phone ?? '-' }}</div>
                      <div class="text-slate-400 text-[11px] truncate max-w-xs">{{ item.email ?? '-' }}</div>
                    </td>
                    <td class="px-5 py-3.5 text-right font-mono font-semibold text-slate-900">
                      Q{{ item.credit_limit | number:'1.2-2' }}
                    </td>
                    <td class="px-5 py-3.5">
                      <span
                        class="px-2 py-0.5 text-[10px] font-bold rounded-full"
                        [ngClass]="{
                          'bg-emerald-50 text-emerald-700 border border-emerald-200': item.status === 'active',
                          'bg-slate-100 text-slate-600 border border-slate-200': item.status === 'inactive',
                          'bg-rose-50 text-rose-700 border border-rose-200': item.status === 'blocked'
                        }"
                      >
                        {{ item.status === 'active' ? 'Activo' : (item.status === 'inactive' ? 'Inactivo' : 'Bloqueado') }}
                      </span>
                    </td>
                    <td class="px-5 py-3.5 text-right space-x-1">
                      <button
                        (click)="onEditCustomer(item)"
                        class="p-1 rounded hover:bg-slate-100 text-slate-500 hover:text-indigo-600 transition cursor-pointer"
                        title="Editar"
                      >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path>
                        </svg>
                      </button>
                      <button
                        (click)="onDeleteCustomer(item)"
                        class="p-1 rounded hover:bg-slate-100 text-slate-500 hover:text-rose-600 transition cursor-pointer"
                        title="Eliminar"
                      >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                      </button>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Create / Edit Customer Modal -->
      @if (showModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs">
          <div class="max-w-2xl w-full bg-white rounded-2xl shadow-xl border border-slate-200 p-6 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 class="text-base font-bold text-slate-900">
                {{ isEditing() ? 'Editar Cliente' : 'Registrar Nuevo Cliente' }}
              </h3>
              <button (click)="showModal.set(false)" class="text-slate-400 hover:text-slate-600 cursor-pointer">
                &times;
              </button>
            </div>

            <form [formGroup]="form" (ngSubmit)="onSubmitForm()" class="mt-5 space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Código del Cliente *</label>
                  <input
                    type="text"
                    formControlName="code"
                    placeholder="ej. CLI-001"
                    class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label class="block text-xs font-bold uppercase text-slate-700 mb-1">NIT (Guatemala)</label>
                  <input
                    type="text"
                    formControlName="tax_id"
                    placeholder="ej. 1234567-8 o C/F"
                    class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Nombre / Razón Social *</label>
                <input
                  type="text"
                  formControlName="name"
                  placeholder="ej. Distribuidora Los Andes, S.A."
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Nombre Comercial</label>
                <input
                  type="text"
                  formControlName="commercial_name"
                  placeholder="ej. Los Andes"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    formControlName="email"
                    placeholder="contacto@empresa.com"
                    class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Teléfono</label>
                  <input
                    type="text"
                    formControlName="phone"
                    placeholder="+502 2400-0000"
                    class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Tipo</label>
                  <select
                    formControlName="type"
                    class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs focus:outline-none"
                  >
                    <option value="individual">Individual</option>
                    <option value="company">Empresa / Jurídico</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Estado</label>
                  <select
                    formControlName="status"
                    class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs focus:outline-none"
                  >
                    <option value="active">Activo</option>
                    <option value="inactive">Inactivo</option>
                    <option value="blocked">Bloqueado</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Límite Crédito (GTQ)</label>
                  <input
                    type="number"
                    step="0.01"
                    formControlName="credit_limit"
                    class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase text-slate-700 mb-1">Dirección Fiscal / Entrega</label>
                <input
                  type="text"
                  formControlName="address"
                  placeholder="ej. 12 Calle 5-45 Zona 9, Ciudad de Guatemala"
                  class="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <!-- Primary Contact Subform (solo en creación) -->
              @if (!isEditing()) {
                <div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                    Contacto Principal Asociado (Opcional)
                  </span>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      formControlName="contact_first_name"
                      placeholder="Nombre del contacto"
                      class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs placeholder-slate-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      formControlName="contact_position"
                      placeholder="Cargo (ej. Compras / Pagos)"
                      class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs placeholder-slate-400 focus:outline-none"
                    />
                  </div>
                </div>
              }

              <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  (click)="showModal.set(false)"
                  class="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="form.invalid || saving()"
                  class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer shadow-xs"
                >
                  {{ saving() ? 'Guardando...' : (isEditing() ? 'Actualizar Cliente' : 'Guardar Cliente') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class CustomersComponent implements OnInit {
  private readonly customerService = inject(CustomerService);
  private readonly fb = inject(FormBuilder);
  readonly tenantService = inject(TenantService);

  readonly customers = signal<Customer[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly showModal = signal(false);
  readonly isEditing = signal(false);
  readonly editingId = signal<string | null>(null);

  readonly searchQuery = signal('');
  readonly selectedStatus = signal('');
  readonly selectedType = signal('');

  readonly successMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(30)]],
    name: ['', [Validators.required, Validators.maxLength(200)]],
    commercial_name: [''],
    tax_id: [''],
    email: ['', [Validators.email]],
    phone: [''],
    address: [''],
    type: ['company'],
    status: ['active'],
    credit_limit: [0],
    contact_first_name: [''],
    contact_position: [''],
  });

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.loading.set(true);
    this.customerService
      .getCustomers({
        search: this.searchQuery(),
        status: this.selectedStatus(),
        type: this.selectedType(),
      })
      .subscribe({
        next: (res) => {
          this.loading.set(false);
          if (res.success && res.data) {
            this.customers.set(res.data);
          }
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(err.error?.error?.message ?? 'Error al cargar clientes.');
        },
      });
  }

  onSearchInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchQuery.set(val);
    this.loadCustomers();
  }

  onStatusChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.selectedStatus.set(val);
    this.loadCustomers();
  }

  onTypeChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.selectedType.set(val);
    this.loadCustomers();
  }

  openCreateModal(): void {
    this.isEditing.set(false);
    this.editingId.set(null);
    this.form.reset({
      type: 'company',
      status: 'active',
      credit_limit: 0,
    });
    this.showModal.set(true);
  }

  onEditCustomer(item: Customer): void {
    this.isEditing.set(true);
    this.editingId.set(item.id);
    this.form.patchValue({
      code: item.code,
      name: item.name,
      commercial_name: item.commercial_name ?? '',
      tax_id: item.tax_id ?? '',
      email: item.email ?? '',
      phone: item.phone ?? '',
      address: item.address ?? '',
      type: item.type,
      status: item.status,
      credit_limit: item.credit_limit,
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
      this.customerService
        .updateCustomer(this.editingId()!, {
          code: val.code!,
          name: val.name!,
          commercial_name: val.commercial_name ?? undefined,
          tax_id: val.tax_id ?? undefined,
          email: val.email ?? undefined,
          phone: val.phone ?? undefined,
          address: val.address ?? undefined,
          type: (val.type as any) ?? 'individual',
          status: (val.status as any) ?? 'active',
          credit_limit: Number(val.credit_limit) || 0,
        })
        .subscribe({
          next: (res) => {
            this.saving.set(false);
            if (res.success) {
              this.successMessage.set('Cliente actualizado exitosamente.');
              this.showModal.set(false);
              this.loadCustomers();
            }
          },
          error: (err) => {
            this.saving.set(false);
            this.errorMessage.set(err.error?.error?.message ?? 'Error al actualizar el cliente.');
          },
        });
    } else {
      const payload: any = {
        code: val.code!,
        name: val.name!,
        commercial_name: val.commercial_name ?? undefined,
        tax_id: val.tax_id ?? undefined,
        email: val.email ?? undefined,
        phone: val.phone ?? undefined,
        address: val.address ?? undefined,
        type: val.type ?? 'company',
        status: val.status ?? 'active',
        credit_limit: Number(val.credit_limit) || 0,
      };

      if (val.contact_first_name) {
        payload.contacts = [
          {
            first_name: val.contact_first_name,
            position: val.contact_position ?? undefined,
            is_primary: true,
          },
        ];
      }

      this.customerService.createCustomer(payload).subscribe({
        next: (res) => {
          this.saving.set(false);
          if (res.success) {
            this.successMessage.set('Cliente registrado exitosamente.');
            this.showModal.set(false);
            this.loadCustomers();
          }
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMessage.set(err.error?.error?.message ?? 'Error al registrar el cliente.');
        },
      });
    }
  }

  onDeleteCustomer(item: Customer): void {
    if (!confirm(`¿Está seguro de eliminar al cliente "${item.name}"?`)) return;

    this.customerService.deleteCustomer(item.id).subscribe({
      next: (res) => {
        if (res.success) {
          this.successMessage.set('Cliente eliminado correctamente.');
          this.loadCustomers();
        }
      },
      error: (err) => {
        this.errorMessage.set(err.error?.error?.message ?? 'No se pudo eliminar el cliente.');
      },
    });
  }
}
