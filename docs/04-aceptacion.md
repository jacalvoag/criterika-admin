# Criterios de aceptación y registro de avance

## Estados del trabajo

| Estado | Evidencia mínima |
| --- | --- |
| PENDIENTE | Sin implementación verificable. Estado inicial de las 23 vistas. |
| EN_DESARROLLO | Rama o PR que identifica el alcance y sus pendientes. |
| IMPLEMENTADA | Interfaz y comportamiento local completos, tipos/build/lint y pruebas relevantes aprobados. Los mocks deben estar identificados. |
| INTEGRADA | Flujos ejecutados con backend real de prueba y respuestas/headers reales; registrar commit, entorno y resultado. |
| ACEPTADA | Flujo revisado por quien coordina el proyecto con criterios funcionales y UX cumplidos; no quedan dependencias que invaliden el recorrido. |

Ningún estado implica el siguiente automáticamente. Un endpoint existente en backend no hace INTEGRADA la vista del panel. Una prueba operativa del backend hecha desde Python tampoco demuestra integración de navegador.

## Requisitos comunes a las 23 vistas

- Ruta accesible mediante navegación y enlace directo; título y ubicación comprensibles.
- Solo acciones y datos permitidos por la sesión. Una ruta protegida también trata la pérdida de permisos mientras está abierta.
- Estados de carga, vacío, error y reintento explícitos. Evitar destellos de datos de otra sesión.
- Formularios que conservan datos ante errores recuperables y muestran validación por campo cuando el servidor la proporciona.
- Acciones en curso sin doble envío accidental; clave de intención estable para recuperación.
- Conflicto 412 con recarga/revisión; no sobrescribir datos ajenos en silencio.
- Diálogos accesibles, retorno de foco, nombres de botones claros y navegación por teclado.
- Fechas con zona horaria visible; enviar instantes según contrato y no recalcular plazos o elegibilidad con reglas propias.
- No filtrar datos personales, motivos privados, contraseñas o tokens en URL, logs, capturas o almacenamiento persistente del navegador.
- Datos simulados claramente separados de la aplicación integrada.

## Pruebas que aportan evidencia

| Área | Casos mínimos |
| --- | --- |
| Acceso | Credenciales inválidas; código incorrecto/vencido; reenvío; login correcto; refresh con cookie y CSRF reales; sesión vencida; logout y recarga. |
| Permisos | Menú/acción no disponibles sin permiso; acceso directo rechazado; 403 real; identidad reciente vencida y reautenticación correcta. |
| Escrituras | Éxito; cuerpo inválido; versión antigua; reintento de misma intención sin duplicar; desconexión con resultado incierto. |
| Contenido | Borrador incompleto; publicación; histórico conservado; estructura utilizada protegida; tablero generado distinto del aprobado o versión obsoleta. |
| Medios | Archivo permitido/rechazado; error de tamaño/formato/uso; carga real; referencia usada no eliminable; limpieza no presentada como instantánea. |
| Jugadores | Datos mínimos en listado; acceso personal auditado con motivo; ajustes autorizados y rechazo de cambios no permitidos. |
| Moderación | Crear/consultar/revocar sanción; estados temporales; resolución de revisión válida y conflicto. |
| Privacidad | Identidad no verificada; mensajes y avisos; ampliación válida/rechazada; resolución; ejecución pendiente; bloqueo; confirmación del titular fuera del panel; exportación y cierre. |
| Legal | Markdown tratado de forma segura; borrador guardado; publicación con identidad reciente; 503 por configuración cuando aplique; no crear aceptación en nombre del jugador. |
| Auditoría/mantenimiento | Filtros/cursor y acceso protegido; estado real; ausencia de botones para acciones no contratadas. |
| Navegador | Escritorio/tablet, teclado y foco; cookies en la topología elegida; recarga de rutas y limpieza de sesión/caché. |

Las pruebas unitarias usan mocks donde corresponde. Las pruebas de integración real deben identificarse como tales y usar datos desechables. Una suite con casos omitidos no se reporta como si esos casos hubieran aprobado.

## Registro por vista

Mantener en cada módulo o informe una fila con: ID, estado, rama/PR, commit, operaciones cubiertas, pruebas ejecutadas, entorno, dependencias, evidencia visual y fecha de aceptación.

La matriz de operaciones debe identificar consumidor y evidencia por operación. Para páginas con varias acciones, una consulta exitosa no acredita que sus escrituras estén integradas.

## Definición de terminado

Las 23 vistas, todos los consumidores de las 83 operaciones y los componentes transversales deben cumplir sus criterios. Deben estar documentadas y resueltas las dependencias de navegador que afecten los flujos. La aceptación no se sustituye por un porcentaje ni por capturas con contenido de ejemplo.
