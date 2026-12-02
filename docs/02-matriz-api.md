# Matriz de integración: 84 operaciones administrativas

Fuente: [OpenAPI v1.0.2 del backend](https://github.com/jacalvoag/criterika-backend/blob/b6bd8664bc9bf0d52ed5b084dec78ecabf5a3e85/docs/openapi/criterika_openapi_v1.yaml), commit `b6bd8664bc9bf0d52ed5b084dec78ecabf5a3e85`. Fecha de extracción: 30 de noviembre de 2026.

Las rutas son relativas a `/api/v1`. Las vistas V01–V23 se definen en [01-vistas.md](01-vistas.md). Una operación puede tener varios consumidores; no necesita una pantalla propia.

Esta matriz asigna trabajo: no afirma que estas operaciones ya estén integradas en este frontend. Los permisos reflejan `x-required-permission` del contrato; la sesión efectiva, los guards, la identidad reciente y el estado del recurso también condicionan cada acción.

## Inventario completo

| Método | Endpoint | Operación | Permiso del contrato | Consumidor |
| --- | --- | --- | --- | --- |
| POST | `/admin/auth/challenges` | Validar credenciales y enviar código administrativo | AUTH_ADMIN | V01 |
| POST | `/admin/auth/challenges/{challengeId}/resend` | Reenviar código administrativo | AUTH_ADMIN | V02 |
| POST | `/admin/auth/challenges/{challengeId}/verify` | Verificar código e iniciar sesión administrativa | AUTH_ADMIN | V02 |
| POST | `/admin/auth/refresh` | Renovar acceso administrativo | AUTH_ADMIN | Sesión compartida (V01–V23) |
| POST | `/admin/auth/logout` | Cerrar sesión administrativa y expirar cookie | AUTH_ADMIN | Sesión compartida (V01–V23) |
| GET | `/admin/me` | Consultar identidad administrativa actual | AUTH_ADMIN | V03 / sesión compartida |
| GET | `/admin/dashboard` | Consultar panel y avisos de revisión | ADMIN_MANAGE | V03 |
| GET | `/admin/units` | Consultar unidades administrativas | ADMIN_MANAGE | V04 |
| POST | `/admin/units` | Crear unidad al final como borrador | ADMIN_MANAGE | V04 |
| POST | `/admin/units/order` | Reordenar tramo de unidades todavía no utilizado | ADMIN_MANAGE | V04 |
| GET | `/admin/units/{unitId}` | Consultar unidad y bloqueo de estructura | ADMIN_MANAGE | V05 |
| PATCH | `/admin/units/{unitId}` | Corregir nombre y descripción de unidad | ADMIN_MANAGE | V05 |
| DELETE | `/admin/units/{unitId}` | Eliminar unidad borrador nunca utilizada | ADMIN_MANAGE | V05 |
| POST | `/admin/units/{unitId}/publish` | Publicar unidad completa | ADMIN_MANAGE | V05 |
| POST | `/admin/units/{unitId}/disable` | Deshabilitar unidad sin borrar progreso | ADMIN_MANAGE | V05 |
| POST | `/admin/units/{unitId}/enable` | Volver a habilitar unidad válida | ADMIN_MANAGE | V05 |
| GET | `/admin/units/{unitId}/levels` | Consultar niveles y orden de unidad | ADMIN_MANAGE | V06 |
| POST | `/admin/units/{unitId}/levels` | Añadir nivel borrador a unidad no utilizada | ADMIN_MANAGE | V06 |
| POST | `/admin/units/{unitId}/levels/order` | Reordenar niveles de unidad no utilizada | ADMIN_MANAGE | V06 |
| GET | `/admin/levels/{levelId}` | Consultar borrador y revisión publicada de nivel | ADMIN_MANAGE | V07 |
| PATCH | `/admin/levels/{levelId}` | Editar metadatos y términos del nivel | ADMIN_MANAGE | V07 |
| DELETE | `/admin/levels/{levelId}` | Eliminar nivel borrador de unidad no utilizada | ADMIN_MANAGE | V07 |
| POST | `/admin/levels/{levelId}/publish` | Publicar revisión completa del nivel | ADMIN_MANAGE | V07 |
| POST | `/admin/levels/{levelId}/disable` | Deshabilitar nuevos intentos del nivel | ADMIN_MANAGE | V07 |
| POST | `/admin/levels/{levelId}/enable` | Volver a habilitar nivel válido | ADMIN_MANAGE | V07 |
| GET | `/admin/levels/{levelId}/activities` | Consultar composición del borrador | ADMIN_MANAGE | V07 / V08 |
| POST | `/admin/levels/{levelId}/activities` | Añadir actividad al borrador del nivel | ADMIN_MANAGE | V07 / V08 |
| POST | `/admin/levels/{levelId}/activities/order` | Reordenar actividades del borrador | ADMIN_MANAGE | V07 / V08 |
| GET | `/admin/activities/{activityId}` | Consultar actividad con soluciones administrativas | ADMIN_MANAGE | V08 |
| PATCH | `/admin/activities/{activityId}` | Editar contenido o criterio de actividad | ADMIN_MANAGE | V08 |
| DELETE | `/admin/activities/{activityId}` | Retirar actividad del borrador del nivel | ADMIN_MANAGE | V08 |
| POST | `/admin/activities/{activityId}/board-generations` | Generar tablero válido para revisión | ADMIN_MANAGE | V09 |
| POST | `/admin/activities/{activityId}/board-approval` | Aprobar distribución generada | ADMIN_MANAGE | V09 |
| GET | `/admin/units/{unitId}/card` | Consultar carta y etapas de la unidad | ADMIN_MANAGE | V12 / V13 |
| PUT | `/admin/units/{unitId}/card` | Crear o editar borrador de carta de unidad | ADMIN_MANAGE | V12 / V13 |
| GET | `/admin/cards/{cardId}` | Consultar carta administrativa | ADMIN_MANAGE | V12 / V13 |
| POST | `/admin/cards/{cardId}/publish` | Publicar carta con cuatro imágenes distintas | ADMIN_MANAGE | V12 / V13 |
| POST | `/admin/cards/{cardId}/disable` | Deshabilitar adquisiciones nuevas de carta | ADMIN_MANAGE | V12 / V13 |
| POST | `/admin/cards/{cardId}/enable` | Volver a habilitar carta completa | ADMIN_MANAGE | V12 / V13 |
| POST | `/admin/cards/{cardId}/evolutions/{stage}/disable` | Deshabilitar compra de una evolución | ADMIN_MANAGE | V13 |
| POST | `/admin/cards/{cardId}/evolutions/{stage}/enable` | Volver a habilitar compra de una evolución | ADMIN_MANAGE | V13 |
| GET | `/admin/terms` | Buscar términos administrativos | ADMIN_MANAGE | V10 |
| POST | `/admin/terms` | Crear término borrador | ADMIN_MANAGE | V11 |
| GET | `/admin/terms/{termId}` | Consultar término administrativo | ADMIN_MANAGE | V11 |
| PATCH | `/admin/terms/{termId}` | Corregir borrador de término | ADMIN_MANAGE | V11 |
| DELETE | `/admin/terms/{termId}` | Eliminar término nunca publicado | ADMIN_MANAGE | V11 |
| POST | `/admin/terms/{termId}/publish` | Publicar término o corrección | ADMIN_MANAGE | V11 |
| POST | `/admin/terms/{termId}/disable` | Deshabilitar nuevos desbloqueos de término | ADMIN_MANAGE | V11 |
| POST | `/admin/terms/{termId}/enable` | Volver a habilitar término | ADMIN_MANAGE | V11 |
| POST | `/admin/media` | Cargar imagen privada para contenido | ADMIN_MANAGE | Medios compartidos (V05, V12, V13) |
| DELETE | `/admin/media/{mediaId}` | Eliminar medio no utilizado | ADMIN_MANAGE | Medios compartidos (V05, V12, V13) |
| GET | `/admin/players` | Buscar jugadores con datos mínimos | ADMIN_MANAGE | V14 |
| GET | `/admin/players/{playerId}` | Consultar estado, economía y progreso del jugador | ADMIN_MANAGE | V15 |
| POST | `/admin/players/{playerId}/personal-data-accesses` | Consultar datos personales con motivo auditado | ADMIN_MANAGE | V15 |
| POST | `/admin/players/{playerId}/legal-acceptance-accesses` | Consultar evidencia de aceptaciones legales con motivo y acceso auditado | ADMIN_MANAGE; identidad reciente | V15 |
| GET | `/admin/players/{playerId}/gem-movements` | Revisar movimientos de gemas de jugador | ADMIN_MANAGE | V15 |
| POST | `/admin/players/{playerId}/gem-adjustments` | Corregir saldo de gemas con justificación | ADMIN_MANAGE | V15 |
| POST | `/admin/players/{playerId}/xp-adjustments` | Corregir XP acumulada con justificación | ADMIN_MANAGE | V15 |
| POST | `/admin/players/{playerId}/life-adjustments` | Corregir vidas por incidencia comprobada | ADMIN_MANAGE | V15 |
| POST | `/admin/players/{playerId}/progress-corrections` | Restaurar progreso legítimo desde intento aprobado | ADMIN_MANAGE | V15 |
| GET | `/admin/players/{playerId}/sanctions` | Consultar historial de sanciones | ADMIN_MANAGE | V16 |
| POST | `/admin/players/{playerId}/sanctions` | Suspender o bloquear cuenta de jugador | ADMIN_MANAGE | V16 |
| GET | `/admin/sanctions/{sanctionId}` | Consultar sanción y vigencia | ADMIN_MANAGE | V16 |
| POST | `/admin/sanctions/{sanctionId}/revocations` | Levantar sanción con justificación | ADMIN_MANAGE | V16 |
| GET | `/admin/review-cases` | Consultar inconsistencias para revisión | ADMIN_MANAGE | V17 |
| GET | `/admin/review-cases/{caseId}` | Consultar caso de inconsistencia | ADMIN_MANAGE | V17 |
| POST | `/admin/review-cases/{caseId}/resolutions` | Registrar resolución de inconsistencia | ADMIN_MANAGE | V17 |
| GET | `/admin/privacy/requests` | Consultar bandeja de solicitudes de privacidad | ADMIN_PRIVACY | V18 |
| GET | `/admin/privacy/requests/{requestId}` | Consultar expediente de privacidad | ADMIN_PRIVACY | V19 |
| POST | `/admin/privacy/requests/{requestId}/identity-checks` | Registrar verificación de identidad o representación | ADMIN_PRIVACY | V19 |
| POST | `/admin/privacy/requests/{requestId}/messages` | Registrar requerimiento o aclaración del trámite | ADMIN_PRIVACY | V19 |
| POST | `/admin/privacy/requests/{requestId}/extensions` | Registrar ampliación justificada de plazo | ADMIN_PRIVACY | V19 |
| POST | `/admin/privacy/requests/{requestId}/resolutions` | Resolver solicitud con fundamento | ADMIN_PRIVACY | V19 |
| POST | `/admin/privacy/requests/{requestId}/executions` | Ejecutar resolución procedente o parcial, o cerrar una improcedente | ADMIN_PRIVACY | V19 |
| GET | `/admin/privacy/executions/{privacyExecutionId}` | Consultar ejecución y pasos de depuración pendientes | ADMIN_PRIVACY | V19 |
| GET | `/admin/privacy/requests/{requestId}/export` | Obtener reporte del titular para solicitud acreditada | ADMIN_PRIVACY | V19 |
| GET | `/admin/legal/documents` | Consultar borradores y versiones legales | ADMIN_MANAGE | V20 |
| POST | `/admin/legal/documents` | Crear nueva versión legal como borrador | ADMIN_MANAGE | V21 |
| GET | `/admin/legal/documents/{documentVersionId}` | Consultar versión legal administrativa | ADMIN_MANAGE | V21 |
| PUT | `/admin/legal/documents/{documentVersionId}` | Editar contenido de versión legal no publicada | ADMIN_MANAGE | V21 |
| POST | `/admin/legal/documents/{documentVersionId}/publish` | Publicar versión legal y sustituir la vigente | ADMIN_MANAGE | V21 |
| GET | `/admin/audit-events` | Consultar bitácora administrativa protegida | ADMIN_AUDIT_READ | V22 |
| GET | `/admin/audit-events/{auditEventId}` | Consultar evidencia de una acción | ADMIN_AUDIT_READ | V22 |
| GET | `/admin/maintenance/status` | Consultar salud de tareas y eliminaciones | ADMIN_AUDIT_READ | V23 |

## Operaciones transversales fuera del prefijo /admin

- `POST /auth/reauthentications`: confirmar identidad de la sesión actual cuando se exige; el backend admite sesión administrativa. No confundir con verificar identidad del titular de un expediente.
- `POST /privacy/email-confirmations`: flujo público del titular. Se documenta como dependencia, no como acción del administrador ni como una de las 84 operaciones.
- `GET /health`: comprobación técnica; no reemplaza el estado de tareas de mantenimiento ni demuestra el funcionamiento de cada módulo.

## Uso del contrato

Para cada operación, revisar schemas de entrada/salida, Content-Type, parámetros, headers, estados y problemas HTTP antes de construir el formulario. No asumir nombres de campos ni copiar directamente columnas de PostgreSQL.

Respetar paginación por cursor y las condiciones de `Idempotency-Key`, `If-Match` y reautenticación que exija esa operación. No todas las escrituras tienen las mismas precondiciones.

La carga de medios es multipart donde lo determine el contrato. No forzar Content-Type de JSON ni fabricar boundaries de multipart en el cliente.

Una respuesta de eliminación o ejecución puede registrar una intención y dejar trabajo pendiente. Mostrar el estado devuelto por el servicio y permitir consultar su evolución; nunca prometer borrado definitivo a partir del código HTTP por sí solo.

## Mantenimiento de la cobertura

Al implementar, registrar para cada operación componente consumidor, estado y prueba en el informe del módulo. Al cambiar el contrato, comparar las operaciones añadidas/eliminadas y revisar esta matriz antes de agregar rutas.

Criterio de cierre: 84 operaciones con consumidor y evidencia, además de los flujos transversales necesarios para una sesión funcional. Un componente compartido cuenta como consumidor válido; una fila en esta tabla no cuenta como implementación.
