import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="min-h-screen bg-white flex flex-col lg:flex-row">
      <!-- Left Column: Enterprise Brand Value Panel -->
      <div class="hidden lg:flex lg:w-1/2 bg-slate-900 text-white flex-col justify-between p-12 lg:p-16 border-r border-slate-800 relative overflow-hidden">
        <!-- Subtle Grid Pattern Background -->
        <div class="absolute inset-0 opacity-[0.03] pointer-events-none" style="background-image: radial-gradient(#ffffff 1px, transparent 1px); background-size: 24px 24px;"></div>
        
        <div>
          <!-- Logo & Brand Header -->
          <div class="flex items-center gap-3">
            <img src="logo.png" alt="XPERTS CRM Logo" class="w-11 h-11 rounded-xl object-contain shadow-sm bg-slate-950 border border-slate-800 p-0.5" />
            <div>
              <span class="text-xl font-bold tracking-tight text-white">XPERTS CRM</span>
              <span class="block text-[11px] font-medium text-slate-400 uppercase tracking-widest">Enterprise SaaS Platform</span>
            </div>
          </div>

          <!-- Main Value Pitch -->
          <div class="mt-20 max-w-lg">
            <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-semibold border border-slate-700/80 mb-6">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Plataforma Multiempresa Certificada
            </span>
            <h1 class="text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Gestión Comercial y Operativa para Grandes Empresas
            </h1>
            <p class="mt-4 text-base text-slate-300 leading-relaxed font-normal">
              Aislamiento de datos estricto por empresa, integración con Facturación Electrónica SAT (FEL Guatemala), soporte multimoneda GTQ/USD y control modular avanzado.
            </p>
          </div>

          <!-- Feature Bullets -->
          <div class="mt-12 space-y-4 max-w-md">
            <div class="flex items-start gap-3">
              <div class="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs shrink-0 mt-0.5 font-bold">✓</div>
              <p class="text-xs text-slate-300"><strong class="text-white">Aislamiento Zero-Leak:</strong> Cada empresa opera con partición lógica absoluta y trazabilidad en bitácoras de auditoría.</p>
            </div>
            <div class="flex items-start gap-3">
              <div class="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs shrink-0 mt-0.5 font-bold">✓</div>
              <p class="text-xs text-slate-300"><strong class="text-white">Facturación FEL SAT:</strong> Preparado para emisión de facturas electrónicas y cotizaciones con normativa tributaria.</p>
            </div>
            <div class="flex items-start gap-3">
              <div class="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs shrink-0 mt-0.5 font-bold">✓</div>
              <p class="text-xs text-slate-300"><strong class="text-white">Arquitectura Modular:</strong> Activa únicamente los módulos requeridos por cada sucursal o filial empresarial.</p>
            </div>
          </div>
        </div>

        <!-- Footer Note -->
        <div class="text-xs text-slate-500 flex items-center justify-between border-t border-slate-800/80 pt-6">
          <span>&copy; {{ currentYear }} XPERTS Developers. Todos los derechos reservados.</span>
          <span>Guatemala &bull; LATAM</span>
        </div>
      </div>

      <!-- Right Column: Clean Authentication Form -->
      <div class="flex-1 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20 xl:px-24 bg-slate-50">
        <div class="max-w-md w-full mx-auto bg-white p-8 sm:p-10 rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)]">
          <!-- Mobile Brand Indicator -->
          <div class="lg:hidden flex items-center gap-2.5 mb-8">
            <img src="logo.png" alt="XPERTS CRM Logo" class="w-9 h-9 rounded-xl object-contain shadow-xs bg-slate-950 border border-slate-800 p-0.5" />
            <span class="text-lg font-bold text-slate-900 tracking-tight">XPERTS CRM</span>
          </div>

          <div class="mb-8">
            <h2 class="text-2xl font-bold text-slate-900 tracking-tight">Iniciar Sesión</h2>
            <p class="text-sm text-slate-500 mt-1.5">Ingresa tus credenciales corporativas para acceder al sistema.</p>
          </div>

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
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Correo Electrónico Corporativo
              </label>
              <div class="relative">
                <input
                  type="email"
                  formControlName="email"
                  placeholder="admin@xpertscrm.com"
                  class="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition shadow-xs"
                />
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Contraseña
                </label>
                <span class="text-xs text-indigo-600 hover:text-indigo-700 font-medium cursor-pointer">
                  ¿Olvidaste tu contraseña?
                </span>
              </div>
              <input
                type="password"
                formControlName="password"
                placeholder="••••••••••••"
                class="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition shadow-xs"
              />
            </div>

            <button
              type="submit"
              [disabled]="form.invalid || loading()"
              class="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer mt-2"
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
                <span class="text-slate-300">|</span>
                <span>Password123!</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly currentYear = new Date().getFullYear();

  readonly form = this.fb.group({
    email: ['admin@xpertscrm.com', [Validators.required, Validators.email]],
    password: ['Password123!', [Validators.required]],
  });

  onSubmit(): void {
    if (this.form.invalid) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.form.getRawValue();

    this.authService.login({ email: email!, password: password! }).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.success) {
          this.router.navigate(['/dashboard']);
        } else {
          this.errorMessage.set(res.error?.message ?? 'Credenciales incorrectas');
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.error?.message ?? 'Error al conectar con el servidor.');
      },
    });
  }
}
