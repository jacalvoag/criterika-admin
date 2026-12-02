# Decisiones de P00

## Entorno

- Node 22 LTS (`.nvmrc`, `engines`). La referencia del equipo es 26.13.0; esta base se verificó con Node 22.23.5 y no usa APIs que dependan de una versión posterior. Confirmar con José si el CI debe fijarse a otra versión.
- Gestor de paquetes: npm con `package-lock.json` versionado.
- ESLint se mantiene en la serie 9 porque `eslint-plugin-jsx-a11y` aún no declara compatibilidad con ESLint 10.

## Bibliotecas

| Función | Elección | Motivo |
| --- | --- | --- |
| Build y servidor de desarrollo | Vite | Acordado. |
| Rutas | React Router (modo datos, `createBrowserRouter`) | Acordado. |
| Caché de consultas | TanStack Query | Una sola solución para lectura, invalidación al cambiar de administrador y estados loading/error. |
| Formularios | React Hook Form + Zod (`@hookform/resolvers`) | Validación de forma local y mapeo de errores por campo del servidor. |
| Pruebas | Vitest, Testing Library, MSW | MSW simula el servidor a nivel de red; es un mock identificado, no integración real. |
| Lint | ESLint, typescript-eslint, jsx-a11y, react-hooks | Accesibilidad estática desde el primer PR. |

No se añadió biblioteca de componentes ni de estado global: la sesión se resolverá con React context en P01.

## Configuración

- `VITE_API_BASE_URL` (pública): base de la API. Por defecto `/api/v1`, es decir, mismo origen mediante proxy inverso, como exige el contrato ("panel y API bajo el mismo sitio HTTPS").
- `DEV_PROXY_TARGET` (solo servidor de desarrollo, no se expone al navegador): destino del proxy de Vite para `/api/v1`. Por defecto `http://localhost:3000`.
- No existe ninguna variable con secretos. `.env` y `.env.*` están ignorados salvo `.env.example`.

## Cliente HTTP (`src/shared/http`)

- Un único punto de transporte (`apiRequest`). Ninguna vista llama a `fetch` directamente.
- Errores `application/problem+json` se convierten en `ApiError` (estado, código, detalle, `requestId`, errores por campo, `Retry-After`). Una conexión perdida produce `NetworkError`, marcado como incierto en escrituras.
- `Idempotency-Key` e `If-Match` los aporta quien llama. `useIntentKey` conserva la clave de una misma intención y solo genera otra al renovarla. Un reintento tras renovar el acceso reutiliza la clave.
- Operaciones con cookie de refresh (`auth: 'refresh-cookie'`): `credentials: 'include'` y `X-CSRF-Guard: 1`, sin Bearer. El resto usa `same-origin`.
- Un 401 con Bearer dispara una renovación (`AuthBridge`) y un único reintento. Si no hay renovación se notifica la pérdida de sesión. P01 aporta la implementación del puente.
- `FormData` no recibe `Content-Type` manual.
- Se usa `cache: 'no-store'` y `referrerPolicy: 'no-referrer'`.

## Interfaz

- Todos los colores residen en `src/styles/tokens.css`, con nombres genéricos.
- Shell con enlace para saltar al contenido, regiones `banner`, `nav` y `main`, foco en el contenido y anuncio del título tras cada navegación.
- El menú se construye desde `viewRegistry` y solo muestra vistas con estado distinto de `PENDIENTE`. En P00 ninguna vista está implementada, por lo que no hay menú ni páginas vacías presentadas como vistas.
- Pendiente de confirmar: versiones de mayor resolución del logotipo y el jaguar, propios del proyecto. El diseño visual sigue el Figma del panel.
