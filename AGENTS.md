# Instrucciones del proyecto

## Objetivo y responsabilidad

Implementar el panel administrativo web de Criterika con React, TypeScript, Vite y React Router. Claude se encarga de las 23 vistas y su integración. Leer los cinco documentos de `docs/` antes de comenzar; el contrato del backend es la fuente de los mensajes HTTP.

No implementar una segunda API, conectarse desde el navegador a PostgreSQL ni trasladar reglas de negocio del servidor al cliente. Si una capacidad no existe en el backend, documentar la dependencia con el endpoint esperado y evidencia; no simular que quedó integrada.

## Trabajo con Git

- Leer el estado y la rama antes de editar. Conservar trabajo ajeno.
- Crear una rama por módulo desde `develop`, por ejemplo `feat/admin-acceso`.
- Abrir los PR contra `develop`, con commits pequeños y lógicos.
- Usar la identidad de Git configurada; no inventar autores o firmas.
- Autorización de José del 30 de noviembre de 2026: Claude puede fusionar sus PR de este panel a `develop`, sin pedir una nueva autorización por cada PR, tras comprobar tipos, build, lint y pruebas relevantes y resolver fallos bloqueantes.
- Integrar primero #1 (P00); después actualizar y cambiar la base de #2 (P01) a `develop` y fusionarlo. Usar merge commit para conservar la historia de las ramas apiladas. Crear P02 desde el `develop` actualizado.
- Las dependencias documentadas pueden seguir abiertas sin frenar el desarrollo de módulos independientes; no convertir por ello IMPLEMENTADA en INTEGRADA o ACEPTADA.
- Esta autorización no incluye fusionar a `main`, habilitar auto-merge, desplegar ni modificar AWS, RDS o el backend.
- Evitar PR que implementen todo el panel de una vez. Cambios de base compartida deben preceder a sus consumidores.

## Arquitectura

- Organizar por funcionalidades y mantener componentes compartidos para formularios, tablas, paginación, medios y errores.
- Centralizar transporte, autenticación, configuración, errores e idempotencia. No llamar a fetch de forma dispersa sin una política común.
- DTO y tipos deben corresponder con el OpenAPI y la implementación revisada. No usar `any` para ocultar un contrato desconocido.
- La URL de API procede de configuración. No guardar credenciales de base, SMTP, AWS ni claves JWT en este repositorio.
- Las variables VITE_* son públicas: ninguna debe contener secretos.
- No añadir dependencias con la misma función sin necesidad; documentar las elecciones del primer PR.

## Sesión y seguridad

- Access token únicamente en memoria; refresh mediante cookie HttpOnly del backend. No guardar tokens en localStorage, sessionStorage, URL, logs o herramientas de analítica.
- Renovación y logout usan cookies, credentials incluido, Origin permitido y X-CSRF-Guard: 1. No leer la cookie HttpOnly desde JavaScript.
- La cookie actual es Secure, SameSite=Strict y limitada a /api/v1/admin/auth. Resolver el origen y la topología antes de dar por hecha la sesión en navegador.
- No desactivar CSRF ni ampliar CORS a todos los orígenes para hacer funcionar una prueba.
- Limpiar datos personales y cachés de la sesión al salir o cambiar de administrador.
- Aplicar visibilidad de acciones por permisos devueltos por el servidor; sus guards siguen siendo la autoridad.
- Pedir reautenticación real cuando el servidor la exija. Nunca enviar ni aceptar el token de rectificación del titular desde una actuación administrativa.

## Escrituras y concurrencia

- Respetar Idempotency-Key y If-Match exactamente donde lo exija cada operación.
- Un reintento de la misma intención conserva la clave y el cuerpo; una intención nueva genera otra. No regenerar claves en un bucle de reintentos.
- Ante 412, recargar y pedir revisión antes de reenviar; no sobrescribir automáticamente.
- Ante respuesta incierta, conservar la intención y consultar estado o recuperar la respuesta por el mecanismo contratado.
- Mostrar diferencias entre borrador y publicado, solicitud registrada y aviso recibido, eliminación encolada y eliminación completada.
- No autorizar acciones ni calcular elegibilidad con valores inventados o reglas duplicadas en el cliente.

## Interfaz y aceptación

- Español claro, navegación consistente, diseño de escritorio y tablet y objetivo de accesibilidad WCAG AA.
- Loading, vacío, error, validación, permiso denegado, sesión vencida y conflicto deben estar resueltos.
- HTML semántico, etiquetas visibles, teclado, foco y contraste. No comunicar estados solo con color.
- Mantener la identidad visual de Criterika siguiendo la estética del Figma del panel y usando los recursos propios del proyecto, incluido el jaguar. No inventar un logo.
- Los mocks se permiten en pruebas y desarrollo claramente identificados; no cuentan como integración real.
- Una ruta montada o una captura no demuestra una vista terminada.

## Validación y entrega

- Ejecutar comprobación de tipos, build, lint y pruebas relevantes de cada módulo.
- Incorporar pruebas de integración de navegador para autenticación, permisos y flujos críticos conforme avance la aplicación.
- Utilizar cuentas y bases de prueba; no ejecutar cancelaciones o publicaciones reales contra producción sin alcance específico.
- Informar resultados reales, comandos, fallos y limitaciones. Separar implementación, pruebas simuladas e integración real.
- Mantener la matriz y el informe de avance al día; no declarar el panel completo mientras haya acciones no integradas.
