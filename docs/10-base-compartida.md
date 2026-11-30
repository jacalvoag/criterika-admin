# Base compartida de módulos

Cambios previos a P02 en adelante, para que los consumidores se apoyen en una sola implementación.

## Tipos del contrato

`contracts/criterika_openapi_v1.yaml` es una copia del OpenAPI v1.0.2 (commit `b6bd8664bc9bf0d52ed5b084dec78ecabf5a3e85`). `npm run api:types` regenera `src/api/schema.d.ts` con `openapi-typescript` 7.13.0 (se ejecuta con `npx`, porque su dependencia par exige TypeScript 5). Los módulos importan los tipos con `Schema<'Nombre'>` desde `src/api/types.ts`. No se escriben DTO a mano ni se usa `any`.

Al cambiar el contrato: reemplazar el YAML, ejecutar `npm run api:types`, revisar la diferencia y la matriz de operaciones.

## Lectura y escritura

- `useAdminResource`: lectura de un recurso; devuelve datos y `ETag`.
- `useCursorList`: listas con cursor (`limit` 20 por defecto). No se filtra ni pagina en el navegador.
- `useAdminMutation`: una intención conserva su `Idempotency-Key` ante pérdida de conexión y errores inciertos; cambia al editar el contenido o tras una respuesta definitiva. Integra reautenticación (`runWithReauth`) e invalida consultas. Un 412 se expone como `conflict` y nunca se reintenta solo.
- `ifMatchFor(version)` produce `"v<versión>"`, el formato del ETag fuerte del contrato.

## Componentes

`DataTable`, `ResourceState`, `LoadMore`, `StatusBadge` (texto y símbolo, no solo color), `ConfirmDialog` (motivo de 10 a 500 caracteres cuando el contrato lo exige), `Drawer` (panel lateral modal), `Tabs` (teclado y roles ARIA), `ConflictNotice`, `SelectField`, `TextAreaField`, `useUnsavedChanges` con `UnsavedChangesDialog`.
