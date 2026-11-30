# P01: acceso administrativo y sesión

Vistas: V01 (`/ingresar`) y V02 (`/verificar-codigo`). Infraestructura compartida: sesión, guards, refresh, logout y reautenticación.

## Operaciones cubiertas

| Operación | Consumidor | Estado | Evidencia |
| --- | --- | --- | --- |
| `POST /admin/auth/challenges` | V01 (`LoginPage`) | IMPLEMENTADA | `access-flow.test.tsx` (servidor simulado) |
| `POST /admin/auth/challenges/{challengeId}/resend` | V02 (`VerifyCodePage`) | IMPLEMENTADA | `access-flow.test.tsx` (servidor simulado) |
| `POST /admin/auth/challenges/{challengeId}/verify` | V02 (`VerifyCodePage`) | IMPLEMENTADA | `access-flow.test.tsx` (servidor simulado) |
| `POST /admin/auth/refresh` | `SessionManager` (arranque, renovación programada, 401) | IMPLEMENTADA | `session-manager.test.ts` (servidor simulado) |
| `POST /admin/auth/logout` | `AppShell` mediante `SessionManager.logout` | IMPLEMENTADA | `session-manager.test.ts`, `access-flow.test.tsx` |
| `GET /admin/me` | `SessionManager.revalidate` (regreso desde caché del navegador) | IMPLEMENTADA | `access-flow.test.tsx` |
| `POST /auth/reauthentications` | `ReauthProvider` y `useReauth` | IMPLEMENTADA | `reauth.test.tsx` |

Ninguna operación está INTEGRADA: no se ejecutó ningún flujo contra un backend real de prueba ni en un navegador real. Ver D05 en [08-dependencias-abiertas.md](08-dependencias-abiertas.md).

## Diseño de la sesión

- El access token vive únicamente en la memoria de `SessionManager`. No hay lectura ni escritura en `localStorage`, `sessionStorage`, URL, logs ni analítica (hay una prueba que lo comprueba para el almacenamiento).
- La cookie de refresh es HttpOnly y no se lee desde JavaScript. Refresh y logout envían `credentials: 'include'`, `X-CSRF-Guard: 1` y una `Idempotency-Key`. La verificación del código también incluye credenciales para que el navegador acepte la cookie.
- Al cargar o recargar la aplicación `RequireAuth` y `PublicOnly` piden la sesión con la cookie. Un 401 deja la sesión anónima. Un 403 (por ejemplo `CSRF_REJECTED`) o un fallo de red se muestran como error y no como sesión cerrada, para no ocultar un problema de origen o de topología.
- Renovaciones concurrentes comparten una sola petición dentro de la pestaña. Entre pestañas se serializan con Web Locks cuando el navegador lo ofrece. Si se pierde la respuesta de un refresh, el siguiente intento reutiliza la misma `Idempotency-Key`, como exige el contrato.
- El acceso se renueva antes de que venza (60 segundos antes, o a la mitad si dura menos de dos minutos).
- Un 401 en una operación con Bearer provoca una renovación y un único reintento con la misma `Idempotency-Key`. Si la renovación falla se limpia la sesión, la caché de consultas y el desafío en curso, y V01 muestra el motivo.
- Cerrar sesión elimina siempre los datos locales. Si el servidor no confirma el cierre, V01 lo advierte. Otras pestañas se cierran por `BroadcastChannel`.
- Un cambio de administrador (otra pestaña inicia sesión con otra cuenta) limpia la caché antes de mostrar datos.
- Al volver a una página desde la caché del navegador (`pageshow` persistido) se revalida con `GET /admin/me`.
- Tras cerrar sesión, una ruta protegida redirige a V01 sin recordar la ruta; tras una expiración sí se recuerda (solo ruta interna validada).

## V01 y V02

- El error de credenciales es genérico y no reproduce el detalle del servidor.
- La contraseña solo existe en el formulario; se vacía al avanzar.
- El desafío se guarda en memoria. No viaja en la URL ni en el estado del router. Recargar V02 obliga a volver a V01, porque el contrato no ofrece consultar un desafío existente.
- Los plazos de reenvío y vencimiento se calculan con el reloj del servidor (cabecera `Date` de la respuesta), no con el del equipo.
- Cada intención tiene su `Idempotency-Key`: se conserva ante pérdida de conexión y se renueva al editar el formulario o recibir una respuesta definitiva.

## Reautenticación

`useReauth().runWithReauth(operación)` ejecuta la operación; si el servidor responde `REAUTHENTICATION_REQUIRED` abre un diálogo modal que pide la contraseña, llama a `POST /auth/reauthentications` y reintenta una vez. Quien llama debe pasar siempre la misma `Idempotency-Key` a ambos intentos. El texto del diálogo aclara que no sustituye la verificación de identidad del titular de un expediente. Al cerrar se devuelve el foco al elemento que lo abrió.

## Permisos

El contrato no devuelve permisos en la identidad (D01). El menú no puede filtrarse por permiso todavía. El servidor sigue siendo la autoridad y los 403 se muestran con `ErrorNotice`.

## Comprobación manual con backend de prueba

1. Levantar el backend de prueba con `ADMIN_PANEL_ORIGINS` que incluya el origen del panel, y una cuenta administrativa desechable.
2. `DEV_PROXY_TARGET=<url del backend> npm run dev` y abrir el panel por HTTPS o `localhost` (la cookie es `Secure`).
3. Recorrer: credenciales inválidas, código incorrecto, código vencido, reenvío, inicio correcto, recarga (debe conservar la sesión), cierre de sesión y retroceso del historial, expiración de sesión.
4. Verificar en las herramientas del navegador que la cookie `criterika_admin_refresh` es HttpOnly, Secure, SameSite=Strict y Path=/api/v1/admin/auth, y que ninguna clave de almacenamiento contiene tokens.
