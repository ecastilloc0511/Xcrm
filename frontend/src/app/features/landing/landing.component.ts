import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PublicLandingService, DemoRequestPayload } from '../../core/services/public-landing.service';
import { AuthService } from '../../core/services/auth.service';

interface FaqItem {
  question: string;
  answer: string;
  open: boolean;
}

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="min-h-screen bg-[#070B1A] text-slate-100 font-sans selection:bg-[#2B7BFF] selection:text-white">
      <!-- 1. Encabezado / Navbar Xperts Style -->
      <header class="sticky top-0 z-50 bg-[#0A1024]/90 backdrop-blur-md border-b border-[#1E2B52]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <!-- Logo & Brand -->
          <div class="flex items-center gap-3 cursor-pointer" (click)="scrollTo('top', $event)">
            <img src="logo-symbol.svg" alt="Xperts Logo" class="w-10 h-10 rounded-xl object-contain shadow-lg shadow-[#2B7BFF]/20" />
            <div>
              <div class="flex items-center gap-1.5 leading-none">
                <span class="text-xl font-black tracking-tight text-white font-sans">XPERTS</span>
                <span class="text-xl font-black tracking-tight text-[#2B7BFF]">CRM</span>
              </div>
              <span class="text-[10px] text-[#8C9BBF] font-semibold tracking-widest uppercase block mt-1">
                by Xperts Developers
              </span>
            </div>
          </div>

          <!-- Internal Nav Links (Smooth Scroll) -->
          <nav class="hidden lg:flex items-center gap-7 text-xs font-semibold uppercase tracking-wider text-[#B8C2DA]">
            <a href="javascript:void(0)" (click)="scrollTo('problemas', $event)" class="hover:text-[#2B7BFF] transition-colors">
              Problemas
            </a>
            <a href="javascript:void(0)" (click)="scrollTo('como-funciona', $event)" class="hover:text-[#2B7BFF] transition-colors">
              Cómo Funciona
            </a>
            <a href="javascript:void(0)" (click)="scrollTo('capacidades', $event)" class="hover:text-[#2B7BFF] transition-colors">
              Capacidades
            </a>
            <a href="javascript:void(0)" (click)="scrollTo('planes', $event)" class="hover:text-[#2B7BFF] transition-colors">
              Planes & Precios
            </a>
            <a href="javascript:void(0)" (click)="scrollTo('faq', $event)" class="hover:text-[#2B7BFF] transition-colors">
              Preguntas
            </a>
          </nav>

          <!-- Action Buttons -->
          <div class="flex items-center gap-3">
            @if (authService.isAuthenticated()) {
              <a
                routerLink="/dashboard"
                class="inline-flex items-center gap-2 text-xs font-bold text-white bg-[#131B36] hover:bg-[#1E2B52] border border-[#1E2B52] px-3.5 py-2 rounded-xl transition-colors"
              >
                <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span>Ir al Dashboard</span>
              </a>
            } @else {
              <a
                routerLink="/login"
                class="text-xs font-bold text-[#B8C2DA] hover:text-white px-3.5 py-2 rounded-lg hover:bg-[#131B36] transition-colors"
              >
                Ingresar al CRM
              </a>
            }
            <button
              (click)="scrollTo('demo-form', $event)"
              class="inline-flex items-center justify-center px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-[#2B7BFF] hover:bg-[#0F5BE6] rounded-xl shadow-lg shadow-[#2B7BFF]/25 hover:shadow-[#2B7BFF]/40 transition-all cursor-pointer"
            >
              Solicitar Demo
            </button>
          </div>
        </div>
      </header>

      <!-- 2. Hero Section Xperts Dark Aesthetic -->
      <section id="top" class="relative pt-16 pb-20 md:pt-24 md:pb-28 overflow-hidden bg-gradient-to-b from-[#0A1024] via-[#0D152D] to-[#070B1A] border-b border-[#1E2B52]">
        <!-- Subtle Ambient Grid & Glow -->
        <div class="absolute inset-0 opacity-[0.05] pointer-events-none" style="background-image: radial-gradient(#2B7BFF 1px, transparent 1px); background-size: 32px 32px;"></div>
        <div class="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-[#2B7BFF]/15 blur-[120px] rounded-full pointer-events-none"></div>

        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <!-- Guatemala Flag & SAT FEL Badge -->
          <div class="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#131B36] border border-[#1E2B52] text-[#B8C2DA] text-xs font-medium mb-8 shadow-xs">
            <span class="w-2 h-2 rounded-full bg-[#2B7BFF] animate-pulse"></span>
            <span>Facturación Electrónica SAT (FEL con INFILE) &bull; 100% Guatemala</span>
          </div>

          <!-- Main Headline -->
          <h1 class="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.12] max-w-4xl mx-auto">
            El CRM para empresas de Guatemala que convierte
            <span class="text-transparent bg-clip-text bg-gradient-to-r from-[#2B7BFF] via-[#5C9DFF] to-[#00F0FF]">
              conversaciones en ventas y facturas SAT.
            </span>
          </h1>

          <p class="mt-6 text-base sm:text-lg text-[#9AA8CC] max-w-2xl mx-auto leading-relaxed font-normal">
            Centraliza tus prospectos desde WhatsApp, gestiona tus oportunidades de venta con etapas visuales, cotiza en Quetzales y factura electrónicamente sin duplicar datos ante la SAT.
          </p>

          <!-- Hero Action CTAs -->
          <div class="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              (click)="scrollTo('demo-form', $event)"
              class="w-full sm:w-auto px-8 py-4 text-sm font-bold uppercase tracking-wider text-white bg-[#2B7BFF] hover:bg-[#0F5BE6] rounded-xl shadow-xl shadow-[#2B7BFF]/30 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
            >
              Solicitar Demostración Gratuita
            </button>
            <a
              href="https://wa.me/50237558713?text=Hola%20Xperts%20Developers,%20deseo%20conocer%20m%C3%A1s%20sobre%20XPERTS%20CRM"
              target="_blank"
              rel="noopener noreferrer"
              class="w-full sm:w-auto px-6 py-4 text-sm font-bold text-white bg-[#131B36] hover:bg-[#1E2B52] border border-[#1E2B52] rounded-xl shadow-sm transition-all flex items-center justify-center gap-2.5"
            >
              <svg class="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.007c.106.005.249-.04.39.299.144.347.491 1.2.534 1.287.043.087.072.188.014.303-.058.116-.087.188-.173.289l-.26.303c-.087.086-.177.18-.076.353.101.173.449.741.964 1.2.662.591 1.221.774 1.394.86.173.086.275.072.376-.043.101-.116.433-.506.549-.679.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.043.072.043.419-.101.824z"/>
              </svg>
              <span>Contactar por WhatsApp</span>
            </a>
          </div>

          <!-- Feature Highlights Tags -->
          <div class="mt-8 text-xs text-[#8C9BBF] flex flex-wrap items-center justify-center gap-6">
            <span class="flex items-center gap-1.5"><strong class="text-white">✓</strong> Multi-empresa y Multi-sucursal</span>
            <span class="flex items-center gap-1.5"><strong class="text-white">✓</strong> Facturación SAT FEL certificada</span>
            <span class="flex items-center gap-1.5"><strong class="text-white">✓</strong> Soporte Moneda Quetzales (GTQ) y USD</span>
            <span class="flex items-center gap-1.5"><strong class="text-white">✓</strong> Desarrollado en Guatemala por Xperts Dev</span>
          </div>

          <!-- Live Mockup Dashboard Screen Preview -->
          <div class="mt-14 max-w-5xl mx-auto rounded-2xl bg-[#0A1024] p-2.5 sm:p-3.5 shadow-2xl ring-1 ring-[#1E2B52]">
            <div class="rounded-xl overflow-hidden bg-[#070B1A] border border-[#1E2B52]">
              <!-- Mockup Bar -->
              <div class="bg-[#0A1024] px-4 py-2.5 flex items-center justify-between border-b border-[#1E2B52] text-xs text-[#8C9BBF]">
                <div class="flex items-center gap-2">
                  <span class="w-2.5 h-2.5 rounded-full bg-[#FF3347] inline-block"></span>
                  <span class="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
                  <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block"></span>
                  <span class="ml-2 font-mono text-[11px] text-[#B8C2DA]">app.xpertscrm.com/dashboard</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span class="text-emerald-400 font-medium text-[11px]">Certificador SAT INFILE: Conectado</span>
                </div>
              </div>

              <!-- Mockup KPI Cards -->
              <div class="p-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                <div class="bg-[#0A1024] p-5 rounded-xl border border-[#1E2B52] hover:border-[#2B7BFF]/40 transition-colors">
                  <span class="text-[11px] font-bold text-[#8C9BBF] uppercase tracking-wider block">Oportunidades en Embudo</span>
                  <div class="mt-2 text-2xl font-black text-white font-mono">Q 48,500.00</div>
                  <div class="mt-1.5 text-xs text-emerald-400 flex items-center gap-1">
                    <span>↑ 12 oportunidades activas</span>
                    <span class="text-[#8C9BBF]">&bull; 4 en cierre</span>
                  </div>
                </div>

                <div class="bg-[#0A1024] p-5 rounded-xl border border-[#1E2B52] hover:border-[#2B7BFF]/40 transition-colors">
                  <span class="text-[11px] font-bold text-[#8C9BBF] uppercase tracking-wider block">Cotizaciones Aceptadas</span>
                  <div class="mt-2 text-2xl font-black text-[#2B7BFF] font-mono">8 Cotizaciones</div>
                  <div class="mt-1.5 text-xs text-[#B8C2DA]">Listas para emitir factura FEL en 1 clic</div>
                </div>

                <div class="bg-[#0A1024] p-5 rounded-xl border border-[#1E2B52] hover:border-[#2B7BFF]/40 transition-colors">
                  <span class="text-[11px] font-bold text-[#8C9BBF] uppercase tracking-wider block">Facturas DTE Emitidas (SAT FEL)</span>
                  <div class="mt-2 text-2xl font-black text-emerald-400 font-mono">Q 112,450.00</div>
                  <div class="mt-1.5 text-xs text-[#8C9BBF]">100% Certificadas con UUID oficial SAT</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. Problemas que resuelve -->
      <section id="problemas" class="py-20 bg-[#0A1024] border-b border-[#1E2B52]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <span class="text-xs font-bold tracking-widest uppercase text-[#FF3347] block mb-2">Dolores Comerciales Habituales</span>
            <h2 class="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">¿Por qué las pymes pierden ventas en Guatemala?</h2>
            <p class="mt-3 text-sm sm:text-base text-[#9AA8CC]">Problemas frecuentes que frenan la rentabilidad y el orden de los equipos comerciales.</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div class="p-6 rounded-2xl bg-[#0D152D] border border-[#1E2B52] hover:border-[#2B7BFF]/50 transition-all">
              <div class="w-10 h-10 rounded-xl bg-[#FF3347]/15 text-[#FF3347] flex items-center justify-center font-black text-lg mb-4">✕</div>
              <h3 class="text-base font-bold text-white mb-2">Prospectos olvidados en chats</h3>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">
                Mensajes de WhatsApp dispersos en los teléfonos de cada vendedor sin seguimiento institucional ni próxima acción programada.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-[#0D152D] border border-[#1E2B52] hover:border-[#2B7BFF]/50 transition-all">
              <div class="w-10 h-10 rounded-xl bg-[#FF3347]/15 text-[#FF3347] flex items-center justify-center font-black text-lg mb-4">✕</div>
              <h3 class="text-base font-bold text-white mb-2">Cotizaciones desconectadas en Excel</h3>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">
                Hojas de cálculo con versiones contradictorias, errores manuales en IVA 12% y cotizaciones ganadas que nadie sabe cuándo facturar.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-[#0D152D] border border-[#1E2B52] hover:border-[#2B7BFF]/50 transition-all">
              <div class="w-10 h-10 rounded-xl bg-[#FF3347]/15 text-[#FF3347] flex items-center justify-center font-black text-lg mb-4">✕</div>
              <h3 class="text-base font-bold text-white mb-2">Facturación FEL lenta y duplicada</h3>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">
                Copiar y pegar manualmente los datos de la venta al portal del certificador para emitir la factura electrónica perdiendo horas.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-[#0D152D] border border-[#1E2B52] hover:border-[#2B7BFF]/50 transition-all">
              <div class="w-10 h-10 rounded-xl bg-[#FF3347]/15 text-[#FF3347] flex items-center justify-center font-black text-lg mb-4">✕</div>
              <h3 class="text-base font-bold text-white mb-2">Falta de visibilidad sobre cobros</h3>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">
                Desconocimiento de saldos pendientes por cliente y desarticulación entre los asesores comerciales y el área de contabilidad.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- 4. Cómo funciona: Flujo Comercial Completo -->
      <section id="como-funciona" class="py-20 bg-[#070B1A] border-b border-[#1E2B52]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <span class="text-xs font-bold tracking-widest uppercase text-[#2B7BFF] block mb-2">Flujo Comercial de Extremo a Extremo</span>
            <h2 class="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">El recorrido completo de tu venta en un solo sistema</h2>
            <p class="mt-3 text-sm sm:text-base text-[#9AA8CC]">Diseñado y calibrado para el mercado guatemalteco por Xperts Developers.</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div class="bg-[#0A1024] p-5 rounded-2xl border border-[#1E2B52] hover:border-[#2B7BFF]/40 transition-all">
              <span class="text-[11px] font-bold text-[#2B7BFF] bg-[#2B7BFF]/15 px-2.5 py-1 rounded-md">Paso 1</span>
              <h4 class="text-base font-bold text-white mt-3 mb-1.5">Prospecto</h4>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">Captura desde WhatsApp, formulario web o importación masiva CSV con deduplicación por NIT o correo.</p>
            </div>

            <div class="bg-[#0A1024] p-5 rounded-2xl border border-[#1E2B52] hover:border-[#2B7BFF]/40 transition-all">
              <span class="text-[11px] font-bold text-[#2B7BFF] bg-[#2B7BFF]/15 px-2.5 py-1 rounded-md">Paso 2</span>
              <h4 class="text-base font-bold text-white mt-3 mb-1.5">Oportunidad</h4>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">Embudo Kanban con etapas configurables, asignación a vendedor y alerta de oportunidades sin actividad.</p>
            </div>

            <div class="bg-[#0A1024] p-5 rounded-2xl border border-[#1E2B52] hover:border-[#2B7BFF]/40 transition-all">
              <span class="text-[11px] font-bold text-[#2B7BFF] bg-[#2B7BFF]/15 px-2.5 py-1 rounded-md">Paso 3</span>
              <h4 class="text-base font-bold text-white mt-3 mb-1.5">Cotización</h4>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">Propuestas comerciales formales con desglose de IVA 12%, moneda GTQ/USD y control de vigencia.</p>
            </div>

            <div class="bg-[#0A1024] p-5 rounded-2xl border-2 border-[#2B7BFF] shadow-lg shadow-[#2B7BFF]/10 ring-2 ring-[#2B7BFF]/20">
              <span class="text-[11px] font-bold text-white bg-[#2B7BFF] px-2.5 py-1 rounded-md">Paso 4</span>
              <h4 class="text-base font-bold text-white mt-3 mb-1.5">Factura FEL</h4>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">Emisión y certificación SAT en segundos vía INFILE. Facturas Generales, Pequeño Contribuyente o Cambiarias.</p>
            </div>

            <div class="bg-[#0A1024] p-5 rounded-2xl border border-[#1E2B52] hover:border-[#2B7BFF]/40 transition-all">
              <span class="text-[11px] font-bold text-[#2B7BFF] bg-[#2B7BFF]/15 px-2.5 py-1 rounded-md">Paso 5</span>
              <h4 class="text-base font-bold text-white mt-3 mb-1.5">Cobro & Saldo</h4>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">Registro de abonos, conciliación y estado de cuenta unificado en el perfil 360° del cliente.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- 5. Capacidades Verificadas del Producto -->
      <section id="capacidades" class="py-20 bg-[#0A1024] border-b border-[#1E2B52]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <span class="text-xs font-bold tracking-widest uppercase text-[#2B7BFF] block mb-2">Capacidades Reales y Verificadas</span>
            <h2 class="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Construido para operar tu empresa día a día</h2>
            <p class="mt-3 text-sm sm:text-base text-[#9AA8CC]">Plataforma robusta con arquitectura modular lista para escalar.</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="p-6 rounded-2xl bg-[#0D152D] border border-[#1E2B52] hover:border-[#2B7BFF]/40 transition-all">
              <div class="w-10 h-10 rounded-xl bg-[#2B7BFF]/15 text-[#2B7BFF] flex items-center justify-center font-bold text-lg mb-4">👥</div>
              <h3 class="text-base font-bold text-white mb-2">Ficha 360° de Cliente</h3>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">
                Contactos, oportunidades abiertas, historial de cotizaciones, documentos FEL emitidos y saldo pendiente en una sola vista centralizada.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-[#0D152D] border border-[#1E2B52] hover:border-[#2B7BFF]/40 transition-all">
              <div class="w-10 h-10 rounded-xl bg-[#2B7BFF]/15 text-[#2B7BFF] flex items-center justify-center font-bold text-lg mb-4">📊</div>
              <h3 class="text-base font-bold text-white mb-2">Embudos y Próxima Acción</h3>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">
                Mueve prospectos por etapas comerciales, detecta oportunidades inactivas y asegura que ningún cliente quede sin seguimiento programado.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-[#0D152D] border border-[#2B7BFF]/50 bg-[#131B36]/60 transition-all">
              <div class="w-10 h-10 rounded-xl bg-[#2B7BFF]/25 text-[#2B7BFF] flex items-center justify-center font-bold text-lg mb-4">🇬🇹</div>
              <h3 class="text-base font-bold text-white mb-2">Facturación SAT FEL (INFILE)</h3>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">
                Soporte oficial de Factura General (12% IVA), Pequeño Contribuyente, Factura Cambiaria, Notas de Crédito y anulación con XML certificado.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-[#0D152D] border border-[#1E2B52] hover:border-[#2B7BFF]/40 transition-all">
              <div class="w-10 h-10 rounded-xl bg-[#2B7BFF]/15 text-[#2B7BFF] flex items-center justify-center font-bold text-lg mb-4">💬</div>
              <h3 class="text-base font-bold text-white mb-2">Mensajería y WhatsApp</h3>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">
                Conexión de plantillas y seguimiento de conversaciones vinculadas al contacto para mantener el historial corporativo en la empresa.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-[#0D152D] border border-[#1E2B52] hover:border-[#2B7BFF]/40 transition-all">
              <div class="w-10 h-10 rounded-xl bg-[#2B7BFF]/15 text-[#2B7BFF] flex items-center justify-center font-bold text-lg mb-4">🏢</div>
              <h3 class="text-base font-bold text-white mb-2">Multi-Empresa & Multi-Sucursal</h3>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">
                Aislamiento estricto de datos con permisos por sucursal y empresa. Cada negocio mantiene sus propias credenciales fiscales y usuarios.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-[#0D152D] border border-[#1E2B52] hover:border-[#2B7BFF]/40 transition-all">
              <div class="w-10 h-10 rounded-xl bg-[#2B7BFF]/15 text-[#2B7BFF] flex items-center justify-center font-bold text-lg mb-4">📁</div>
              <h3 class="text-base font-bold text-white mb-2">Migración CSV con Validación</h3>
              <p class="text-xs text-[#9AA8CC] leading-relaxed">
                Importa tu base de clientes o prospectos desde Excel con mapeo dinámico de columnas, previsualización y deduplicación automática por NIT.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. Planes y Precios Transparentes en Quetzales -->
      <section id="planes" class="py-20 bg-[#070B1A] border-b border-[#1E2B52]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <span class="text-xs font-bold tracking-widest uppercase text-[#2B7BFF] block mb-2">Inversión Clara en Quetzales</span>
            <h2 class="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Planes diseñados para crecer con tu empresa</h2>
            <p class="mt-3 text-sm sm:text-base text-[#9AA8CC]">Precios transparentes en Quetzales (GTQ). Sin costos ocultos de configuración.</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
            <!-- Starter -->
            <div class="bg-[#0A1024] p-8 rounded-2xl border border-[#1E2B52] flex flex-col justify-between hover:border-[#2B7BFF]/30 transition-all">
              <div>
                <h3 class="text-lg font-bold text-white">Starter Comercial</h3>
                <p class="text-xs text-[#8C9BBF] mt-1">Para profesionales y microempresas que inician su orden comercial.</p>
                <div class="mt-6 mb-6">
                  <span class="text-4xl font-black text-white font-mono">Q 299</span>
                  <span class="text-[#8C9BBF] text-sm"> / mes</span>
                  <div class="text-[11px] text-emerald-400 font-medium mt-1">o Q 2,990 / año (2 meses gratis)</div>
                </div>
                <ul class="space-y-3 text-xs text-[#B8C2DA]">
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> Hasta 3 usuarios</li>
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> 1 sucursal</li>
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> Clientes y prospectos ilimitados</li>
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> Registro de actividades y tareas</li>
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> Importador CSV de clientes</li>
                </ul>
              </div>
              <button
                (click)="scrollTo('demo-form', $event)"
                class="mt-8 block w-full py-3.5 text-center text-xs font-bold uppercase tracking-wider text-white bg-[#131B36] hover:bg-[#1E2B52] border border-[#1E2B52] rounded-xl transition-all cursor-pointer"
              >
                Solicitar Demostración
              </button>
            </div>

            <!-- Profesional (Popular) -->
            <div class="bg-[#0D152D] p-8 rounded-2xl border-2 border-[#2B7BFF] shadow-2xl shadow-[#2B7BFF]/20 relative flex flex-col justify-between">
              <span class="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#2B7BFF] text-white text-[10px] font-black px-3.5 py-1 rounded-full uppercase tracking-widest shadow-md">
                Más Popular
              </span>
              <div>
                <h3 class="text-lg font-bold text-white">Profesional Pyme</h3>
                <p class="text-xs text-[#8C9BBF] mt-1">Para equipos comerciales que gestionan embudos y cotizaciones formales.</p>
                <div class="mt-6 mb-6">
                  <span class="text-4xl font-black text-white font-mono">Q 699</span>
                  <span class="text-[#8C9BBF] text-sm"> / mes</span>
                  <div class="text-[11px] text-emerald-400 font-medium mt-1">o Q 6,990 / año (2 meses gratis)</div>
                </div>
                <ul class="space-y-3 text-xs text-[#B8C2DA]">
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> Hasta 10 usuarios</li>
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> Hasta 3 sucursales</li>
                  <li class="flex items-center gap-2 font-semibold text-white"><span class="text-[#2B7BFF]">✓</span> Embudos Kanban de oportunidades</li>
                  <li class="flex items-center gap-2 font-semibold text-white"><span class="text-[#2B7BFF]">✓</span> Generador de Cotizaciones formales</li>
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> Exportación e importación masiva</li>
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> Dashboard ejecutivo de ventas</li>
                </ul>
              </div>
              <button
                (click)="scrollTo('demo-form', $event)"
                class="mt-8 block w-full py-3.5 text-center text-xs font-bold uppercase tracking-wider text-white bg-[#2B7BFF] hover:bg-[#0F5BE6] rounded-xl shadow-lg shadow-[#2B7BFF]/30 transition-all cursor-pointer"
              >
                Probar Plan Profesional
              </button>
            </div>

            <!-- Enterprise -->
            <div class="bg-[#0A1024] p-8 rounded-2xl border border-[#1E2B52] flex flex-col justify-between hover:border-[#2B7BFF]/30 transition-all">
              <div>
                <h3 class="text-lg font-bold text-white">Enterprise Corporativo</h3>
                <p class="text-xs text-[#8C9BBF] mt-1">Para empresas consolidadas que requieren Facturación FEL y multi-sucursal.</p>
                <div class="mt-6 mb-6">
                  <span class="text-4xl font-black text-white font-mono">Q 1,499</span>
                  <span class="text-[#8C9BBF] text-sm"> / mes</span>
                  <div class="text-[11px] text-emerald-400 font-medium mt-1">o Q 14,990 / año</div>
                </div>
                <ul class="space-y-3 text-xs text-[#B8C2DA]">
                  <li class="flex items-center gap-2 font-semibold text-white"><span class="text-[#2B7BFF]">✓</span> Usuarios ilimitados</li>
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> Hasta 10 sucursales</li>
                  <li class="flex items-center gap-2 font-bold text-[#2B7BFF]"><span class="text-emerald-400">✓</span> Facturación SAT FEL (INFILE Oficial)</li>
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> Conexión oficial de WhatsApp</li>
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> Control de cobros y saldos</li>
                  <li class="flex items-center gap-2"><span class="text-[#2B7BFF]">✓</span> Soporte técnico prioritario por Xperts</li>
                </ul>
              </div>
              <button
                (click)="scrollTo('demo-form', $event)"
                class="mt-8 block w-full py-3.5 text-center text-xs font-bold uppercase tracking-wider text-white bg-[#131B36] hover:bg-[#1E2B52] border border-[#1E2B52] rounded-xl transition-all cursor-pointer"
              >
                Solicitar Demostración
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- 7. Preguntas Frecuentes (FAQ) -->
      <section id="faq" class="py-20 bg-[#0A1024] border-b border-[#1E2B52]">
        <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center mb-16">
            <span class="text-xs font-bold tracking-widest uppercase text-[#2B7BFF] block mb-2">Respuestas Claras</span>
            <h2 class="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Preguntas frecuentes</h2>
          </div>

          <div class="space-y-4">
            <div *ngFor="let item of faqs; let i = index" class="border border-[#1E2B52] bg-[#0D152D] rounded-2xl overflow-hidden transition-all">
              <button
                (click)="toggleFaq(i)"
                class="w-full px-6 py-4.5 text-left font-bold text-sm text-white hover:bg-[#131B36] flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>{{ item.question }}</span>
                <span class="text-[#2B7BFF] font-black text-xl ml-4">{{ item.open ? '−' : '+' }}</span>
              </button>
              <div *ngIf="item.open" class="px-6 pb-6 pt-2 text-xs text-[#9AA8CC] leading-relaxed border-t border-[#1E2B52]/60">
                {{ item.answer }}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 8. Formulario de Conversión (Solicitar Demostración) -->
      <section id="demo-form" class="py-20 bg-gradient-to-b from-[#070B1A] to-[#0A1024] border-b border-[#1E2B52]">
        <div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center mb-10">
            <span class="px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#2B7BFF] bg-[#2B7BFF]/15 border border-[#2B7BFF]/30 rounded-full">
              Paso Siguiente
            </span>
            <h2 class="text-3xl font-extrabold text-white tracking-tight mt-3">Solicita una demostración en vivo</h2>
            <p class="mt-2 text-xs sm:text-sm text-[#9AA8CC]">Conoce el sistema con datos de tu sector y resuelve tus dudas comerciales y de facturación SAT.</p>
          </div>

          <!-- Alert de Éxito -->
          <div *ngIf="submittedSuccessfully" class="mb-6 p-6 rounded-2xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-200">
            <div class="flex items-center gap-3">
              <span class="w-8 h-8 rounded-full bg-emerald-500 text-slate-900 flex items-center justify-center font-bold">✓</span>
              <div>
                <h4 class="font-bold text-sm text-white">¡Solicitud recibida exitosamente!</h4>
                <p class="text-xs text-emerald-300 mt-1">{{ successMessage }}</p>
              </div>
            </div>
          </div>

          <!-- Alert de Error -->
          <div *ngIf="errorMessage" class="mb-6 p-4 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs">
            {{ errorMessage }}
          </div>

          <form [formGroup]="demoForm" (ngSubmit)="onSubmit()" class="bg-[#0D152D] p-8 rounded-2xl border border-[#1E2B52] shadow-2xl space-y-5">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-[#B8C2DA] mb-1.5">Nombre y apellido *</label>
              <input
                type="text"
                formControlName="name"
                placeholder="Ej. Juan Pérez"
                class="w-full px-4 py-3 rounded-xl bg-[#0A1024] border border-[#1E2B52] text-white placeholder-slate-500 focus:ring-2 focus:ring-[#2B7BFF] focus:border-[#2B7BFF] text-xs outline-none transition-all"
              />
              <div *ngIf="demoForm.get('name')?.invalid && demoForm.get('name')?.touched" class="text-xs text-[#FF3347] mt-1">
                Ingresa tu nombre completo.
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-[#B8C2DA] mb-1.5">Nombre de la empresa *</label>
                <input
                  type="text"
                  formControlName="company_name"
                  placeholder="Ej. Distribuidora Central"
                  class="w-full px-4 py-3 rounded-xl bg-[#0A1024] border border-[#1E2B52] text-white placeholder-slate-500 focus:ring-2 focus:ring-[#2B7BFF] focus:border-[#2B7BFF] text-xs outline-none transition-all"
                />
                <div *ngIf="demoForm.get('company_name')?.invalid && demoForm.get('company_name')?.touched" class="text-xs text-[#FF3347] mt-1">
                  El nombre de la empresa es obligatorio.
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-[#B8C2DA] mb-1.5">Teléfono / WhatsApp *</label>
                <input
                  type="text"
                  formControlName="phone"
                  placeholder="Ej. +502 5555-1234"
                  class="w-full px-4 py-3 rounded-xl bg-[#0A1024] border border-[#1E2B52] text-white placeholder-slate-500 focus:ring-2 focus:ring-[#2B7BFF] focus:border-[#2B7BFF] text-xs outline-none transition-all"
                />
                <div *ngIf="demoForm.get('phone')?.invalid && demoForm.get('phone')?.touched" class="text-xs text-[#FF3347] mt-1">
                  Ingresa un número de contacto válido.
                </div>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-[#B8C2DA] mb-1.5">Correo electrónico corporativo *</label>
                <input
                  type="email"
                  formControlName="email"
                  placeholder="juan@empresa.com"
                  class="w-full px-4 py-3 rounded-xl bg-[#0A1024] border border-[#1E2B52] text-white placeholder-slate-500 focus:ring-2 focus:ring-[#2B7BFF] focus:border-[#2B7BFF] text-xs outline-none transition-all"
                />
                <div *ngIf="demoForm.get('email')?.invalid && demoForm.get('email')?.touched" class="text-xs text-[#FF3347] mt-1">
                  Ingresa un correo electrónico válido.
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-[#B8C2DA] mb-1.5">Número de colaboradores</label>
                <select
                  formControlName="employees_range"
                  class="w-full px-4 py-3 rounded-xl bg-[#0A1024] border border-[#1E2B52] text-white focus:ring-2 focus:ring-[#2B7BFF] focus:border-[#2B7BFF] text-xs outline-none transition-all"
                >
                  <option value="1-5">1 a 5 colaboradores</option>
                  <option value="6-20">6 a 20 colaboradores</option>
                  <option value="21-50">21 a 50 colaboradores</option>
                  <option value="50+">Más de 50 colaboradores</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-[#B8C2DA] mb-1.5">¿Qué te gustaría ver en la demostración? (Opcional)</label>
              <textarea
                formControlName="notes"
                rows="3"
                placeholder="Ej. Facturación FEL, importación de clientes desde Excel, control de vendedores..."
                class="w-full px-4 py-3 rounded-xl bg-[#0A1024] border border-[#1E2B52] text-white placeholder-slate-500 focus:ring-2 focus:ring-[#2B7BFF] focus:border-[#2B7BFF] text-xs outline-none transition-all"
              ></textarea>
            </div>

            <button
              type="submit"
              [disabled]="demoForm.invalid || isSubmitting"
              class="w-full py-4 text-xs font-bold uppercase tracking-wider text-white bg-[#2B7BFF] hover:bg-[#0F5BE6] disabled:bg-slate-700 disabled:text-slate-500 rounded-xl shadow-xl shadow-[#2B7BFF]/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span *ngIf="isSubmitting" class="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span>
              <span>{{ isSubmitting ? 'Enviando solicitud...' : 'Enviar Solicitud de Demostración' }}</span>
            </button>
            <p class="text-[11px] text-center text-[#8C9BBF]">Tus datos están protegidos y nunca serán compartidos con terceros.</p>
          </form>
        </div>
      </section>

      <!-- 9. Pie de Página / Footer Xperts Developers -->
      <footer class="bg-[#050814] text-[#8C9BBF] py-14 text-xs border-t border-[#1E2B52]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-[#172347]">
            <!-- Col 1: Brand -->
            <div class="space-y-4">
              <div class="flex items-center gap-3">
                <img src="logo-symbol.svg" alt="Xperts Logo" class="w-8 h-8 rounded-lg object-contain" />
                <span class="text-white font-black text-base">XPERTS CRM</span>
              </div>
              <p class="text-xs text-[#8C9BBF] leading-relaxed">
                Plataforma SaaS empresarial desarrollada y respaldada por 
                <a href="https://xpert-dev.com" target="_blank" rel="noopener noreferrer" class="text-white hover:text-[#2B7BFF] underline transition-colors">
                  Xperts Developers
                </a>.
              </p>
              <div class="text-[11px] text-slate-500">
                Los Álamos, San Miguel Petapa, Guatemala.
              </div>
            </div>

            <!-- Col 2: Enlaces Rápidos -->
            <div class="space-y-2">
              <span class="text-white font-bold block mb-3 uppercase tracking-wider text-[11px]">Navegación</span>
              <div><a href="javascript:void(0)" (click)="scrollTo('problemas', $event)" class="hover:text-white transition-colors">Problemas que resuelve</a></div>
              <div><a href="javascript:void(0)" (click)="scrollTo('como-funciona', $event)" class="hover:text-white transition-colors">Cómo funciona</a></div>
              <div><a href="javascript:void(0)" (click)="scrollTo('capacidades', $event)" class="hover:text-white transition-colors">Capacidades del sistema</a></div>
              <div><a href="javascript:void(0)" (click)="scrollTo('planes', $event)" class="hover:text-white transition-colors">Planes y Precios</a></div>
              <div><a href="javascript:void(0)" (click)="scrollTo('faq', $event)" class="hover:text-white transition-colors">Preguntas frecuentes</a></div>
            </div>

            <!-- Col 3: Soluciones Xperts -->
            <div class="space-y-2">
              <span class="text-white font-bold block mb-3 uppercase tracking-wider text-[11px]">Soluciones Xperts</span>
              <div class="text-slate-400">Software a Medida</div>
              <div class="text-slate-400">Inteligencia Artificial y Agentes</div>
              <div class="text-slate-400">Automatizaciones y APIs</div>
              <div class="text-slate-400">Facturación Electrónica SAT (FEL)</div>
              <div class="text-slate-400">Power BI y Analítica de Datos</div>
            </div>

            <!-- Col 4: Contacto Directo -->
            <div class="space-y-3">
              <span class="text-white font-bold block mb-3 uppercase tracking-wider text-[11px]">Contacto Comercial</span>
              <div class="flex items-center gap-2">
                <span class="text-emerald-400">●</span>
                <a
                  href="https://wa.me/50237558713?text=Hola%20Xperts%20Developers,%20deseo%20informaci%C3%B3n%20sobre%20XPERTS%20CRM"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-white hover:text-emerald-400 font-semibold transition-colors"
                >
                  +502 3755 8713 (WhatsApp)
                </a>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-[#2B7BFF]">✉</span>
                <a href="mailto:info@xpert-dev.com" class="hover:text-white transition-colors">
                  info&#64;xpert-dev.com
                </a>
              </div>
              <div class="pt-2">
                @if (authService.isAuthenticated()) {
                  <a
                    routerLink="/dashboard"
                    class="inline-block px-4 py-2 rounded-lg bg-[#2B7BFF] text-white hover:bg-[#0F5BE6] transition-colors font-semibold"
                  >
                    Ir al Dashboard &rarr;
                  </a>
                } @else {
                  <a
                    routerLink="/login"
                    class="inline-block px-4 py-2 rounded-lg bg-[#131B36] text-[#B8C2DA] hover:text-white hover:bg-[#1E2B52] border border-[#1E2B52] transition-colors"
                  >
                    Acceso a Clientes &rarr;
                  </a>
                }
              </div>
            </div>
          </div>

          <!-- Bottom Copyright -->
          <div class="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#627096]">
            <div>
              &copy; 2026 Xperts Developers (xpert-dev.com). Todos los derechos reservados.
            </div>
            <div class="flex items-center gap-4">
              <span>Guatemala &bull; Centroamérica</span>
              <span>&bull;</span>
              <a href="https://xpert-dev.com" target="_blank" rel="noopener noreferrer" class="hover:text-white transition-colors">
                xpert-dev.com
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  `,
})
export class LandingComponent {
  private readonly fb = inject(FormBuilder);
  private readonly landingService = inject(PublicLandingService);
  readonly authService = inject(AuthService);

  isSubmitting = false;
  submittedSuccessfully = false;
  successMessage = '';
  errorMessage = '';

  demoForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    company_name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.minLength(8)]],
    employees_range: ['6-20'],
    notes: [''],
  });

  faqs: FaqItem[] = [
    {
      question: '¿Requiere instalación de programas en las computadoras?',
      answer: 'No. XPERTS CRM opera 100% en la nube a través de cualquier navegador moderno en computadora, tablet o teléfono celular. Tu equipo puede trabajar desde la oficina o en ruta sin configuraciones complejas.',
      open: true,
    },
    {
      question: '¿Cómo funciona la Facturación Electrónica en Línea (FEL)?',
      answer: 'El módulo fiscal se integra directamente con el certificador autorizado INFILE y la SAT. Puedes convertir cotizaciones en Facturas Generales (12% IVA), Facturas de Pequeño Contribuyente, Facturas Cambiarias o emitir Notas de Crédito con certificación oficial inmediata y descarga de XML.',
      open: false,
    },
    {
      question: '¿Puedo importar mis clientes y prospectos desde Excel?',
      answer: 'Sí. Dispones de un importador masivo en formato CSV con previsualización, mapeo interactivo de columnas y detección automática de duplicados por NIT o correo electrónico.',
      open: false,
    },
    {
      question: '¿El CRM maneja múltiples sucursales y permisos de vendedores?',
      answer: 'Sí. Cada empresa puede configurar múltiples sucursales con control granular de acceso. Los asesores pueden visualizar solo sus prospectos asignados mientras la gerencia mantiene visibilidad consolidada.',
      open: false,
    },
    {
      question: '¿Cuáles son los requisitos para comenzar a utilizar XPERTS?',
      answer: 'Para la gestión comercial básica solo requieres los datos de tu empresa. Si deseas activar la Facturación FEL ante la SAT, necesitas tu NIT emisor y tus credenciales de firma digital emitidas por el certificador INFILE.',
      open: false,
    },
  ];

  scrollTo(sectionId: string, event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  toggleFaq(index: number): void {
    this.faqs[index].open = !this.faqs[index].open;
  }

  onSubmit(): void {
    if (this.demoForm.invalid || this.isSubmitting) return;

    this.isSubmitting = true;
    this.errorMessage = '';
    this.submittedSuccessfully = false;

    const payload: DemoRequestPayload = {
      name: this.demoForm.value.name!,
      company_name: this.demoForm.value.company_name!,
      email: this.demoForm.value.email!,
      phone: this.demoForm.value.phone!,
      employees_range: this.demoForm.value.employees_range ?? undefined,
      notes: this.demoForm.value.notes ?? undefined,
    };

    this.landingService.submitDemoRequest(payload).subscribe({
      next: (res) => {
        this.isSubmitting = false;
        this.submittedSuccessfully = true;
        this.successMessage = res.message;
        this.demoForm.reset({ employees_range: '6-20' });
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage = err.error?.message || 'Ocurrió un error al procesar tu solicitud. Por favor intenta nuevamente.';
      },
    });
  }
}
