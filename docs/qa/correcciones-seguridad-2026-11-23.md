# Correcciones de seguridad — 23 de noviembre de 2026

## Implementación

- Todas las rutas con membresía de empresa comprueban permisos por acción. No se otorgan privilegios por ser miembro. El rol global de sistema `admin`, asignado a una membresía concreta, administra esa empresa; las rutas de plataforma conservan su control separado de superadministrador.
- Los roles pertenecientes a otra empresa no conceden permisos, incluso con un pivot mal asignado. La ficha integral del cliente filtra oportunidades, actividades, cotizaciones, facturas y totales según permisos.
- Las plantillas pasan por parser DOM con lista permitida de etiquetas, atributos, protocolos y propiedades CSS. Se escapan variables y se sanea también el resultado interpolado, incluidas plantillas antiguas. Texto plano y asuntos conservan su interpolación de texto.
- Angular vuelve a sanitizar el HTML normalmente: se eliminó `bypassSecurityTrustHtml`. Los formatos activos y estilos no admitidos se descartan deliberadamente. El preview puede simplificar estilos de correo por las restricciones de Angular.
- Webhooks: HMAC-SHA256 sobre bytes originales antes de persistir o despachar; solo el JSON firmado es autoritativo. Query y `X-Tenant-ID` no determinan contenido o empresa. Índice único proveedor/cuerpo y transacción para entregas idénticas concurrentes. Los logs nuevos guardan huella, no payload personal completo.
- Webhooks limitados a 256 KiB y 60 solicitudes/minuto/IP. La aplicación lee el cuerpo antes de medirlo: limitar también en el proxy para impedir cargas grandes antes de PHP.
- Widgets: empresa y widget activos, sesión activa con menos de 24 horas de inactividad, origen permitido cuando hay dominios configurados y cuota compartida de 120 operaciones/minuto/widget además del límite IP. El script reinicia una sesión vencida sin recuperar su historial. Origin es una señal, no autenticación: puede falsificarse fuera del navegador.
- CSV: se neutralizan prefijos de fórmula en campos de texto exportados. Se conserva el valor precedido por apóstrofo, visible en herramientas que no lo interpreten como marcador de texto.
- Tokens ficticios solo simulan conexión en local/pruebas; producción exige validación real. `is_superadmin` deja de ser asignable por llenado genérico de User.

## Permisos

| Área | Permiso |
|---|---|
| Clientes/leads | view, create, update, delete, export del recurso; conversión usa crm.leads.convert |
| Importaciones | create del recurso, incluida previsualización |
| Oportunidades | crm.opportunities.view / manage |
| Cotizaciones | view, create, update, delete; enviar/aceptar/rechazar usan manage |
| Pipelines / actividades | crm.pipelines.view para listar; crm.activities.manage |
| Configuración, branding, widgets, plantillas | tenant.settings.view / update |
| Planes, módulos y conexiones | tenant.settings.update |
| Configuración fiscal | tenant.settings.update |
| Documentos fiscales | fiscal.fel.view / emit |
| Inventario | inventory.products.view / manage o inventory.stock.adjust |
| Dashboard | reports.view |
| Finanzas, RR. HH., clínica y otros módulos | view / manage de cada área |

PermissionSeeder incluye los códigos nuevos. Los roles estándar de ventas/gerente incluyen lectura de pipelines y gestión de cotizaciones sin conceder administración de suscripciones o nóminas. No se elevan automáticamente cuentas existentes sin rol.

## Activación en otro entorno

1. Respaldar y revisar asignaciones de roles antes del despliegue. Las cuentas que antes funcionaban solo por membresía necesitan permisos explícitos. No resolver un 403 otorgando administración indiscriminada.
2. Ejecutar `php artisan migrate` para añadir event_key nullable/único conservando registros anteriores. No se ejecutó contra una base operativa durante esta tarea.
3. Ejecutar `php artisan db:seed --class=PermissionSeeder`. Revisar RoleSeeder antes de ejecutarlo: usa sync y puede reemplazar personalizaciones de roles estándar. Asignar nuevos permisos explícitamente donde corresponda.
4. Configurar META_APP_SECRET y/o N8N_WEBHOOK_SECRET en el gestor de secretos y reconstruir caché de configuración según el despliegue. .env.example contiene solo nombres vacíos; no almacenar secretos en Git.
5. Meta: cabecera X-Hub-Signature-256 con valor `sha256=<HMAC-SHA256 hexadecimal del cuerpo exacto>`. n8n debe enviar la misma construcción en X-Signature. No firmar una serialización distinta de la enviada.
6. Ingreso habilitado para meta_whatsapp, meta_instagram, meta_messenger y n8n_webhooks. Otros proveedores devuelven 404 hasta implementar su protocolo de firma específico. No se asume que Stripe o Resend utilicen este HMAC genérico. No se eliminan sus conexiones salientes existentes.
7. Sin secreto: 503; firma inválida: 401; tamaño excesivo: 413; contenido no JSON: 415; repetición exacta: estado duplicate sin repetir efectos.

Los conectores conservan su procesamiento funcional previo. Autenticar el ingreso no implementa recepción comercial completa ni certificación de pagos. Antes de ampliar procesamiento, resolver la empresa desde identificadores configurados y comprobar idempotencia por ID de evento de cada proveedor; la huella actual deduplica cuerpos idénticos.

## Verificación y límites

Resultado final: `php artisan test --compact`: 177 pruebas aprobadas, 1001 aserciones. `npm.cmd test -- --watch=false`: 2 pruebas aprobadas en 2 archivos, ejecutadas fuera del sandbox porque dentro fallaba la lectura de archivos del compilador. `npm.cmd run build`: correcto, con advertencia de presupuesto inicial (1,09 MB frente a 750 kB). `git diff --check`: correcto. Laravel Pint aplicado a los archivos de aplicación modificados y pruebas nuevas.

SecurityRemediationTest cubre miembros sin permisos, lectura sin escritura/exportación, aislamiento, roles cruzados, ventas autorizadas, filtrado fiscal, HTML/URLs/CSS peligrosos, firmas ausentes/alteradas, cuerpo original, query no firmado, duplicados, secretos ausentes, límites, widgets/sesiones, CSV, credenciales ficticias y asignación de superadministrador.

Las pruebas funcionales anteriores usan createAuthorizedMembership para declarar administradores en sus fixtures. No se desactiva el middleware ni se introduce bypass por entorno de pruebas. Los casos nuevos de denegación crean membresías sin ese helper.

La prueba del componente Angular introduce HTML inseguro en datos del API y comprueba el DOM renderizado del componente real.

No se ejecutaron PHPStan/Playwright ni carga P95: no están configurados. El chequeo de estilo PHP se aplica a los archivos de aplicación modificados y pruebas nuevas. Las pruebas automatizadas no equivalen a pentest externo ni validan todos los navegadores o programas de hojas de cálculo.

Pendientes separados: rediseño de sesión localStorage/HttpOnly, MFA, endurecimiento global de TenantScope sin contexto, revisión de infraestructura/SVG y auditoría de dependencias con conectividad. No se afirma que estos riesgos pendientes hayan quedado resueltos.
