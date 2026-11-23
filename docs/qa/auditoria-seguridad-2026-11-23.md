# Auditoría de seguridad — 23 de noviembre de 2026

Actualización posterior: ver [correcciones implementadas y activación](correcciones-seguridad-2026-11-23.md). Este informe conserva el diagnóstico anterior a los cambios.

## Alcance y dictamen

Revisión del árbol actual de Laravel y Angular, con foco en autorización, multiempresa, plantillas HTML, webhooks, widgets, archivos y exportaciones. No se modificó código de aplicación ni se atacó un servicio desplegado. Las severidades son prioridades de remediación, no puntuaciones CVSS.

Se identificaron debilidades que pueden permitir abuso por usuarios autenticados y entradas públicas sin verificar. No hay evidencia en esta revisión de que el sistema haya sido comprometido. Tampoco puede garantizarse ausencia de otras vulnerabilidades.

## Verificación ejecutada

`php artisan test --compact --filter='SecurityHardeningAuditTest|PlatformAdminSecurityTest|TenantIsolationTest|AuthenticationTest'`: 17 pruebas aprobadas, 63 aserciones. Verifican escenarios existentes; no cubren todos los hallazgos siguientes.

`composer audit --locked --format=json` y `npm.cmd audit --omit=dev --json`: no completaron por falta de conexión a los registros; también hubo restricciones de escritura de caché. Estado de avisos de dependencias: desconocido. No debe interpretarse como ausencia de CVE.

Mejoras respecto al diagnóstico anterior: `/admin` ya requiere `platform.superadmin`; `EnsurePlatformSuperadmin` comprueba `isSuperadmin()`; el middleware de empresa ya limpia contexto con `finally` cuando se ejecuta `$next`. No se repiten esos problemas como vulnerabilidades sin corregir.

## S01 — Alta: permisos insuficientes por acción

Evidencia: `backend/routes/api.php`, `backend/app/Core/Middleware/EnsureTenantAccess.php`, `backend/app/Http/Controllers/Api/V1/Core/SubscriptionController.php`, `backend/app/Modules/HR/Controllers/HRController.php`, `backend/app/Providers/AppServiceProvider.php` y solicitudes revisadas que retornan `true` en `authorize()`.

La membresía activa y el módulo contratado dan acceso a operaciones revisadas sin comprobar permisos concretos. Cambiar o cancelar planes, exportar datos, gestionar plantillas y operar RR. HH. requieren restricciones adicionales. Ocultar botones no protege una API.

Consecuencia: una cuenta de empleado comprometida o un miembro sin atribuciones podría consultar información o ejecutar acciones reservadas dentro de su empresa. No se confirmó acceso a otras empresas por esta vía.

Corrección: policies/Gates por acción y empresa, denegación por defecto y separación de propietario, administrador, vendedor, finanzas y RR. HH. Aplicar controles también a lecturas sensibles y exportaciones. Validar permisos en cada solicitud, no solo al iniciar sesión.

Aceptación: miembros de solo lectura reciben 403 al modificar; vendedores no leen nóminas; solo roles autorizados administran suscripciones; cambiar de empresa recalcula permisos. Conservar 404 para recursos de otra empresa.

## S02 — Alta: cadena de inyección HTML y posible robo de sesión

Evidencia: `backend/app/Core/Services/TemplateEngineService.php`, métodos `interpolate`, `renderPreview`, `sanitizeHtml`; `frontend/src/app/features/templates/template-manager.component.ts:460`; `frontend/src/app/core/services/auth.service.ts`.

Las plantillas se filtran mediante expresiones regulares al guardarse, pero las variables se insertan después sin escape contextual. El resultado se entrega a `bypassSecurityTrustHtml`, desactivando la sanitización de Angular. La sanitización por regex no equivale a un parser HTML con lista permitida. La combinación constituye una ruta insegura de datos a DOM; no se ejecutó un exploit en navegador ni se confirmó una víctima adicional.

Impacto potencial: XSS al visualizar contenido controlado por un atacante. El token Bearer está en localStorage y sería accesible a JavaScript que logre ejecutarse en el origen de la aplicación. La posibilidad de afectar a otro usuario depende de qué datos persistidos controle y quién los visualice.

