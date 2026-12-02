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

## PR 3: presentación, reflujo y objetivos

Verificación en navegador real (Chrome, `npm run test:e2e`) contra la aplicación compilada con la API simulada de `e2e/mock-api.ts`; las 18 vistas de ruta se recorren en cada condición. No sustituye la verificación manual ni la integración con la API real.

| Trabajo | Criterio | Cambio | Estado |
| --- | --- | --- | --- |
| 6 | 1.4.1 | Pestañas seleccionadas con barra inferior además del color; enlace de navegación actual con barra lateral; en modo de colores forzados se usan `Highlight` y subrayado. Las casillas bloqueadas del tablero llevan trama diagonal. Los atributos `aria-selected` y `aria-current` se conservan. | Implementado y probado en navegador |
| 8 | 1.4.4, 1.4.10, 1.4.12 | Sin desplazamiento horizontal de la página ni contenido recortado a 320 px, 640 px, tablet vertical y horizontal, texto al 200 % y espaciado de texto (interlineado 1,5, letras 0,12 em, palabras 0,16 em, párrafos 2 em) en 320 px y escritorio. Cambios: `min-width: 0` en rejillas, controles al ancho del contenedor, `fieldset` y `.field` reducibles, `.cards` y `.shortcuts` con mínimo acotado al contenedor, listas de definición apiladas en pantallas estrechas, panel lateral reducible. Las tablas conservan su propio desplazamiento interno. | Implementado y probado en navegador |
| 9 | 1.4.3, 1.4.11, 2.4.11 | Barrido con Tab (60 pasos) en las 18 vistas a 1280x720 y 320x640: ningún control enfocado queda cubierto por la barra superior fija ni por el panel adhesivo. Axe (reglas WCAG 2.0, 2.1 y 2.2 A y AA) sin violaciones en el estado inicial de las 18 vistas. | Implementado y probado en navegador; contraste de estados no iniciales pendiente (PR 5) |
| 10 | 2.5.3, 2.5.8, 2.4.4 | Radios y casillas de 1,5 rem (24 px) sin encogerse; todos los controles interactivos de las 18 vistas miden al menos 24x24 px a 1280 y 320 px. Los botones «Ver detalle» de aceptaciones, sanciones y auditoría añaden contexto oculto después del texto visible. Las casillas del tablero conservan su etiqueta: la letra visible forma parte del nombre y las bloqueadas no tienen texto visible. | Implementado y probado en navegador |

Limitaciones: el zoom del navegador no se emula con la ventana a 320 px; se verificó el equivalente en ancho de ventana (400 % desde 1280). El texto al 200 % se emula con `font-size`; la ampliación nativa del navegador queda en la verificación manual. Los estados con diálogo, pestañas y errores abiertos se auditan en el PR 5.

## PR 4: tiempos de sesión y prevención de errores

| Trabajo | Criterio | Cambio | Estado |
| --- | --- | --- | --- |
| 12 | 2.2.1 | Inventario de límites de tiempo en la tabla siguiente. Se añade un aviso (`SessionExpiryNotice`) cuando faltan cinco minutos o menos para `sessionExpiresAt`: indica la hora de vencimiento y que se guarden los cambios. El aviso es una región de estado que no cambia cada segundo. No hay botón «Extender sesión»: el contrato actual no ofrece una operación que amplíe la sesión absoluta. En el código de verificación se anuncia una vez que queda menos de un minuto y una vez al vencer; la cuenta regresiva visible no es región viva. | Implementado y probado con mocks; extensión de sesión depende del backend |
| 12 | 3.3.8 | Contraseña y código admiten pegar y autocompletar (`current-password`, `username`, `one-time-code`). El código se normaliza: acepta espacios y guiones al pegar (`123 456`, `123-456`) y envía solo los seis dígitos. No hay CAPTCHA ni pruebas de memoria, cálculo o reconocimiento. | Implementado y probado con mocks |
| 13 | 3.3.4 | Las acciones con efecto legal o irreversible pasan por un paso de revisión antes de enviarse: resolución y ampliación de plazo de una solicitud de privacidad (folio, resultado, motivo, fundamento, rectificaciones, finalidades, bloqueo y datos conservados) y resolución de un caso de revisión. Cancelar conserva lo escrito en el formulario. Ya existían confirmaciones con motivo para ejecutar una resolución, levantar sanciones, retirar o eliminar contenido y cerrar sesión. | Implementado y probado con mocks |

