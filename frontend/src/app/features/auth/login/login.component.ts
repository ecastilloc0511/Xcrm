import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="min-h-screen bg-white flex flex-col lg:flex-row">
      <!-- Left Column: Enterprise Brand Value Panel -->
      <div class="hidden lg:flex lg:w-1/2 bg-[#0A1024] text-white flex-col justify-between p-12 lg:p-16 border-r border-[#172347] relative overflow-hidden">
        <!-- Subtle Grid Pattern Background -->
        <div class="absolute inset-0 opacity-[0.04] pointer-events-none" style="background-image: radial-gradient(#2B7BFF 1px, transparent 1px); background-size: 28px 28px;"></div>
        
        <div>
          <!-- Logo & Brand Header -->
          <div class="flex items-center gap-3.5">
            <img src="logo-symbol.svg" alt="XPERTS Logo" class="w-12 h-12 rounded-xl object-contain shadow-lg" />
            <div>
              <div class="flex items-center gap-1.5">
                <span class="text-2xl font-black tracking-tight text-white font-sans">XPERTS</span>
                <span class="text-2xl font-black tracking-tight text-[#2B7BFF]">CRM</span>
              </div>
              <span class="block text-[11px] font-semibold text-[#8C9BBF] uppercase tracking-widest">Enterprise Multi-Tenant SaaS</span>
            </div>
          </div>

          <!-- Main Value Pitch -->
          <div class="mt-20 max-w-lg">
            <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#131B36] text-[#B8C2DA] text-xs font-semibold border border-[#1E2B52] mb-6">
              <span class="w-2 h-2 rounded-full bg-[#2B7BFF] animate-pulse"></span>
              Plataforma Multiempresa Certificada
            </span>
            <h1 class="text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Gestión Comercial y Operativa para Grandes Empresas
            </h1>
            <p class="mt-4 text-base text-[#9AA8CC] leading-relaxed font-normal">
              Aislamiento de datos estricto por empresa, integración con Facturación Electrónica SAT (FEL Guatemala), soporte multimoneda GTQ/USD y control modular avanzado.
            </p>
          </div>

          <!-- Feature Bullets -->
          <div class="mt-12 space-y-4 max-w-md">
            <div class="flex items-start gap-3">
              <div class="w-5 h-5 rounded-full bg-[#2B7BFF]/20 text-[#2B7BFF] flex items-center justify-center text-xs shrink-0 mt-0.5 font-bold">✓</div>
              <p class="text-xs text-[#9AA8CC]"><strong class="text-white">Aislamiento Zero-Leak:</strong> Cada empresa opera con partición lógica absoluta y trazabilidad en bitácoras de auditoría.</p>
            </div>
            <div class="flex items-start gap-3">
              <div class="w-5 h-5 rounded-full bg-[#FF3347]/20 text-[#FF3347] flex items-center justify-center text-xs shrink-0 mt-0.5 font-bold">✓</div>
              <p class="text-xs text-[#9AA8CC]"><strong class="text-white">Facturación FEL SAT:</strong> Preparado para emisión de facturas electrónicas y cotizaciones con normativa tributaria.</p>
            </div>
            <div class="flex items-start gap-3">
              <div class="w-5 h-5 rounded-full bg-[#2B7BFF]/20 text-[#2B7BFF] flex items-center justify-center text-xs shrink-0 mt-0.5 font-bold">✓</div>
              <p class="text-xs text-[#9AA8CC]"><strong class="text-white">Arquitectura Modular:</strong> Activa únicamente los módulos requeridos por cada sucursal o filial empresarial.</p>
            </div>
          </div>
        </div>

        <!-- Footer Note -->
        <div class="text-xs text-[#627096] flex items-center justify-between border-t border-[#172347] pt-6">
          <span>&copy; {{ currentYear }} XPERTS Developers. Todos los derechos reservados.</span>
          <span class="inline-flex items-center gap-1.5 font-medium text-[#8C9BBF]">
            <span class="w-1.5 h-1.5 rounded-full bg-[#2B7BFF]"></span>
            Guatemala &bull; LATAM
          </span>
        </div>
      </div>

      <!-- Right Column: Clean Authentication Form -->
      <div class="flex-1 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20 xl:px-24 bg-slate-50">
        <div class="max-w-md w-full mx-auto bg-white p-8 sm:p-10 rounded-2xl border border-slate-200/90 shadow-[0_4px_24px_-4px_rgba(10,16,36,0.06)]">
          <!-- Mobile Brand Indicator -->
          <div class="lg:hidden flex items-center gap-3 mb-8">
            <img src="logo-symbol.svg" alt="XPERTS Logo" class="w-10 h-10 rounded-xl object-contain shadow-xs" />
            <div>
              <div class="flex items-center gap-1">
                <span class="text-xl font-black tracking-tight text-slate-900 font-sans">XPERTS</span>
                <span class="text-xl font-black tracking-tight text-[#2B7BFF]">CRM</span>
              </div>
              <span class="block text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Enterprise Platform</span>
            </div>
          </div>

          <div class="mb-8">
            <h2 class="text-2xl font-bold text-slate-900 tracking-tight">Iniciar Sesión</h2>
            <p class="text-sm text-slate-500 mt-1.5">Ingresa tus credenciales corporativas para acceder al sistema.</p>
          </div>

          <!-- Session Expired Notice -->
          @if (sessionExpiredNotice()) {
            <div class="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-3">
              <svg class="w-5 h-5 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
              </svg>
              <div>
                <strong class="font-semibold block text-amber-900">Sesión Expirada o No Autenticado</strong>
                <span>Tu sesión ha expirado por seguridad o no tienes acceso. Por favor identifícate nuevamente.</span>
              </div>
            </div>
          }

          <!-- Error Alert -->
          @if (errorMessage()) {
            <div class="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-3">
              <svg class="w-5 h-5 text-rose-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <div>
                <strong class="font-semibold block text-rose-800">Error de Autenticación</strong>
                <span>{{ errorMessage() }}</span>
              </div>
            </div>
          }

          <!-- Form -->
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Correo Electrónico Corporativo
              </label>
              <input
                type="email"
                formControlName="email"
                placeholder="ejemplo@empresa.com"
                class="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#2B7BFF]/25 focus:border-[#2B7BFF] transition shadow-xs"
              />
            </div>

            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Contraseña
                </label>
                <span class="text-xs text-[#2B7BFF] font-medium hover:underline cursor-pointer">
                  ¿Olvidaste tu contraseña?
                </span>
              </div>
              <input
                type="password"
                formControlName="password"
                placeholder="••••••••••••"
                class="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#2B7BFF]/25 focus:border-[#2B7BFF] transition shadow-xs"
              />
            </div>

            <button
              type="submit"
              [disabled]="form.invalid || loading()"
              class="w-full py-2.5 px-4 rounded-lg bg-[#2B7BFF] hover:bg-[#0F5BE6] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition shadow-sm hover:shadow-md flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              @if (loading()) {
                <svg class="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Validando acceso...</span>
              } @else {
                <span>Ingresar al Sistema</span>
              }
            </button>
          </form>

          <!-- Demo Access Callout -->
          <div class="mt-8 pt-6 border-t border-slate-200">
            <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-center">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block mb-1">
                Credenciales de Prueba (Entorno Demo)
              </span>
              <div class="inline-flex items-center gap-2 text-xs font-mono font-medium text-slate-700 bg-white px-2.5 py-1 rounded border border-slate-200 shadow-xs">
                <span>admin&#64;xpertscrm.com</span>
                <span class="text-slate-300">/</span>
                <span>Password123!</span>
              </div>
            </div>
            <div class="mt-4 text-center">
              <a routerLink="/landing" class="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors">
                ← Conoce XPERTS CRM o solicita una demostración
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly currentYear = new Date().getFullYear();
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly sessionExpiredNotice = signal(false);

  readonly form = this.fb.group({
    email: ['admin@xpertscrm.com', [Validators.required, Validators.email]],
    password: ['Password123!', [Validators.required]],
  });

  ngOnInit(): void {
    if (this.route.snapshot.queryParams['sessionExpired'] === 'true') {
      this.sessionExpiredNotice.set(true);
    }
  }

  onSubmit(): void {
    if (this.form.invalid) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.form.getRawValue();

    this.authService.login({ email: email!, password: password! }).subscribe({
      next: () => {
        this.loading.set(false);
        const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(
          err.error?.message || 'Error al autenticar. Verifica tus credenciales.'
        );
      },
    });
  }
}
