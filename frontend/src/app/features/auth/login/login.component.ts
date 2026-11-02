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
    <div class="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div class="max-w-md w-full bg-slate-800 rounded-xl shadow-2xl border border-slate-700 p-8">
        <!-- Brand Header -->
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-indigo-600 text-white font-bold text-xl mb-3 shadow-md">
            X
          </div>
          <h1 class="text-2xl font-bold text-white tracking-tight">XPERTS CRM</h1>
          <p class="text-sm text-slate-400 mt-1">Plataforma SaaS Empresarial Multiempresa</p>
        </div>

        <!-- Error Alert -->
        @if (errorMessage()) {
          <div class="mb-5 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-start gap-2">
            <span class="font-semibold">Error:</span> {{ errorMessage() }}
          </div>
        }

        <!-- Login Form -->
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Correo Electrónico
            </label>
            <input
              type="email"
              formControlName="email"
              placeholder="admin@xpertscrm.com"
              class="w-full px-3.5 py-2.5 rounded-lg bg-slate-900/60 border border-slate-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Contraseña
            </label>
            <input
              type="password"
              formControlName="password"
              placeholder="••••••••••••"
              class="w-full px-3.5 py-2.5 rounded-lg bg-slate-900/60 border border-slate-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
            />
          </div>

          <button
            type="submit"
            [disabled]="form.invalid || loading()"
            class="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            @if (loading()) {
              <svg class="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Iniciando sesión...</span>
            } @else {
              <span>Ingresar a la Plataforma</span>
            }
          </button>
        </form>

        <!-- Credentials Helper Badge -->
        <div class="mt-6 pt-5 border-t border-slate-700/60 text-center">
          <p class="text-xs text-slate-400 mb-2">Credenciales Demo de Prueba:</p>
          <div class="inline-block bg-slate-900/80 px-3 py-1.5 rounded-md border border-slate-700 text-xs font-mono text-slate-300">
            admin&#64;xpertscrm.com / Password123!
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

