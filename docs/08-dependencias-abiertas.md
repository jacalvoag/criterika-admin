# Dependencias abiertas

Contrato de referencia: OpenAPI v1.0.2, commit `b6bd8664bc9bf0d52ed5b084dec78ecabf5a3e85`. Comprobado el 30 de noviembre de 2026. No se verificaron cambios posteriores en `develop` del backend.

| ID | Dependencia | Evidencia | Efecto en el panel | Estado |
| --- | --- | --- | --- | --- |
| D01 | `GET /admin/me` y `AdminSession.administrador` devuelven solo `id`, `nombre` y `rol`. No hay lista de permisos (`ADMIN_MANAGE`, `ADMIN_PRIVACY`, `ADMIN_AUDIT_READ`). | Schemas `AdminIdentity` y `AdminSession` del contrato. | `AGENTS.md` exige ocultar acciones según permisos devueltos por el servidor. Sin ese dato el menú no puede filtrarse: el panel trata el permiso como desconocido, muestra las secciones y resuelve 403 en pantalla. El servidor sigue siendo la autoridad. | Abierta. Proponer a José añadir `permisos` a la identidad. |
| D02 | Topología de origen y cookie `SameSite=Strict`, `Secure`, `Path=/api/v1/admin/auth`. El bootstrap del backend no habilita CORS. | `docs/05-dependencias.md` sección 1. | La sesión por recarga (refresh por cookie) solo funciona con panel y API bajo el mismo origen y con el Origin del panel en `ADMIN_PANEL_ORIGINS`. | Abierta. Requiere acordar con José el hosting y el proxy. |
| D03 | Recursos de marca reales de la aplicación móvil y su licencia. | `AGENTS.md`, sección Interfaz. | Tokens neutros y sin logotipo. | Abierta. |
| D04 | Versión de Node de referencia (26.13.0) frente a la disponible en el entorno de desarrollo (22.23.5). | `docs/03-entregas.md`. | CI fijado a Node 22 mediante `.nvmrc`. | Abierta. |
