import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModuleService } from '../../core/services/module.service';
import { TenantService } from '../../core/services/tenant.service';
import { SubscriptionService } from '../../core/services/subscription.service';
import { ModuleItem } from '../../core/models/module.model';
import { Plan, SubscriptionUsage } from '../../core/models/subscription.model';

@Component({
  selector: 'app-modules',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6 max-w-7xl mx-auto">
      <!-- Header & Tab Navigation -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2.5">
            <h2 class="text-xl font-bold text-slate-900 tracking-tight">Suscripción SaaS & Catálogo Modular</h2>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#2B7BFF]/10 text-[#2B7BFF] border border-[#2B7BFF]/20 uppercase">
              {{ currentUsage()?.plan?.id ?? 'Plan Pro' }}
            </span>
          </div>
          <p class="text-xs text-slate-500 mt-1">
            Control de licenciamiento, planes comerciales y cuotas para
            <strong class="text-slate-800">{{ tenantService.currentTenant()?.commercial_name }}</strong>.
          </p>
        </div>

        <!-- Navigation Tabs -->
        <div class="inline-flex p-1 rounded-xl bg-slate-200/70 border border-slate-300/60 self-start sm:self-auto text-xs font-semibold">
          <button
            (click)="activeTab.set('subscription')"
            [class.bg-white]="activeTab() === 'subscription'"
            [class.text-slate-900]="activeTab() === 'subscription'"
            [class.shadow-xs]="activeTab() === 'subscription'"
            [class.text-slate-600]="activeTab() !== 'subscription'"
            class="px-3.5 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5"
          >
            <svg class="w-3.5 h-3.5 text-[#2B7BFF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path>
            </svg>
            Planes & Cuotas
          </button>
          <button
            (click)="activeTab.set('modules')"
            [class.bg-white]="activeTab() === 'modules'"
            [class.text-slate-900]="activeTab() === 'modules'"
            [class.shadow-xs]="activeTab() === 'modules'"
            [class.text-slate-600]="activeTab() !== 'modules'"
            class="px-3.5 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5"
          >
            <svg class="w-3.5 h-3.5 text-[#2B7BFF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path>
            </svg>
            Módulos de Negocio
          </button>
        </div>
      </div>

      <!-- Action & Error Alerts -->
      @if (actionMessage()) {
        <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
          <div class="flex items-center gap-2">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>{{ actionMessage() }}</span>
          </div>
          <button (click)="actionMessage.set(null)" class="text-emerald-600 hover:text-emerald-900 cursor-pointer font-bold">&times;</button>
        </div>
      }

      @if (errorMessage()) {
        <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <div class="flex items-center gap-2">
            <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
            <span>{{ errorMessage() }}</span>
          </div>
          <button (click)="errorMessage.set(null)" class="text-rose-600 hover:text-rose-900 cursor-pointer font-bold">&times;</button>
        </div>
      }

      <!-- TAB 1: Suscripciones & Cuotas de Uso -->
      @if (activeTab() === 'subscription') {
        <div class="space-y-6">
          <!-- Active Subscription Banner -->
          <div class="bg-gradient-to-r from-[#0A1024] to-[#131B36] rounded-2xl p-6 text-white border border-[#172347] shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div class="space-y-2">
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase bg-[#2B7BFF] text-white">
                  {{ currentUsage()?.plan?.status === 'trialing' ? 'Período de Prueba' : 'Suscripción Activa' }}
                </span>
                <span class="text-xs text-[#8C9BBF] font-mono">
                  Facturación: {{ currentUsage()?.plan?.billing_cycle === 'annual' ? 'Anual' : 'Mensual' }}
                </span>
              </div>
              <h3 class="text-2xl font-black tracking-tight text-white">
                Plan {{ currentUsage()?.plan?.name ?? 'Profesional Pyme' }}
              </h3>
              <p class="text-xs text-[#9AA8CC] max-w-xl">
                Tu plan incluye control de cuotas para usuarios, sucursales y clientes, además de módulos avanzados de CRM y cotizaciones con cálculo de IVA.
              </p>
            </div>

            <div class="flex flex-col items-start md:items-end gap-1.5 shrink-0 bg-[#070B1A]/60 px-5 py-4 rounded-xl border border-[#1E2B52]">
              <div class="text-[11px] uppercase tracking-wider text-[#8C9BBF] font-semibold">Inversión Actual</div>
              <div class="text-2xl font-black text-white font-mono">
                Q{{ currentUsage()?.plan?.amount | number:'1.2-2' }}
                <span class="text-xs font-normal text-[#8C9BBF]">/ {{ currentUsage()?.plan?.billing_cycle === 'annual' ? 'año' : 'mes' }}</span>
              </div>
              <div class="text-[10px] text-[#8C9BBF] font-mono mt-0.5">
                Próxima renovación: {{ currentUsage()?.plan?.renews_at ? (currentUsage()?.plan?.renews_at | date:'dd/MM/yyyy') : 'Al finalizar el período' }}
              </div>
            </div>
          </div>

          <!-- Quota Meters (Resource Consumption) -->
          <div>
            <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Consumo de Cuotas del Plan
            </h4>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <!-- Users Quota -->
              <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-xs space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-slate-700">Usuarios del Equipo</span>
                  <span class="font-mono text-slate-900 font-bold">
                    {{ currentUsage()?.quotas?.users?.current }} / {{ currentUsage()?.quotas?.users?.unlimited ? '∞' : currentUsage()?.quotas?.users?.max }}
                  </span>
                </div>
                <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    class="bg-[#2B7BFF] h-2 rounded-full transition-all duration-500"
                    [style.width.%]="currentUsage()?.quotas?.users?.unlimited ? 10 : currentUsage()?.quotas?.users?.percentage"
                  ></div>
                </div>
                <div class="text-[10px] text-slate-400">
                  {{ currentUsage()?.quotas?.users?.unlimited ? 'Usuarios ilimitados incluidos' : (currentUsage()?.quotas?.users?.percentage + '% utilizado') }}
                </div>
              </div>

              <!-- Branches Quota -->
              <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-xs space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-slate-700">Sucursales Físicas</span>
                  <span class="font-mono text-slate-900 font-bold">
                    {{ currentUsage()?.quotas?.branches?.current }} / {{ currentUsage()?.quotas?.branches?.unlimited ? '∞' : currentUsage()?.quotas?.branches?.max }}
                  </span>
                </div>
                <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    class="bg-[#2B7BFF] h-2 rounded-full transition-all duration-500"
                    [style.width.%]="currentUsage()?.quotas?.branches?.unlimited ? 10 : currentUsage()?.quotas?.branches?.percentage"
                  ></div>
                </div>
                <div class="text-[10px] text-slate-400">
                  {{ currentUsage()?.quotas?.branches?.unlimited ? 'Sucursales ilimitadas' : (currentUsage()?.quotas?.branches?.percentage + '% utilizado') }}
                </div>
              </div>

              <!-- Customers Quota -->
              <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-xs space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-slate-700">Cartera de Clientes</span>
                  <span class="font-mono text-slate-900 font-bold">
                    {{ currentUsage()?.quotas?.customers?.current }} / {{ currentUsage()?.quotas?.customers?.unlimited ? '∞' : currentUsage()?.quotas?.customers?.max }}
                  </span>
                </div>
                <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    class="bg-[#2B7BFF] h-2 rounded-full transition-all duration-500"
                    [style.width.%]="currentUsage()?.quotas?.customers?.unlimited ? 10 : currentUsage()?.quotas?.customers?.percentage"
                  ></div>
                </div>
                <div class="text-[10px] text-slate-400">
                  {{ currentUsage()?.quotas?.customers?.unlimited ? 'Clientes ilimitados' : (currentUsage()?.quotas?.customers?.percentage + '% utilizado') }}
                </div>
              </div>
            </div>
          </div>

          <!-- Plans Comparison Cards -->
          <div>
            <div class="flex items-center justify-between mb-3">
              <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">
                Cambio de Plan o Upgrade
              </h4>
              <div class="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <span>Ciclo:</span>
                <button
                  (click)="selectedBillingCycle.set('monthly')"
                  [class.text-[#2B7BFF]]="selectedBillingCycle() === 'monthly'"
                  [class.font-bold]="selectedBillingCycle() === 'monthly'"
                  class="cursor-pointer"
                >
                  Mensual
                </button>
                <span class="text-slate-300">|</span>
                <button
                  (click)="selectedBillingCycle.set('annual')"
                  [class.text-[#2B7BFF]]="selectedBillingCycle() === 'annual'"
                  [class.font-bold]="selectedBillingCycle() === 'annual'"
                  class="cursor-pointer"
                >
                  Anual (-17%)
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
              @for (plan of plans(); track plan.id) {
                <div
                  class="bg-white rounded-2xl border p-6 flex flex-col justify-between transition relative shadow-xs"
                  [class.border-[#2B7BFF]]="plan.id === currentUsage()?.plan?.id"
                  [class.ring-2]="plan.id === currentUsage()?.plan?.id"
                  [class.ring-[#2B7BFF]/20]="plan.id === currentUsage()?.plan?.id"
                  [class.border-slate-200]="plan.id !== currentUsage()?.plan?.id"
                >
                  @if (plan.is_popular) {
                    <div class="absolute -top-3 right-6 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#2B7BFF] text-white shadow-xs">
                      Recomendado
                    </div>
                  }

                  <div>
                    <h5 class="text-lg font-bold text-slate-900">{{ plan.name }}</h5>
                    <p class="text-xs text-slate-500 mt-1 min-h-[36px]">{{ plan.description }}</p>

                    <div class="my-5">
                      <div class="text-3xl font-extrabold text-slate-900 font-mono">
                        Q{{ (selectedBillingCycle() === 'annual' ? plan.price_annual / 12 : plan.price_monthly) | number:'1.0-0' }}
                        <span class="text-xs font-normal text-slate-500">/ mes</span>
                      </div>
                      <div class="text-[11px] text-slate-400 font-mono mt-0.5">
                        {{ selectedBillingCycle() === 'annual' ? 'Facturado anualmente (Q' + (plan.price_annual | number:'1.0-0') + '/año)' : 'Facturación mensual recurrente' }}
                      </div>
                    </div>

                    <div class="space-y-2.5 pt-4 border-t border-slate-100 text-xs text-slate-700">
                      <div class="flex items-center gap-2">
                        <span class="text-[#2B7BFF] font-bold">✓</span>
                        <span>Hasta <strong>{{ plan.max_users === -1 ? 'Ilimitados' : plan.max_users }}</strong> usuarios</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <span class="text-[#2B7BFF] font-bold">✓</span>
                        <span>Hasta <strong>{{ plan.max_branches === -1 ? 'Ilimitadas' : plan.max_branches }}</strong> sucursales</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <span class="text-[#2B7BFF] font-bold">✓</span>
                        <span>Hasta <strong>{{ plan.max_customers === -1 ? 'Ilimitados' : plan.max_customers }}</strong> clientes</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <span class="text-[#2B7BFF] font-bold">✓</span>
                        <span>Almacenamiento: {{ plan.max_storage_mb / 1024 }} GB</span>
                      </div>
                    </div>
                  </div>

                  <div class="pt-6">
                    @if (plan.id === currentUsage()?.plan?.id) {
                      <button
                        disabled
                        class="w-full py-2 px-4 rounded-lg bg-slate-100 text-slate-500 text-xs font-semibold cursor-default text-center border border-slate-200"
                      >
                        Plan Actual Activo
                      </button>
                    } @else {
                      <button
                        (click)="onUpgradePlan(plan.id)"
                        [disabled]="updatingPlan()"
                        class="w-full py-2 px-4 rounded-lg bg-[#2B7BFF] hover:bg-[#0F5BE6] text-white text-xs font-semibold transition cursor-pointer text-center shadow-xs"
                      >
                        Cambiar a {{ plan.name }}
                      </button>
                    }
                  </div>
                </div>
              }
            </div>
          </div>
        </div>
      }

      <!-- TAB 2: Catálogo de Módulos de Negocio -->
      @if (activeTab() === 'modules') {
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <span class="text-xs text-slate-500">
              Activa o desactiva módulos de acuerdo a los requerimientos operativos de tu empresa.
            </span>
            <button
              (click)="moduleService.fetchModules().subscribe()"
              class="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              Recargar Estado
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            @for (mod of moduleService.modules(); track mod.id) {
              <div
                class="bg-white rounded-xl border p-5 shadow-xs flex flex-col justify-between transition"
                [class.border-[#2B7BFF]/40]="mod.is_active"
                [class.border-slate-200]="!mod.is_active"
              >
                <div>
                  <!-- Top Badges -->
                  <div class="flex items-center justify-between gap-2 mb-3">
                    <span class="text-[10px] font-mono px-2 py-0.5 rounded font-semibold bg-slate-100 text-slate-700">
                      {{ mod.code }}
                    </span>
                    <span
                      class="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      [class.bg-emerald-50]="mod.is_active"
                      [class.text-emerald-700]="mod.is_active"
                      [class.border]="mod.is_active"
                      [class.border-emerald-200]="mod.is_active"
                      [class.bg-slate-100]="!mod.is_active"
                      [class.text-slate-500]="!mod.is_active"
                    >
                      {{ mod.is_active ? 'Activo' : 'Inactivo' }}
                    </span>
                  </div>

                  <!-- Title & Description -->
                  <h3 class="text-sm font-bold text-slate-900">{{ mod.name }}</h3>
                  <p class="text-xs text-slate-500 mt-1 leading-relaxed">{{ mod.description }}</p>

                  <!-- Dependencies Info -->
                  @if (mod.dependencies && mod.dependencies.length > 0) {
                    <div class="mt-4 pt-3 border-t border-slate-100">
                      <span class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                        Dependencias Requeridas
                      </span>
                      <div class="flex flex-wrap gap-1">
                        @for (dep of mod.dependencies; track dep) {
                          <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            {{ dep }}
                          </span>
                        }
                      </div>
                    </div>
                  }
                </div>

                <!-- Action Button -->
                <div class="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span class="text-[10px] font-medium text-slate-400 capitalize">
                    Tier: {{ mod.tier_minimum }}
                  </span>

                  @if (mod.is_core) {
                    <span class="text-xs font-semibold text-slate-400 cursor-not-allowed">
                      Módulo Base (Fijo)
                    </span>
                  } @else if (mod.is_active) {
                    <button
                      (click)="onToggleModule(mod, false)"
                      [disabled]="togglingModule() === mod.code"
                      class="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition border border-rose-200 cursor-pointer disabled:opacity-50"
                    >
                      {{ togglingModule() === mod.code ? 'Desactivando...' : 'Desactivar' }}
                    </button>
                  } @else {
                    <button
                      (click)="onToggleModule(mod, true)"
                      [disabled]="togglingModule() === mod.code"
                      class="px-3 py-1.5 text-xs font-semibold text-white bg-[#2B7BFF] hover:bg-[#0F5BE6] rounded-lg transition shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {{ togglingModule() === mod.code ? 'Activando...' : 'Activar Módulo' }}
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class ModulesComponent implements OnInit {
  readonly moduleService = inject(ModuleService);
  readonly tenantService = inject(TenantService);
  readonly subscriptionService = inject(SubscriptionService);

  readonly activeTab = signal<'subscription' | 'modules'>('subscription');
  readonly currentUsage = signal<SubscriptionUsage | null>(null);
  readonly plans = signal<Plan[]>([]);
  readonly selectedBillingCycle = signal<'monthly' | 'annual'>('monthly');

  readonly togglingModule = signal<string | null>(null);
  readonly updatingPlan = signal<boolean>(false);
  readonly actionMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.moduleService.fetchModules().subscribe();
    this.loadSubscriptionData();
  }

  loadSubscriptionData(): void {
    this.subscriptionService.getCurrentSubscription().subscribe({
      next: (res) => {
        this.currentUsage.set(res.data);
        if (res.data.plan?.billing_cycle) {
          this.selectedBillingCycle.set(res.data.plan.billing_cycle);
        }
      },
    });

    this.subscriptionService.getPlans().subscribe({
      next: (res) => this.plans.set(res.data),
    });
  }

  onUpgradePlan(planId: string): void {
    if (confirm(`¿Deseas cambiar tu suscripción al plan seleccionado (${this.selectedBillingCycle() === 'annual' ? 'Anual' : 'Mensual'})?`)) {
      this.updatingPlan.set(true);
      this.subscriptionService.changePlan(planId, this.selectedBillingCycle()).subscribe({
        next: (res) => {
          this.updatingPlan.set(false);
          this.actionMessage.set('Plan de suscripción actualizado exitosamente.');
          this.loadSubscriptionData();
          this.moduleService.fetchModules().subscribe();
        },
        error: (err) => {
          this.updatingPlan.set(false);
          this.errorMessage.set(err.error?.error?.message || 'Error al actualizar el plan.');
        },
      });
    }
  }

  onToggleModule(mod: ModuleItem, activate: boolean): void {
    this.togglingModule.set(mod.code);
    this.actionMessage.set(null);
    this.errorMessage.set(null);

    const request$ = activate
      ? this.moduleService.activateModule(mod.code)
      : this.moduleService.deactivateModule(mod.code);

    request$.subscribe({
      next: (res) => {
        this.togglingModule.set(null);
        if (res.success) {
          this.actionMessage.set(res.message || `Módulo ${mod.name} actualizado.`);
          this.moduleService.fetchModules().subscribe();
        } else {
          this.errorMessage.set(res.error?.message || 'Operación fallida.');
        }
      },
      error: (err) => {
        this.togglingModule.set(null);
        this.errorMessage.set(err.error?.error?.message || err.error?.message || 'Error en el servidor.');
      },
    });
  }
}
