# Accesibilidad WCAG 2.2 AA

Registro de la implementación del encargo de accesibilidad. No declara que el panel cumpla AA: cada punto indica su estado real. La matriz completa de criterios se mantiene al cierre del encargo (PR 5); mientras tanto, esta página recoge lo hecho y lo pendiente por entrega.

## Línea base

- Entorno del repositorio: Node 22 y npm 10. Tipos, lint, formato y build aprobados.
- Suite en la base de la revisión: 198 pruebas aprobadas con Node 22. Los 90 fallos de la revisión no se reproducen en este entorno; no se investigó su causa en Node 24.
- Navegador real, geometría y lector de pantalla: pendientes (ver Verificación manual pendiente).

## PR 1: errores y nombres accesibles

| Trabajo | Criterio | Cambio | Estado |
| --- | --- | --- | --- |
| 1 | 2.5.3 | El radio de respuesta correcta se nombra «Respuesta correcta: opción N de la pregunta M»; la etiqueta visible forma parte del nombre. Se revisaron los demás `aria-label` del panel: «Subir/Bajar …» comienzan con el texto visible. Pendiente revisar las casillas del tablero (trabajo 10). | Implementado y probado con mocks |
| 3 | 1.3.1, 3.3.1 | Campos de texto, área y selección combinan ayuda, error y `aria-describedby` externo. El selector de archivo y el selector de términos asocian error local, del servidor y de grupo. Los grupos de parejas, palabras, preguntas y opciones asocian su error. | Implementado y probado con mocks |
| 4 | 3.3.1, 3.3.3 | Mapa tipado de rutas del servidor a rutas del formulario (`server-paths.ts`), con índices, grupos (`.root`) y nombres distintos entre contrato y formulario. Las rutas no reconocidas se listan en el aviso general. Se corrigió que `evidenciasMediaIds` y las rectificaciones no llegaban a ningún control. | Implementado y probado con mocks |
| 5 | 4.1.3 | El diálogo de confirmación lleva el foco al motivo inválido, lo asocia con ayuda y error sin alerta duplicada, conserva el texto, muestra el rechazo `motivo` del servidor en el campo y comunica el estado pendiente en una región de estado. | Implementado y probado con mocks |

Limitaciones de este PR: `aria-invalid` no se aplica a los radios porque el rol no lo admite; el error se asocia con `aria-describedby`. El selector de términos asocia el error al grupo (fieldset) y no a cada casilla.

## PR 2: continuidad de interacción

| Trabajo | Criterio | Cambio | Estado |
| --- | --- | --- | --- |
| 2 | 2.4.3 | Al agregar o quitar parejas, palabras, preguntas, opciones, finalidades y rectificaciones, el foco va al nuevo elemento, al siguiente, al anterior o al botón «Agregar…» (`use-array-focus.ts`), con mensaje breve de estado. Al reordenar unidades, niveles y actividades el foco permanece en el elemento movido (o en el otro botón si el actual se desactiva), se anuncia la nueva posición y al entrar o salir del modo se mueve el foco a un control válido. | Implementado y probado con mocks |
| 7 | 4.1.3 | Mensajes de estado para resultados de búsqueda, ausencia de resultados y limpieza de filtros (diccionario, jugadores, auditoría, selector de términos); «Cargar más» comunica la carga y la finalización, y el foco pasa al aviso de finalización cuando el botón desaparece. El conteo de términos seleccionados es una región de estado. Ninguna tabla ni formulario es región viva. No existe contador de código con anuncio por segundo. | Implementado y probado con mocks |
| 11 | 2.4.2, 2.4.3, 4.1.3 | El título del documento y el anuncio de ruta salen de un registro por ruta: nunca queda el título de la vista anterior; errores y recursos inexistentes tienen título descriptivo sin duplicar el aviso de la alerta. Los diálogos (confirmación, panel lateral, reautenticación) comparten una política de foco: foco inicial lógico, retorno al disparador y, si fue retirado, al encabezado de su sección o al contenido principal. Los botones de envío pendientes usan `aria-disabled` para no perder el foco. | Implementado y probado con mocks |

Pendiente de este grupo: comprobar con lector real que los anuncios no se duplican, el orden real de Tab en navegador y el comportamiento del foco con el diálogo nativo en distintos navegadores. El foco del panel de pestañas sin contenido interactivo no se modificó: se decidirá con la verificación manual.

## Verificación manual pendiente

Teclado completo, lector de pantalla (NVDA con navegador de escritorio), control por voz, zoom y espaciado: no ejecutados. Ningún criterio se da por cumplido por las pruebas con DOM simulado.