Límites de tiempo inventariados:

| Límite | Origen | ¿Lo percibe el usuario? | Tratamiento |
| --- | --- | --- | --- |
| Acceso (`accessExpiresIn`, hasta 900 s) | Servidor | No: se renueva antes de vencer | Sin pérdida de trabajo; si falla la renovación se informa y se pide ingresar de nuevo |
| Sesión absoluta (`sessionExpiresAt`) | Servidor | Sí, se muestra en Inicio y en el aviso previo | Aviso a cinco minutos; no se puede extender desde el panel. Si el servidor fija una sesión de más de 20 horas aplica la excepción de 2.2.1; el valor real no está en el contrato y debe confirmarse |
| Código de verificación (`expiraEn`) | Servidor, por seguridad | Sí | Aviso a un minuto y al vencer; se puede pedir un código nuevo cuando termine la espera de reenvío (`reenvioDisponibleEn`) |
| Espera de reenvío | Servidor | Sí | Informada en texto; el botón se habilita al cumplirse |
| Vigencia de la reautenticación (`validaHasta`) | Servidor | Solo al exigirla | La acción pide la contraseña en un diálogo sin perder el formulario |

Dependencias abiertas y limitaciones: una operación para extender la sesión absoluta (o confirmar su duración) requiere cambio en el backend y no se simula. Al vencer la sesión se pierden los cambios no guardados de los formularios: el aviso previo es la única mitigación hoy. La revisión previa no se añadió al registro de mensajes al titular ni a la verificación de identidad; queda como decisión pendiente para el PR 5 junto con la matriz completa.

## PR 5: cobertura, matriz y cierre

La matriz completa de los 55 criterios está en [`14-matriz-wcag-22-aa.md`](14-matriz-wcag-22-aa.md). Este PR amplía la verificación en navegador a las 24 rutas de las 23 vistas (acceso, código, tablero, carta, evoluciones, sanciones, casos y mantenimiento incluidos) y a estados abiertos: errores de validación, diálogos, pestañas y revisión previa.

| Cambio | Criterio | Estado |
| --- | --- | --- |
| Selector de archivos con objetivo de al menos 24 px y ancho contenido | 2.5.8, 1.4.10 | Implementado y probado en navegador |
| El texto oculto de las tablas queda contenido en su contenedor desplazable (evitaba desplazamiento horizontal de la página) | 1.4.10 | Implementado y probado en navegador |
| `scroll-padding` bajo la barra superior fija | 2.4.11 | Implementado y probado en navegador |
| Se retira la referencia por posición «abajo» en la ejecución de privacidad | 1.3.3 | Implementado |
| Pruebas del indicador de foco, del enlace de salto, de las pestañas con flechas y del retorno del foco en diálogos | 2.4.7, 2.4.1, 2.1.1, 2.4.3 | Implementado y probado en navegador |

Cómo ejecutar la verificación en navegador: `npm run build`, luego `npm run test:e2e` con Chrome instalado (o `CHROME_PATH` con la ruta del ejecutable). El flujo de CI del repositorio no ejecuta estas pruebas: añadirlas requiere modificar el flujo de trabajo y queda como decisión pendiente.

## Verificación manual pendiente

Teclado completo, lector de pantalla (NVDA con navegador de escritorio), control por voz, zoom y espaciado: no ejecutados. Ningún criterio se da por cumplido por las pruebas con DOM simulado.
