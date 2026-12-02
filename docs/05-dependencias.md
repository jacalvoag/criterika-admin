# Dependencias y límites de integración

Fecha base: 30 de noviembre de 2026. Este documento separa el trabajo del panel de las capacidades y verificaciones del backend.

## Referencias obligatorias

- [Repositorio backend](https://github.com/jacalvoag/criterika-backend).
- [Contrato fijado para esta planificación](https://github.com/jacalvoag/criterika-backend/blob/b6bd8664bc9bf0d52ed5b084dec78ecabf5a3e85/docs/openapi/criterika_openapi_v1.yaml).
- [Documentación administrativa del backend](https://github.com/jacalvoag/criterika-backend/tree/b6bd8664bc9bf0d52ed5b084dec78ecabf5a3e85/docs/architecture).
- [Cookie administrativa](https://github.com/jacalvoag/criterika-backend/blob/b6bd8664bc9bf0d52ed5b084dec78ecabf5a3e85/src/modules/auth/admin-session-cookie.ts).
- [Comprobación de Origin y CSRF](https://github.com/jacalvoag/criterika-backend/blob/b6bd8664bc9bf0d52ed5b084dec78ecabf5a3e85/src/modules/auth/admin-browser-request.ts).

Al comenzar una entrega, comprobar los cambios de develop posteriores al commit de referencia y documentar diferencias de contrato. No asumir que un PR abierto de otro repositorio ya está desplegado.

## 1. Origen del navegador y cookies

El backend expone /api/v1. La cookie de refresh actual es HttpOnly, Secure, SameSite=Strict y Path=/api/v1/admin/auth. Refresh y logout exigen un Origin incluido en ADMIN_PANEL_ORIGINS y X-CSRF-Guard: 1.

El bootstrap revisado no habilita CORS mediante enableCors. Antes de cerrar P01, acordar con José la topología:

- Si panel y API comparten origen mediante proxy inverso, conservar el prefijo real /api/v1 y comprobar que el Origin del panel está permitido.
- Si tienen orígenes diferentes, hace falta configuración explícita de CORS con credenciales, headers permitidos/expuestos y una topología compatible con SameSite=Strict. Estar en dos subdominios no demuestra por sí solo que el navegador los considere same-site.
- Para desarrollo, documentar el proxy y HTTPS/cookies. No afirmar que un puerto localhost funciona por el solo hecho de responder HTTP.
- Origin permitido no equivale a CORS configurado. credentials incluido tampoco evita por sí solo una restricción SameSite.
- No cambiar a SameSite=None, eliminar Secure, desactivar CSRF o permitir todos los orígenes como solución automática.

Estos cambios de entorno o backend se proponen de forma concreta y separada; no se ejecutan sobre AWS durante la implementación del frontend.

## 2. Límites de autenticación y datos

Solo existen las cuentas administrativas predefinidas del backend; no crear registro público ni promoción desde jugador. Obtener identidad/permisos reales y respetar las capacidades específicas.

No transmitir claves JWT privadas al frontend. El cliente usa el access token emitido y la cookie gestionada por el servidor. No poner tokens en URL o almacenamiento persistente.

La verificación reciente del administrador y la acreditación de identidad del titular de un expediente son procesos diferentes; la UI debe explicarlo y ejecutar los endpoints correspondientes.

## 3. Privacidad y entrada de solicitudes

Los nueve endpoints administrativos de privacidad tramitan expedientes existentes. No incluyen un POST de alta de solicitud en /admin/privacy/requests.

El PR #114 del backend (centro de privacidad del jugador) estaba abierto al preparar este encargo. Confirmar su estado antes de depender de él. La admisión por operador es una dependencia distinta del panel: no sustituirla con INSERT SQL, una API falsa o acceso a credenciales de mantenimiento desde el navegador.

La confirmación del nuevo correo usa POST /privacy/email-confirmations y pertenece al titular. El administrador solicita la emisión, ve el estado y espera la confirmación; no introduce el token ni confirma por el titular.

El flujo privacy-cli continúa sin paridad de rectificación de correo ni avisos. Esto no elimina la implementación HTTP; registrar la limitación sin duplicar servicios en el frontend.

## 4. Cancelación y operaciones reservadas

La ejecución HTTP de cancelación encola y restringe; el resto se realiza mediante tareas y actuaciones de mantenimiento. Mostrar el progreso real, bloqueos y pasos pendientes.

Si se desea trasladar una actuación hoy reservada al operador al panel, debe acordarse y desarrollarse un endpoint específico con permisos y auditoría. No añadir botones que ejecuten shell, SQL o comandos AWS desde el navegador.

La vista de mantenimiento es de consulta según el contrato actual. No tiene endpoints para ejecutar purgas, restauraciones, gestionar roles SQL o confirmar proveedores.

## 5. Medios y exportación

El backend almacena medios privados. No asumir que el upload devuelve una URL pública; usar exactamente el identificador y los campos contratados. Si hace falta visualizar un binario y el contrato no permite recuperarlo de forma autorizada, documentar esa dependencia en lugar de construir una URL S3.

No inventar GET /admin/media o un listado global de cartas: no figuran en el contrato base.

La exportación de privacidad entrega JSON según la API. Mostrarlo como descarga privada y no como enlace permanente o PDF generado por el servidor. Queda pendiente la validación operativa de exportaciones con binarios reales de titulares en S3.

## 6. Estado conocido del backend

Confirmado en esta sesión de trabajo por las salidas de AWS y las pruebas con José:

- PR #118, #119 y #121 fusionados y desplegados con validate y deploy exitosos.
- Migraciones 0012, 0013 y 0014 aplicadas y sus objetos verificados en RDS.
- API saludable y servicios de API, registro, purga y Caddy activos.
- Rectificación real de correo por token, replay idempotente, expediente completado y sesiones revocadas.
- Avisos de mensaje, ampliación y resolución aceptados por SMTP y recibidos por el titular.
- Medios administrativos comprobados previamente en AWS.

No convierte estas vistas nuevas en integradas. El informe del backend conserva anotaciones anteriores sobre PR abiertos, correo y migraciones: no reutilizarlas como estado actual sin contrastarlas.

Pendientes de aceptación integral: cancelación completa en AWS, publicación legal operativa, exportación con binarios de titulares, comportamiento de navegador del nuevo panel y pruebas de instancias múltiples. La suite de restauración sigue pendiente de ejecución con pg_dump compatible; hay un fallo intermitente previo de consulta legal cuya causa no se investigó.

No introducir una migración nueva solo por el panel. La confirmación durable de correo de A9 ya está implementada en la evidencia de su paso de ejecución; no debe deducirse del correo actual de la cuenta.

## Nombre del administrador en auditoría

El panel consume `administradorNombre` en listado y detalle de auditoría. Requiere la ampliación de `AuditEvent` del backend: nombre y apellidos actuales del autor identificado por `administradorId`; no es el usuario que consulta ni una captura histórica. Si el backend anterior omite el campo o el nombre no está disponible, conserva el identificador como respaldo. Los demás tipos de actor mantienen su etiqueta. Publicar primero el backend y después el panel; no requiere migración SQL.

## Historial legal del jugador

V15 añade la pestaña Aceptaciones legales después de Datos personales. Requiere `POST /admin/players/{playerId}/legal-acceptance-accesses` y los DTO `AdminLegalAcceptance`/`AdminLegalAcceptances`. Desplegar primero el backend. No requiere migración SQL. El historial solicita motivo e identidad reciente; cada página registra acceso. Muestra la evidencia original por fecha descendente y abre documentos por sus IDs históricos. Las IP depuradas se indican como tales; no se inventan IP, versiones, navegador o dispositivo. La vista no almacena los resultados en caché de consultas/mutaciones ni en almacenamiento del navegador y los descarta al desmontarse la pestaña.

Verificación: pruebas locales con API simulada para presentación, paginación, errores, reautenticación, reintentos y limpieza; el backend tiene pruebas con PostgreSQL local desechable. La aceptación en navegador contra AWS sigue pendiente hasta desplegar ambos repositorios.
