import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PublicLandingService, DemoRequestPayload } from '../../core/services/public-landing.service';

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
    <div class="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-600 selection:text-white">
      <!-- 1. Encabezado / Navbar -->
      <header class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 flex items-center justify-center shadow-md shadow-blue-500/20 text-white font-black text-xl">
              X
            </div>
            <div>
              <span class="text-xl font-bold tracking-tight text-slate-900">XPERTS <span class="text-blue-600">CRM</span></span>
              <span class="hidden sm:inline-block ml-2 px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase bg-blue-50 text-blue-700 rounded-full border border-blue-200">Guatemala</span>
            </div>
          </div>

          <nav class="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#problemas" class="hover:text-blue-600 transition-colors">Problemas que resuelve</a>
            <a href="#como-funciona" class="hover:text-blue-600 transition-colors">Cómo funciona</a>
            <a href="#capacidades" class="hover:text-blue-600 transition-colors">Capacidades</a>
            <a href="#planes" class="hover:text-blue-600 transition-colors">Planes y Precios</a>
            <a href="#faq" class="hover:text-blue-600 transition-colors">Preguntas</a>
          </nav>

          <div class="flex items-center gap-3">
            <a routerLink="/login" class="text-sm font-semibold text-slate-700 hover:text-blue-600 px-4 py-2 transition-colors">
              Ingresar al CRM
            </a>
            <a href="#demo-form" class="inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm hover:shadow transition-all">
              Solicitar Demo
            </a>
          </div>
        </div>
      </header>

      <!-- 2. Hero Section -->
      <section class="relative pt-16 pb-20 md:pt-24 md:pb-32 overflow-hidden bg-gradient-to-b from-white via-blue-50/30 to-slate-50 border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100/80 border border-blue-200 text-blue-800 text-xs font-semibold mb-6 animate-pulse">
            <span class="w-2 h-2 rounded-full bg-blue-600"></span>
            Plataforma Comercial y Facturación FEL Integrada para Pymes
          </div>

          <h1 class="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15] max-w-4xl mx-auto">
            El CRM para empresas de Guatemala que convierte 
            <span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-600">conversaciones en ventas y facturas.</span>
          </h1>

          <p class="mt-6 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Centraliza prospectos desde WhatsApp, da seguimiento a tus oportunidades, emite cotizaciones en Quetzales y factura electrónicamente ante la SAT (FEL con INFILE) sin duplicar trabajo.
          </p>

          <div class="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a href="#demo-form" class="w-full sm:w-auto px-8 py-4 text-base font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-lg shadow-blue-600/25 transition-all text-center">
              Solicitar Demostración Gratuita
            </a>
            <a href="#como-funciona" class="w-full sm:w-auto px-6 py-4 text-base font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-sm transition-all text-center">
              Ver Recorrido del Producto ↓
            </a>
          </div>

          <div class="mt-6 text-xs text-slate-500 flex items-center justify-center gap-6">
            <span>✓ Multi-empresa y Multi-sucursal</span>
            <span>✓ Facturación SAT FEL nativa</span>
            <span>✓ Moneda GTQ y USD</span>
          </div>

          <!-- Product Mockup Preview -->
          <div class="mt-14 max-w-5xl mx-auto rounded-2xl bg-slate-900 p-2 sm:p-3 shadow-2xl ring-1 ring-slate-800/80">
            <div class="rounded-xl overflow-hidden bg-slate-900 border border-slate-800">
              <div class="bg-slate-800/80 px-4 py-2.5 flex items-center justify-between border-b border-slate-700/60 text-xs text-slate-400">
                <div class="flex items-center gap-2">
                  <span class="w-3 h-3 rounded-full bg-rose-500/80 inline-block"></span>
                  <span class="w-3 h-3 rounded-full bg-amber-500/80 inline-block"></span>
                  <span class="w-3 h-3 rounded-full bg-emerald-500/80 inline-block"></span>
                  <span class="ml-2 font-mono text-[11px] text-slate-300">app.xpertscrm.com/dashboard</span>
                </div>
                <span class="text-emerald-400 font-medium">● SAT FEL: Certificación Activa (INFILE)</span>
              </div>
              <div class="p-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                <div class="bg-slate-800/60 p-4 rounded-lg border border-slate-700/50">
                  <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Oportunidades en Curso</span>
                  <div class="mt-2 text-2xl font-bold text-white">Q 48,500.00</div>
                  <div class="mt-1 text-xs text-emerald-400">↑ 12 oportunidades con próxima acción</div>
                </div>
                <div class="bg-slate-800/60 p-4 rounded-lg border border-slate-700/50">
                  <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Cotizaciones Aceptadas</span>
                  <div class="mt-2 text-2xl font-bold text-blue-400">8 Cotizaciones</div>
                  <div class="mt-1 text-xs text-slate-400">Listas para facturación con 1 clic</div>
                </div>
                <div class="bg-slate-800/60 p-4 rounded-lg border border-slate-700/50">
                  <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Facturas DTE Emitidas (FEL)</span>
                  <div class="mt-2 text-2xl font-bold text-emerald-400">Q 112,450.00</div>
                  <div class="mt-1 text-xs text-slate-400">100% Certificadas con UUID SAT</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. Problemas que resuelve -->
      <section id="problemas" class="py-20 bg-white border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <h2 class="text-xs font-bold tracking-widest uppercase text-blue-600 mb-2">Dolores Comerciales Habituales</h2>
            <p class="text-3xl font-extrabold text-slate-900 tracking-tight">¿Por qué las pymes pierden ventas en Guatemala?</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div class="p-6 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 transition-all">
              <div class="w-10 h-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center font-bold text-lg mb-4">✕</div>
              <h3 class="text-lg font-bold text-slate-900 mb-2">Prospectos olvidados en chats</h3>
              <p class="text-sm text-slate-600 leading-relaxed">
                Mensajes de WhatsApp dispersos en los teléfonos personales de cada vendedor sin seguimiento institucional ni próxima acción agendada.
              </p>
            </div>

            <div class="p-6 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 transition-all">
              <div class="w-10 h-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center font-bold text-lg mb-4">✕</div>
              <h3 class="text-lg font-bold text-slate-900 mb-2">Cotizaciones desconectadas en Excel</h3>
              <p class="text-sm text-slate-600 leading-relaxed">
                Hojas de cálculo con versiones contradictorias, errores manuales de IVA y cotizaciones aceptadas que nadie sabe cuándo facturar.
              </p>
            </div>

            <div class="p-6 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 transition-all">
              <div class="w-10 h-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center font-bold text-lg mb-4">✕</div>
              <h3 class="text-lg font-bold text-slate-900 mb-2">Facturación FEL lenta y duplicada</h3>
              <p class="text-sm text-slate-600 leading-relaxed">
                Copiar y pegar manualmente los datos de la venta al portal del certificador para emitir la factura electrónica, perdiendo tiempo valioso.
              </p>
            </div>

            <div class="p-6 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 transition-all">
              <div class="w-10 h-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center font-bold text-lg mb-4">✕</div>
              <h3 class="text-lg font-bold text-slate-900 mb-2">Falta de visibilidad sobre cobros</h3>
              <p class="text-sm text-slate-600 leading-relaxed">
                Desconocimiento de saldos pendientes por cliente y falta de sincronización entre el equipo de ventas y el área contable.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- 4. Cómo funciona: El Recorrido Confiable -->
      <section id="como-funciona" class="py-20 bg-slate-50 border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <h2 class="text-xs font-bold tracking-widest uppercase text-blue-600 mb-2">Flujo Comercial de Extremo a Extremo</h2>
            <p class="text-3xl font-extrabold text-slate-900 tracking-tight">El recorrido completo de tu venta en un solo lugar</p>
            <p class="mt-4 text-slate-600">Diseñado específicamente para el ciclo de venta de empresas en Guatemala.</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-5 gap-4 relative">
            <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <span class="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">Paso 1</span>
              <h4 class="text-base font-bold text-slate-900 mt-3 mb-1">Prospecto</h4>
              <p class="text-xs text-slate-600">Captura desde WhatsApp, formulario web o importación masiva CSV con deduplicación por NIT o correo.</p>
            </div>

            <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <span class="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">Paso 2</span>
              <h4 class="text-base font-bold text-slate-900 mt-3 mb-1">Oportunidad</h4>
              <p class="text-xs text-slate-600">Embudo visual con etapas configurables, asignación a vendedor y alerta de oportunidades sin actividad.</p>
            </div>

            <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <span class="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">Paso 3</span>
              <h4 class="text-base font-bold text-slate-900 mt-3 mb-1">Cotización</h4>
              <p class="text-xs text-slate-600">Propuestas comerciales formales con cálculo automático de IVA 12%, moneda GTQ/USD y control de validez.</p>
            </div>

            <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-blue-400 ring-2 ring-blue-500/20">
              <span class="text-xs font-bold text-white bg-blue-600 px-2.5 py-1 rounded-md">Paso 4</span>
              <h4 class="text-base font-bold text-slate-900 mt-3 mb-1">Factura FEL</h4>
              <p class="text-xs text-slate-600">Conversión de cotización aceptada a factura electrónica certificada por la SAT vía INFILE en segundos.</p>
            </div>

            <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <span class="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">Paso 5</span>
              <h4 class="text-base font-bold text-slate-900 mt-3 mb-1">Cobro & Saldo</h4>
              <p class="text-xs text-slate-600">Registro de cobro, conciliación y estado de cuenta consolidado en la ficha única del cliente.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- 5. Capacidades Verificadas del Producto -->
      <section id="capacidades" class="py-20 bg-white border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <h2 class="text-xs font-bold tracking-widest uppercase text-blue-600 mb-2">Capacidades Reales y Verificadas</h2>
            <p class="text-3xl font-extrabold text-slate-900 tracking-tight">Construido para operar todos los días</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <div class="text-2xl mb-3">👥</div>
              <h3 class="text-lg font-bold text-slate-900 mb-2">Ficha Integral de Cliente</h3>
              <p class="text-sm text-slate-600 leading-relaxed">
                Contactos, oportunidades abiertas, historial de cotizaciones, documentos FEL emitidos y saldo pendiente en una sola vista centralizada.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <div class="text-2xl mb-3">📊</div>
              <h3 class="text-lg font-bold text-slate-900 mb-2">Embudos y Próxima Acción</h3>
              <p class="text-sm text-slate-600 leading-relaxed">
                Mueve prospectos por etapas comerciales, detecta oportunidades inactivas y asegura que ningún cliente quede sin seguimiento programado.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200 border-blue-200 bg-blue-50/20">
              <div class="text-2xl mb-3">🇬🇹</div>
              <h3 class="text-lg font-bold text-slate-900 mb-2">Facturación SAT FEL (INFILE)</h3>
              <p class="text-sm text-slate-600 leading-relaxed">
                Soporte oficial de Factura General (FACT 12% IVA), Pequeño Contribuyente (FPEQ), Factura Cambiaria (FCAM), Notas de Crédito y anulación legal con XML certificado.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <div class="text-2xl mb-3">💬</div>
              <h3 class="text-lg font-bold text-slate-900 mb-2">Mensajería y WhatsApp</h3>
              <p class="text-sm text-slate-600 leading-relaxed">
                Conexión de plantillas y seguimiento de conversaciones vinculadas al contacto para mantener el historial corporativo en la empresa.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <div class="text-2xl mb-3">🏢</div>
              <h3 class="text-lg font-bold text-slate-900 mb-2">Multi-Empresa & Multi-Sucursal</h3>
              <p class="text-sm text-slate-600 leading-relaxed">
                Aislamiento estricto de datos con permisos por sucursal y empresa. Cada negocio mantiene sus propias credenciales fiscales y usuarios.
              </p>
            </div>

            <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <div class="text-2xl mb-3">📁</div>
              <h3 class="text-lg font-bold text-slate-900 mb-2">Migración CSV con Validación</h3>
              <p class="text-sm text-slate-600 leading-relaxed">
                Importa tu base de clientes o prospectos desde Excel con mapeo dinámico de columnas, previsualización y deduplicación automática por NIT.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. Planes y Precios Transparentes -->
      <section id="planes" class="py-20 bg-slate-50 border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <h2 class="text-xs font-bold tracking-widest uppercase text-blue-600 mb-2">Inversión Clara en Quetzales</h2>
            <p class="text-3xl font-extrabold text-slate-900 tracking-tight">Planes diseñados para crecer con tu empresa</p>
            <p class="mt-4 text-slate-600">Precios transparentes en Quetzales. Sin costos ocultos de configuración.</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
            <!-- Starter -->
            <div class="bg-white p-8 rounded-2xl border border-slate-200 flex flex-col justify-between">
              <div>
                <h3 class="text-lg font-bold text-slate-900">Starter Comercial</h3>
                <p class="text-xs text-slate-500 mt-1">Para profesionales y microempresas que inician su orden comercial.</p>
                <div class="mt-6 mb-6">
                  <span class="text-4xl font-extrabold text-slate-900">Q 299</span>
                  <span class="text-slate-500 text-sm"> / mes</span>
                  <div class="text-[11px] text-emerald-600 font-medium mt-1">o Q 2,990 / año (2 meses gratis)</div>
                </div>
                <ul class="space-y-3 text-sm text-slate-600">
                  <li class="flex items-center gap-2">✓ Hasta 3 usuarios</li>
                  <li class="flex items-center gap-2">✓ 1 sucursal</li>
                  <li class="flex items-center gap-2">✓ Clientes y prospectos ilimitados</li>
                  <li class="flex items-center gap-2">✓ Registro de actividades y tareas</li>
                  <li class="flex items-center gap-2">✓ Importador CSV de clientes</li>
                </ul>
              </div>
              <a href="#demo-form" class="mt-8 block w-full py-3 text-center text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all">
                Solicitar Demostración
              </a>
            </div>

            <!-- Profesional (Popular) -->
            <div class="bg-white p-8 rounded-2xl border-2 border-blue-600 shadow-xl relative flex flex-col justify-between">
              <span class="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                Más Popular
              </span>
              <div>
                <h3 class="text-lg font-bold text-slate-900">Profesional Pyme</h3>
                <p class="text-xs text-slate-500 mt-1">Para equipos comerciales que gestionan embudos y cotizaciones formales.</p>
                <div class="mt-6 mb-6">
                  <span class="text-4xl font-extrabold text-slate-900">Q 699</span>
                  <span class="text-slate-500 text-sm"> / mes</span>
                  <div class="text-[11px] text-emerald-600 font-medium mt-1">o Q 6,990 / año (2 meses gratis)</div>
                </div>
                <ul class="space-y-3 text-sm text-slate-600">
                  <li class="flex items-center gap-2">✓ Hasta 10 usuarios</li>
                  <li class="flex items-center gap-2">✓ Hasta 3 sucursales</li>
                  <li class="flex items-center gap-2 font-semibold text-slate-900">✓ Embudos Kanban de oportunidades</li>
                  <li class="flex items-center gap-2 font-semibold text-slate-900">✓ Generador de Cotizaciones formales</li>
                  <li class="flex items-center gap-2">✓ Exportación e importación masiva</li>
                  <li class="flex items-center gap-2">✓ Dashboard ejecutivo de ventas</li>
                </ul>
              </div>
              <a href="#demo-form" class="mt-8 block w-full py-3 text-center text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-500/20 transition-all">
                Probar Plan Profesional
              </a>
            </div>

            <!-- Enterprise -->
            <div class="bg-white p-8 rounded-2xl border border-slate-200 flex flex-col justify-between">
              <div>
                <h3 class="text-lg font-bold text-slate-900">Enterprise Corporativo</h3>
                <p class="text-xs text-slate-500 mt-1">Para empresas consolidadas que requieren Facturación FEL y multi-sucursal.</p>
                <div class="mt-6 mb-6">
                  <span class="text-4xl font-extrabold text-slate-900">Q 1,499</span>
                  <span class="text-slate-500 text-sm"> / mes</span>
                  <div class="text-[11px] text-emerald-600 font-medium mt-1">o Q 14,990 / año</div>
                </div>
                <ul class="space-y-3 text-sm text-slate-600">
                  <li class="flex items-center gap-2 font-semibold text-slate-900">✓ Usuarios ilimitados</li>
                  <li class="flex items-center gap-2">✓ Hasta 10 sucursales</li>
                  <li class="flex items-center gap-2 font-semibold text-blue-700">✓ Facturación Electrónica FEL (SAT/INFILE)</li>
                  <li class="flex items-center gap-2">✓ Conexión oficial de WhatsApp</li>
                  <li class="flex items-center gap-2">✓ Control de cobros y saldos</li>
                  <li class="flex items-center gap-2">✓ Soporte técnico prioritario</li>
                </ul>
              </div>
              <a href="#demo-form" class="mt-8 block w-full py-3 text-center text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all">
                Solicitar Demostración
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- 7. Preguntas Frecuentes (FAQ) -->
      <section id="faq" class="py-20 bg-white border-b border-slate-200">
        <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center mb-16">
            <h2 class="text-xs font-bold tracking-widest uppercase text-blue-600 mb-2">Respuestas Claras</h2>
            <p class="text-3xl font-extrabold text-slate-900 tracking-tight">Preguntas frecuentes</p>
          </div>

          <div class="space-y-4">
            <div *ngFor="let item of faqs; let i = index" class="border border-slate-200 rounded-xl overflow-hidden">
              <button (click)="toggleFaq(i)" class="w-full px-6 py-4 text-left font-bold text-slate-900 bg-slate-50 hover:bg-slate-100 flex items-center justify-between transition-colors">
                <span>{{ item.question }}</span>
                <span class="text-blue-600 text-lg">{{ item.open ? '−' : '+' }}</span>
              </button>
              <div *ngIf="item.open" class="p-6 text-sm text-slate-600 leading-relaxed bg-white border-t border-slate-100">
                {{ item.answer }}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 8. Formulario de Conversión (Solicitar Demostración) -->
      <section id="demo-form" class="py-20 bg-gradient-to-b from-slate-50 to-blue-50 border-b border-slate-200">
        <div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center mb-10">
            <span class="px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100 rounded-full">Paso Siguiente</span>
            <h2 class="text-3xl font-extrabold text-slate-900 tracking-tight mt-3">Solicita una demostración en vivo</h2>
            <p class="mt-2 text-sm text-slate-600">Conoce el sistema con datos de tu sector y resuelve tus dudas comerciales y fiscales.</p>
          </div>

          <!-- Alert de Éxito -->
          <div *ngIf="submittedSuccessfully" class="mb-6 p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
            <div class="flex items-center gap-3">
              <span class="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold">✓</span>
              <div>
                <h4 class="font-bold text-base">¡Solicitud recibida exitosamente!</h4>
                <p class="text-xs text-emerald-700 mt-1">{{ successMessage }}</p>
              </div>
            </div>
          </div>

          <!-- Alert de Error -->
          <div *ngIf="errorMessage" class="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {{ errorMessage }}
          </div>

          <form [formGroup]="demoForm" (ngSubmit)="onSubmit()" class="bg-white p-8 rounded-2xl border border-slate-200 shadow-xl space-y-5">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Nombre y apellido *</label>
              <input type="text" formControlName="name" placeholder="Ej. Juan Pérez" class="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-sm outline-none transition-all" />
              <div *ngIf="demoForm.get('name')?.invalid && demoForm.get('name')?.touched" class="text-xs text-rose-600 mt-1">Ingresa tu nombre completo.</div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Nombre de la empresa *</label>
                <input type="text" formControlName="company_name" placeholder="Ej. Distribuidora Central" class="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-sm outline-none transition-all" />
                <div *ngIf="demoForm.get('company_name')?.invalid && demoForm.get('company_name')?.touched" class="text-xs text-rose-600 mt-1">El nombre de la empresa es obligatorio.</div>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Teléfono / WhatsApp *</label>
                <input type="text" formControlName="phone" placeholder="Ej. +502 5555-1234" class="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-sm outline-none transition-all" />
                <div *ngIf="demoForm.get('phone')?.invalid && demoForm.get('phone')?.touched" class="text-xs text-rose-600 mt-1">Ingresa un número de contacto válido.</div>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Correo electrónico corporativo *</label>
                <input type="email" formControlName="email" placeholder="juan@empresa.com" class="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-sm outline-none transition-all" />
                <div *ngIf="demoForm.get('email')?.invalid && demoForm.get('email')?.touched" class="text-xs text-rose-600 mt-1">Ingresa un correo electrónico válido.</div>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Número de colaboradores</label>
                <select formControlName="employees_range" class="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-sm outline-none bg-white transition-all">
                  <option value="1-5">1 a 5 colaboradores</option>
                  <option value="6-20">6 a 20 colaboradores</option>
                  <option value="21-50">21 a 50 colaboradores</option>
                  <option value="50+">Más de 50 colaboradores</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">¿Qué te gustaría ver en la demostración? (Opcional)</label>
              <textarea formControlName="notes" rows="3" placeholder="Ej. Facturación FEL, importación de clientes desde Excel, control de vendedores..." class="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-sm outline-none transition-all"></textarea>
            </div>

            <button type="submit" [disabled]="demoForm.invalid || isSubmitting" class="w-full py-4 text-base font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 rounded-xl shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2">
              <span *ngIf="isSubmitting" class="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span>
              <span>{{ isSubmitting ? 'Enviando solicitud...' : 'Enviar Solicitud de Demostración' }}</span>
            </button>
            <p class="text-[11px] text-center text-slate-500">Tus datos están protegidos y nunca serán compartidos con terceros.</p>
          </form>
        </div>
      </section>

      <!-- 9. Pie de Página / Footer -->
      <footer class="bg-slate-900 text-slate-400 py-12 text-sm">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-lg bg-blue-600 text-white font-black flex items-center justify-center text-sm">X</div>
            <span class="text-white font-bold">XPERTS CRM</span>
            <span class="text-xs text-slate-500">| Plataforma Comercial para Guatemala</span>
          </div>

          <div class="flex items-center gap-6 text-xs">
            <a routerLink="/login" class="hover:text-white transition-colors">Ingreso al CRM</a>
            <a href="#demo-form" class="hover:text-white transition-colors">Solicitar Demo</a>
            <span class="text-slate-600">soporte&#64;xpertscrm.com</span>
          </div>

          <div class="text-xs text-slate-500">
            &copy; 2026 XPERTS CRM. Todos los derechos reservados.
          </div>
        </div>
      </footer>
    </div>
  `,
})
export class LandingComponent {
  private readonly fb = inject(FormBuilder);
  private readonly landingService = inject(PublicLandingService);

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
