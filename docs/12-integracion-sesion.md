# Integración de sesión bajo el mismo origen

Estado: preparación. Ninguna vista se declara INTEGRADA hasta completar la lista de comprobación.

## Topología objetivo

- Panel en `https://criterika.duckdns.org/` y API en `https://criterika.duckdns.org/api/v1`.
- El panel usa `VITE_API_BASE_URL=/api/v1` (valor por defecto), por lo que todas las peticiones son del mismo origen y no se necesita CORS.
- El servidor debe devolver `index.html` para las rutas del panel que no sean `/api/v1` ni archivos estáticos (reescritura de aplicación de una sola página).
- En el backend, `ADMIN_PANEL_ORIGINS` debe contener únicamente `https://criterika.duckdns.org`. Este cambio de configuración queda fuera del alcance del repositorio del panel y de la autorización vigente.
- La cookie de renovación es `HttpOnly`, `Secure`, `SameSite=Strict` y `Path=/api/v1/admin/auth`; el panel nunca la lee ni guarda tokens en almacenamiento del navegador.

## Lista de comprobación en navegador (D05)

| Escenario | Resultado esperado | Evidencia |
| --- | --- | --- |
| Acceso con contraseña y código recibido por correo | Sesión iniciada; token solo en memoria | Pendiente |
| Recarga de la página | Sesión recuperada por la cookie sin pedir credenciales | Pendiente |
| Renovación al expirar el token | Una sola renovación aunque haya varias peticiones simultáneas | Pendiente |
| Varias pestañas | Una pestaña cerrada no deja a otra con sesión inconsistente | Pendiente |
| Cierre de sesión | Cookie eliminada y rutas protegidas inaccesibles | Pendiente |
| Reautenticación en operaciones sensibles | Diálogo de contraseña y reintento con la misma `Idempotency-Key` | Pendiente |
| Exportación de privacidad con archivos reales | Descarga JSON sin caché persistente ni enlace público | Pendiente |
| Publicación legal | Publicación con identidad reciente y evento en auditoría | Pendiente |
| Rectificación de correo y avisos desde el panel | Verificada en AWS; falta comprobarla desde el navegador | Pendiente |

## Limitaciones que se mantienen

- D06: recargar la pantalla del código reinicia el acceso; se documenta como limitación, sin endpoint nuevo.
- D01, D03, D04 y D07 siguen abiertas según `docs/08-dependencias-abiertas.md`.
