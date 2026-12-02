# Alcance de las 23 vistas administrativas

Fecha base: 30 de noviembre de 2026. Las rutas siguientes son propuestas del frontend; no son endpoints nuevos del backend. El prefijo de API es /api/v1. Los identificadores V01–V23 permiten rastrear cobertura.

## Inventario

| ID | Vista | Ruta propuesta | Contenido y acciones | Permiso o acceso |
| --- | --- | --- | --- | --- |
| V01 | Inicio de sesión | /ingresar | Correo y contraseña; errores genéricos; iniciar desafío administrativo; sin registro público. | Público |
| V02 | Código administrativo | /verificar-codigo | Código recibido por correo, vencimiento, contador de reenvío y errores; crear sesión solo tras verificar. No poner desafío ni código en URL. | Desafío válido |
| V03 | Inicio y dashboard | /inicio | Identidad del administrador, permisos y estadísticas/avisos que devuelve el servidor; enlaces operativos. | Sesión; dashboard según ADMIN_MANAGE |
| V04 | Listado de unidades | /unidades | Listado, estados, creación y orden permitido. Paginar/filtrar solo según contrato; acceso al detalle y niveles. | ADMIN_MANAGE |
| V05 | Editor de unidad | /unidades/:unitId | Nombre, descripción, borrador/publicación, habilitar/deshabilitar y eliminación permitida; explicar bloqueos de estructura usada. | ADMIN_MANAGE |
| V06 | Niveles de una unidad | /unidades/:unitId/niveles | Listado, creación y reordenamiento del tramo permitido. | ADMIN_MANAGE |
| V07 | Editor de nivel | /niveles/:levelId | Metadatos, términos, borrador/revisión publicada y composición de actividades; publicar, habilitar/deshabilitar y eliminar cuando proceda. | ADMIN_MANAGE |
| V08 | Editor de actividad | /niveles/:levelId/actividades/nueva y /actividades/:activityId | Alta/edición del tipo y contenido contratados, soluciones administrativas, retirada del borrador y validación por tipo. | ADMIN_MANAGE |
| V09 | Revisión de tablero | /actividades/:activityId/tablero | Generar, inspeccionar distribución y soluciones, aprobar solo la generación vigente; conflictos de versión. | ADMIN_MANAGE |
| V10 | Diccionario | /diccionario | Búsqueda, listado, estado y entrada a alta/edición de términos. | ADMIN_MANAGE |
| V11 | Editor de término | /diccionario/nuevo y /diccionario/:termId | Crear/editar borrador, publicar correcciones, habilitar/deshabilitar y eliminar únicamente lo permitido. | ADMIN_MANAGE |
| V12 | Carta de unidad | /unidades/:unitId/carta | Crear/editar carta y sus referencias de medios; estado publicado/borrador, publicación y habilitación. Entrada desde unidades; no existe listado global de cartas en el contrato. | ADMIN_MANAGE |
| V13 | Evoluciones de carta | /cartas/:cardId/evoluciones | Tres etapas, edición como parte del borrador de carta y habilitar/deshabilitar compras por etapa. Conservar el resto del borrador al guardar. | ADMIN_MANAGE |
| V14 | Listado de jugadores | /jugadores | Búsqueda y paginación contratadas con datos mínimos; no descargar toda la base para filtrar en navegador. | ADMIN_MANAGE |
| V15 | Expediente del jugador | /jugadores/:playerId | Estado, economía, progreso y movimientos; pestaña de aceptaciones legales con versiones históricas, fecha/hora, IP y finalidades; acceso personal con motivo auditado, ajustes justificados de gemas/XP/vidas y corrección de progreso; enlace a sanciones. | ADMIN_MANAGE; identidad reciente donde corresponda |
| V16 | Sanciones de un jugador | /jugadores/:playerId/sanciones | Historial, detalle en panel lateral, crear sanción y revocar con motivo; fechas, estados y efectos según servidor. | ADMIN_MANAGE |
| V17 | Casos de revisión | /revision y /revision/:caseId | Bandeja, detalle y resolución de inconsistencias; detalle puede ocupar la misma vista funcional. | ADMIN_MANAGE |
| V18 | Bandeja de privacidad | /privacidad | Estado, tipo, plazos y paginación; acceso al expediente. No inventar alta HTTP de solicitudes. | ADMIN_PRIVACY |
| V19 | Expediente de privacidad | /privacidad/:requestId | Identidad/representación, mensajes, ampliaciones, resolución, ejecución y pasos, exportación y estados de avisos. Diálogos para acciones y pestañas para el expediente. | ADMIN_PRIVACY; identidad reciente en resolver, ejecutar y exportar |
| V20 | Documentos legales | /documentos-legales | Borradores, históricos y vigentes; creación de nueva versión; distinguir tipo y estado. | ADMIN_MANAGE |
| V21 | Editor/publicación legal | /documentos-legales/nuevo y /documentos-legales/:documentVersionId | Markdown y vista previa segura, metadatos, finalidades, guardado de borrador y publicación explícita. La política de nueva aceptación la determina el servidor. | ADMIN_MANAGE; identidad reciente al publicar |
| V22 | Auditoría | /auditoria | Listado, paginación y detalle del evento en panel lateral; lectura protegida; sin edición, borrado ni exportación masiva inventada. | ADMIN_AUDIT_READ |
| V23 | Mantenimiento | /mantenimiento | Estado real de tareas, pendientes, incidencias y última ejecución según respuesta; lectura, sin controles de ejecución inexistentes. | ADMIN_AUDIT_READ |

