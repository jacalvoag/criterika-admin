# Plan de entregas para Claude

## Forma de trabajar

Partir de `develop`, crear una rama por entrega y abrir PR contra `develop`. Antes de avanzar comprobar que la base compartida requerida está integrada. Mantener commits pequeños y PR revisables; si una entrega crece demasiado, dividirla por comportamiento sin dejar rutas que finjan funcionar.

José autorizó el 30 de noviembre de 2026 que Claude fusione sus PR de este repositorio a `develop` cuando tipos, build, lint y pruebas relevantes estén comprobados y no haya fallos bloqueantes. No se requiere repetir la autorización para cada PR. Integración inicial: #1 (P00), después actualizar/retargetear #2 (P01) a `develop` y fusionarlo; luego P02 desde `develop`. Conservar la historia mediante merge commit y no reescribir ramas compartidas.

La fusión en `develop` no equivale a aceptación operativa: D01, D02, D03 y D05 siguen abiertas hasta aportar su evidencia o decisión correspondiente. No inventar permisos, recursos de marca ni pruebas reales para cerrar esas dependencias. Se puede continuar con módulos independientes.

No fusionar a `main`, habilitar auto-merge, desplegar, modificar AWS, RDS o el backend con esta autorización. La publicación del panel y la configuración de AWS se coordinan por separado con José. No ejecutar fixtures contra la API desplegada.

## Secuencia

| Entrega | Rama sugerida | Vistas y alcance | Criterio de salida |
| --- | --- | --- | --- |
| P00 | feat/admin-base | React + TS + Vite + router, shell, estilos/tokens, configuración, tipos HTTP, errores, CI y base de pruebas. | Build, tipos y lint; navegación y layout accesibles; configuración documentada; no presentar páginas vacías como vistas completas. |
| P01 | feat/admin-acceso | V01–V02; sesión compartida, permisos, recuperación por refresh, logout, reautenticación, guards y limpieza de caché. | Login con código, recarga, refresh concurrente controlado, expiración y salida probados; cookies/Origin/CSRF comprobados en navegador. |
| P02 | feat/admin-dashboard | V03, identidad y dashboard real. | Consultas reales, permisos, loading/vacío/error; sin valores de ejemplo presentados como datos reales. |
| P03 | feat/admin-unidades | V04–V05 y componente de medios que corresponda. | Crear/editar unidad, versiones, orden permitido, publicación y acciones de estado; conflictos y estructura usada. |
| P04 | feat/admin-diccionario | V10–V11. | Búsqueda/cursor, alta/edición, publicación y estados; eliminación solo cuando el backend la permite. |
| P05 | feat/admin-niveles | V06–V07. | Niveles, composición, términos y revisiones; no confundir corrección de borrador con modificación de una revisión publicada. |
| P06 | feat/admin-actividades | V08–V09. | Editores por tipo y generación/aprobación de tablero, validación y conflictos. |
| P07 | feat/admin-cartas | V12–V13, componente compartido de medios completo. | Carta y tres evoluciones, imágenes requeridas, publicación y habilitación por etapa; subida y retirada de medios sin falsas URLs públicas. |
| P08 | feat/admin-jugadores | V14–V15. | Listado mínimo, expediente, datos personales auditados, movimientos y ajustes/correcciones con motivo e identidad reciente cuando corresponda. |
| P09 | feat/admin-moderacion | V16–V17. | Sanciones, detalle, revocación y revisión/resolución de inconsistencias; errores y fechas claros. |
| P10 | feat/admin-privacidad | V18–V19. | Bandeja/expediente, identidad, mensajes, ampliaciones, resolución, ejecución, avisos y exportación; conservar estados pendientes y límites del operador. |
| P11 | feat/admin-legal-auditoria | V20–V23. | Editor/vista previa legal segura, publicación, auditoría y estado de mantenimiento; solo acciones contratadas. |

P11 puede dividirse en legal y auditoría/mantenimiento. El identificador P05 de este plan significa niveles del frontend administrativo; no implica que exista o esté entregada una funcionalidad P5 de otro repositorio.

## Decisiones de P00

- Usar React para navegador; no crear un proyecto React Native o Expo.
- Elegir versiones compatibles y registrar lockfile. Documentar el Node utilizado, tomando como referencia del equipo 26.13.0; comprobar los requisitos actuales de las herramientas.
- Definir formato, lint, comprobación de tipos, build y comandos de pruebas en package.json.
- Elegir una solución coherente para formularios/validación y caché de consultas; evitar duplicar bibliotecas con la misma finalidad.
- Separar configuración del navegador de configuración de proxy/servidor. Incluir .env.example sin secretos y documentar la URL base y el mecanismo de integración elegido.
- No añadir servidor propio o BFF salvo una necesidad concreta revisada; el backend de negocio ya existe.
- Mantener layout y componentes base reutilizables, sin abstraer cada elemento antes de tener consumidores reales.

## Revisión por entrega

El PR debe explicar:
1. Problema y comportamiento implementado.
2. IDs de vistas y operaciones HTTP cubiertas.
3. Validaciones y pruebas ejecutadas, con comandos y resultados.
4. Evidencia visual de estados relevantes en escritorio y tablet, sin datos personales.
5. Dependencias, errores conocidos y capacidades todavía simuladas.
6. Pasos para probar con entorno desechable.

No incluir valores de contraseñas, tokens, correos reales de pruebas o información de titulares en capturas, fixtures públicos o logs del PR.

## Integración final

- Recorrer toda la matriz, no solo las rutas visibles del menú.
- Probar que los enlaces directos y la recarga de rutas funcionan con la configuración de hosting prevista.
- Comprobar cuentas con permisos distintos, pérdida de conexión, 401/403/409/412/422/428/429 y respuestas inciertas.
- Confirmar que el cierre de sesión impide volver a ver datos protegidos mediante el historial y que el cambio de administrador limpia datos anteriores.
- Registrar aceptación por flujo; no declarar cierre por haber pasado únicamente build o pruebas con mocks.