Corrección: retirar el bypass y usar la sanitización normal de Angular; para previews de correo con HTML complejo, evaluar iframe sandbox aislado sin permisos de scripts ni mismo origen. Usar sanitizador mantenido basado en parser y lista permitida. Escapar variables de texto y validar por separado variables URL, atributos y estilos; evitar interpolación genérica en cualquier contexto. Aplicar CSP al documento HTML servido por el frontend. Evaluar cookies HttpOnly/Secure con protección CSRF para la sesión de primera parte.

Aceptación: pruebas de atributos activos, URL peligrosas y variables HTML no ejecutan código ni navegan a destinos no permitidos. Comprobar en navegador además de pruebas unitarias. Una cookie HttpOnly reduce robo del token, pero no elimina el abuso de sesión por XSS.

## S03 — Alta: webhook público no autenticado y escritura antes de validación

Evidencia: ruta pública `/integrations/webhooks/{provider}`, `backend/app/Modules/Integrations/Services/IntegrationService.php::processWebhook`, `backend/app/Modules/Integrations/Connectors/WhatsAppConnector.php::handleWebhook`.

Se guarda el payload antes de verificar autenticidad. La firma se pasa al conector, pero el conector WhatsApp no la comprueba y devuelve procesado. Tampoco se observa throttle específico en esa ruta. Incluso proveedores desconocidos generan un registro.

Impacto confirmado por código: aceptación y almacenamiento de eventos no verificados. Riesgo de spam y crecimiento de tablas/logs. El conector actual no procesa mensajes reales; no se afirma que hoy estos eventos falsifiquen pagos o conversaciones.

Corrección: verificar firma contra bytes originales con secreto del proveedor y comparación segura antes de almacenar/procesar; rechazar proveedores desconocidos; resolver empresa desde identificadores configurados; deduplicar eventos; limitar tamaño en proxy y aplicación; establecer límites de tasa y retención. Las IP del proveedor, si se usan, son defensa adicional, no sustituto de la firma.

Aceptación: firma ausente o inválida rechazada sin persistir payload; proveedor desconocido rechazado; evento repetido no duplica efectos; evento de A nunca modifica B.

## S04 — Media: desactivación y límites del widget incompletos

Evidencia: `backend/app/Core/Services/WebWidgetService.php`: `getPublicConfig` comprueba `is_active`; `initSession` y `handleVisitorMessage` no lo hacen. `validateOrigin` acepta origen ausente y el envío no invoca esa validación. No se observa caducidad comprobada del token de sesión en estos métodos.

Impacto: conocer una clave pública del widget permite intentar crear sesiones o continuar mensajes aunque esté desactivado. El endpoint puede seguir creando mensajes y prospectos. No implica lectura de sesiones ajenas: el token aleatorio sigue siendo necesario para una sesión existente.

Corrección: comprobar widget activo, empresa habilitada, estado y expiración de sesión en cada operación; aplicar cuotas por widget/empresa/IP y protección contra automatización según abuso. Revocar sesiones al desactivar si esa es la política. Usar Origin como señal del navegador, nunca como autenticación: clientes externos pueden falsificarlo.

Aceptación: widget inactivo rechaza inicio y mensaje; token vencido/revocado no funciona; token de otro widget falla; límites impiden crecimiento ilimitado.

## S05 — Media: fórmulas en exportación CSV

Evidencia: `backend/app/Modules/Crm/Services/CrmCsvDataService.php::exportCustomers` y `exportLeads`, llamadas directas a `fputcsv` con campos editables.

Los campos no se neutralizan antes de exportarse. Un programa de hojas de cálculo puede interpretar valores que comiencen como fórmulas. Poner comillas CSV mediante `fputcsv` no convierte una celda en texto seguro. No se ejecutó un archivo malicioso.

Corrección: definir exportación segura de texto; preferir XLSX con tipo de celda texto explícito o neutralización CSV documentada y probada para los programas soportados. Tratar prefijos de fórmulas y caracteres de control sin romper datos legítimos como teléfonos internacionales.

Aceptación: datos no confiables se abren como texto en Excel/LibreOffice; no se ejecutan fórmulas ni conexiones externas. La vulnerabilidad se activa al abrir el archivo, no al descargarlo.

## S06 — Media: credenciales de demostración aceptadas fuera de pruebas