Los modos alta/edición, pestañas y paneles laterales pertenecen a la misma vista funcional. Las rutas 403/404, confirmaciones y diálogos de reautenticación son elementos transversales y no amplían este inventario.

## Componentes compartidos

- Shell: navegación lateral, cabecera, identidad, permisos y salida; no incluir menús que el administrador no pueda utilizar.
- Tablas: encabezados semánticos, filtros contratados, cursor, loading, vacío, error y retorno al contexto de navegación.
- Formularios: validación local de forma, errores por campo del servidor, avisos de cambios sin guardar y conservación del borrador ante errores recuperables.
- Confirmación: acción concreta, efecto y motivo cuando se exige; nunca reautenticar con una simulación.
- Medios: POST /admin/media y DELETE /admin/media/{mediaId}, reutilizados en unidades/cartas/evoluciones. Respetar uso, formatos, límites y referencias que acepta el backend. No tratar un medio privado como URL pública ni inventar un catálogo de archivos.
- Exportación: descarga autorizada del JSON del titular; no guardarlo en caché persistente, no generar URL pública ni afirmar que incluye PDF si el contrato no lo entrega.
- Sesión, reautenticación y problemas HTTP: infraestructura común a todas las vistas.

## Reglas visuales y de interacción

- Interfaz en español, coherente con la marca del móvil. Consultar los recursos existentes y sus permisos de uso antes de incorporarlos.
- Vistas densas pero legibles en escritorio y tablet; formularios y acciones utilizables en pantallas menores.
- Objetivo WCAG AA: contraste, encabezados, etiquetas, errores asociados, foco visible y navegación por teclado; probar tablas, diálogos y editores.
- Nunca usar métricas o estados inventados para rellenar dashboard, ni convertir una respuesta desconocida en un cero real.
- Los motivos privados y datos personales no deben aparecer en listados generales, avisos emergentes persistentes, URL o logs.
- El servidor decide si un recurso puede publicarse, eliminarse o reordenarse; mostrar el motivo de rechazo y conservar los datos editados.

## Criterios específicos de contenido

- Unidad utilizada: no ofrecer reorganizar estructura como si fuera una operación permitida.
- Nivel: distinguir borrador y revisión publicada y mostrar composición incompleta antes de intentar publicar.
- Actividad: usar el discriminador de tipo y sus schemas reales; no asumir que todos los minijuegos tienen los mismos campos.
- Carta: publicación exige las imágenes y etapas que valida el backend. No recalcular precios o requisitos como una regla propia del panel.
- Jugador: revelar datos personales únicamente después del acceso auditado que corresponda.
- Privacidad: mostrar registro interno, aceptación SMTP y recepción por el titular como hechos distintos. Un borrado encolado o un token emitido no equivalen a ejecución completada.
- Legal: publicar no acepta documentos en nombre del jugador. No permitir editar un histórico publicado como si fuera un borrador.