Evidencia: `WhatsAppConnector::testConnection`, condición `str_starts_with($token, 'mock_') || app()->environment('testing')`.

Un prefijo ficticio declara conexión válida sin exigir entorno local. Es falsificación del estado de integración, no una evasión de autenticación de Meta.

Corrección: habilitar simulación solo en entornos expresamente permitidos, con adaptador separado; producción debe exigir respuesta real. No devolver detalles internos de excepciones al usuario.

Aceptación: en producción una credencial ficticia no se marca conectada y no habilita un flujo con apariencia de éxito.

## Riesgos adicionales pendientes de validación

- **Scope sin contexto:** `TenantScope::apply` no filtra cuando falta contexto. No se demostró fuga en rutas protegidas. Rechazar consultas tenant sin contexto salvo operaciones globales explícitas; revisar jobs, widgets y relaciones. No endurecerlo sin adaptar las rutas públicas legítimas.
- **Archivos SVG:** hay límite de tamaño, validación MIME y rechazo por regex, lo cual aporta protección. Falta verificar frente a un parser SVG seguro y cómo se sirven/abren los activos. Preferir imágenes rasterizadas o sanitización estructural y origen separado. No se confirmó bypass.
- **Superadministrador en fillable:** `User` incluye `is_superadmin` en asignación masiva. No se encontró ruta pública que permita asignarlo; es riesgo latente. Retirarlo del llenado genérico y cambiarlo solo por un flujo de plataforma autorizado y auditado.
- **Cabeceras:** middleware API incluye nosniff y restricciones útiles, pero no CSP. Debe revisarse la respuesta real del documento Angular y la configuración del proxy; cabeceras del API no protegen automáticamente el frontend estático. No se inspeccionó el despliegue.
- **Validaciones exists globales:** por ejemplo `RecordPaymentRequest` consulta cuentas sin tenant, pero `FinanceService` vuelve a filtrar por empresa y usa lockForUpdate. No se reporta escritura cruzada confirmada en ese flujo. Hacer también tenant-aware la validación para reducir oráculos de existencia y mantener defensa en capas.

## Plan para reducir el riesgo de intrusión

1. Priorizar S01–S03 antes de exposición amplia: permisos mínimos, HTML seguro y webhooks autenticados.
2. Corregir widget, exportaciones y simulaciones. Añadir pruebas negativas por cada hallazgo, además de las existentes.
3. Revisar todas las rutas con una matriz rol × acción × empresa; cubrir lectura sensible, escrituras, exportaciones y administración.
4. Activar MFA para administradores y usuarios con datos sensibles; permitir revocar sesiones; alertar sobre accesos anómalos y cambios de privilegios. Verificar diseño contra documentación oficial antes de implementar.
5. Desplegar con HTTPS, debug desactivado, raíz web en `backend/public`, reglas que nieguen acceso a `.env`, `.git`, logs y respaldos; base de datos y Redis sin exposición pública, credenciales de mínimo privilegio. Estos son requisitos propuestos, no fallos de infraestructura comprobados.
6. Ejecutar auditoría de dependencias con conectividad, aplicar actualizaciones probadas y repetirla en CI. Incorporar análisis de secretos sin imprimir sus valores y verificar historial antes de asumir ausencia de filtraciones.
7. Limitar cuerpos, solicitudes costosas y concurrencia; usar WAF como defensa complementaria. Monitorizar errores, firmas inválidas, intentos de autorización y consumo por empresa sin guardar secretos ni PII innecesaria.
8. Respaldos cifrados, restauración probada y procedimiento de incidentes: revocar sesiones/credenciales comprometidas, preservar evidencias y reparar la causa. Un respaldo sin prueba de restauración no acredita recuperación.

## Referencias

- [OWASP: Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html): denegar por defecto y verificar autorización en cada solicitud.
- [Angular: Security](https://angular.dev/best-practices/security): riesgos de bypassSecurityTrust y defensa frente a XSS.
- [OWASP: File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html): controles por capas para archivos.

Este informe es una auditoría focalizada del código local. No incluye pentest externo, escaneo de infraestructura, prueba de explotación en navegador ni conclusión sobre incidentes pasados. Las mitigaciones propuestas requieren implementación y validación; el informe por sí mismo no las aplica.
