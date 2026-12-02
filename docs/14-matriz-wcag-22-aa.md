# Matriz WCAG 2.2 AA

Matriz de los 55 criterios de nivel A y AA de WCAG 2.2 (se excluye 4.1.1, obsoleto). Aplicabilidad, vistas, evidencia, resultado, cambios y pendientes por criterio. **No declara que el panel cumpla AA**: la verificación manual con teclado, lector de pantalla, control por voz y zoom nativo está pendiente, y 2.2.1 depende del backend.

Estados de resultado: *Implementado y probado en navegador* (pruebas de Playwright con Chrome y API simulada), *Implementado y probado con mocks* (Vitest y Testing Library), *Por construcción, sin prueba específica* (revisión de código o de controles nativos, sin prueba que lo ejercite), *Parcial* y *No aplica*. Ninguno equivale a *aceptado*: la aceptación exige además integración con la API real y verificación manual.

Resumen: Implementado y probado con mocks: 10, Implementado y probado en navegador: 23, No aplica: 15, Parcial: 3, Por construcción, sin prueba específica: 4. Total: 55.

Evidencia automatizada: `npm run check` (pruebas de Vitest) y `npm run test:e2e` (`e2e/layout.spec.ts`, `e2e/focus-target.spec.ts`, `e2e/states.spec.ts`). Las 24 rutas de vista se recorren en 7 condiciones de ancho, texto y espaciado, con barrido de foco, medición de objetivos y axe; los estados de acceso, código, errores de validación, diálogos y pestañas se auditan aparte.

| Criterio | Nombre | Nivel | Aplica | Vistas y estados | Evidencia | Resultado | Cambios | Pendiente |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1.1.1 | Contenido no textual | A | Sí | Logo, mascota decorativa, vista previa de medios (V08, V12, V13) | axe `image-alt` en 24 vistas; pruebas de MediaField | Implementado y probado en navegador | Mascota con `alt` vacío, logo con nombre, vista previa con nombre | Confirmar si el contrato incluye texto alternativo para medios de cartas y términos |
| 1.2.1 | Solo audio y solo video (grabado) | A | No aplica | El panel solo maneja imágenes PNG, JPEG y WEBP | Revisión de `MediaField` y del contrato | No aplica | — | — |
| 1.2.2 | Subtítulos (grabado) | A | No aplica | Sin audio ni video | Ídem | No aplica | — | — |
| 1.2.3 | Audiodescripción o alternativa (grabado) | A | No aplica | Sin audio ni video | Ídem | No aplica | — | — |
| 1.2.4 | Subtítulos (en directo) | AA | No aplica | Sin audio ni video | Ídem | No aplica | — | — |
| 1.2.5 | Audiodescripción (grabado) | AA | No aplica | Sin audio ni video | Ídem | No aplica | — | — |
| 1.3.1 | Información y relaciones | A | Sí | 24 vistas, formularios, tablas, pestañas, diálogos | axe en 24 vistas y estados abiertos; pruebas de campos, grupos y tablas | Implementado y probado en navegador | PR 1: ayuda y error asociados; títulos y subtítulos de tablas | Lector de pantalla |
| 1.3.2 | Secuencia significativa | A | Sí | 24 vistas | Barrido con Tab (60 pasos) en 24 vistas a 1280 y 320 px | Implementado y probado en navegador | El orden del DOM coincide con el visual; el panel lateral sigue al contenido | Lectura lineal con lector de pantalla |
| 1.3.3 | Características sensoriales | A | Sí | Textos de la interfaz | Revisión de textos; búsqueda de referencias por posición, color o forma | Por construcción, sin prueba específica | Se retiró «se muestran abajo» de la ejecución de privacidad; casillas bloqueadas del tablero con etiqueta | Revisión editorial del contenido cargado por administración |
| 1.3.4 | Orientación | AA | Sí | 24 vistas | Pruebas de tablet vertical y horizontal | Implementado y probado en navegador | Sin bloqueo de orientación | — |
| 1.3.5 | Identificar el propósito de la entrada | AA | Sí | V01 y reautenticación (datos de la propia persona) | Prueba de `autocomplete` en acceso y código | Implementado y probado con mocks | `username`, `current-password`, `one-time-code` | — |
| 1.4.1 | Uso del color | A | Sí | Pestañas, navegación, estados, tablero | Estilos y pruebas del PR 3; estados con texto | Implementado y probado en navegador | PR 3: barra en selección, trama en casillas bloqueadas, colores forzados | Prueba en escala de grises y colores forzados reales |
| 1.4.2 | Control del audio | A | No aplica | Sin audio | Revisión | No aplica | — | — |
| 1.4.3 | Contraste (mínimo) | AA | Sí | 24 vistas, diálogos y pestañas abiertos | axe `color-contrast` en estado inicial, diálogos y pestañas | Implementado y probado en navegador | Pares de color definidos solo en `tokens.css` | Estados `hover`, deshabilitado, marcador de posición y sobre imágenes; medición manual |
| 1.4.4 | Cambio de tamaño del texto | AA | Sí | 24 vistas | Pruebas con texto al 200 % emulado y ventana de 640 px | Implementado y probado en navegador | PR 3: contenedores flexibles, sin recortes | Zoom nativo del navegador |
| 1.4.5 | Imágenes de texto | AA | Sí | Logo | Revisión | No aplica (logo exento) | — | Originales del logo en mayor resolución (D03) |
| 1.4.10 | Reflujo | AA | Sí | 24 vistas | Pruebas a 320 px de ancho: sin desplazamiento horizontal de página ni recortes | Implementado y probado en navegador | PR 3: rejillas, controles y listas de definición; tablas con su propio desplazamiento | Zoom del 400 % nativo |
| 1.4.11 | Contraste de componentes no textuales | AA | Sí | Controles, foco, selección | axe y prueba de contorno de foco; revisión de tokens | Implementado y probado en navegador | Contorno de foco de 3 px y barra de selección | Medición manual de bordes de campos y estados |
| 1.4.12 | Espaciado del texto | AA | Sí | 24 vistas | Inyección de interlineado 1,5, letras 0,12 em, palabras 0,16 em y párrafos 2 em en 320 px y escritorio | Implementado y probado en navegador | PR 3 | — |
| 1.4.13 | Contenido al pasar el cursor o enfocar | AA | No aplica | No hay información emergente por cursor o foco | Revisión de componentes | No aplica | — | Confirmar en revisión manual |
| 2.1.1 | Teclado | A | Sí | 24 vistas, tablas, tableros, reordenación | Barrido con Tab en 24 vistas; pestañas con flechas, Inicio y Fin; diálogos con Escape | Implementado y probado en navegador | PR 2: la reordenación usa botones | Recorrido manual completo de cada acción |
| 2.1.2 | Sin trampas de teclado | A | Sí | Diálogos y paneles laterales | Prueba de Tab dentro del diálogo y Escape | Implementado y probado en navegador | — | Revisión manual |
| 2.1.4 | Atajos de teclado con caracteres | A | No aplica | No hay atajos de un solo carácter; las flechas solo actúan con el foco en las pestañas | Búsqueda en el código | No aplica | — | — |
| 2.2.1 | Tiempo ajustable | A | Sí | V01, V02, sesión, reautenticación | PR 4: inventario y pruebas del aviso y del código | Parcial | PR 4: aviso a cinco minutos; sin botón de extender | Operación para extender la sesión absoluta (backend) |
| 2.2.2 | Pausar, detener, ocultar | A | Sí | Indicador de carga y cuenta regresiva del código | Estilos con `prefers-reduced-motion` | Por construcción, sin prueba específica | La cuenta regresiva es esencial (límite fijado por el servidor) | Revisión manual |
| 2.3.1 | Tres destellos | A | No aplica | Sin destellos | Revisión de estilos | No aplica | — | — |
| 2.4.1 | Evitar bloques | A | Sí | Todas las vistas con estructura | Prueba del enlace de salto y del foco en `main` | Implementado y probado en navegador | Enlace «Saltar al contenido principal» | — |
| 2.4.2 | Página titulada | A | Sí | 24 vistas | Pruebas de títulos por ruta, incluidos error y recurso inexistente | Implementado y probado con mocks | PR 2 | — |
| 2.4.3 | Orden del foco | A | Sí | Formularios dinámicos, reordenación, diálogos | Pruebas de continuidad y barrido con Tab | Implementado y probado en navegador | PR 2 | Revisión manual |
| 2.4.4 | Propósito del enlace (en contexto) | A | Sí | Tablas y listas | axe `link-name`; pruebas de nombres | Implementado y probado en navegador | PR 3: «Ver detalle de …» con contexto oculto | — |
| 2.4.5 | Varias vías | AA | Sí | 24 vistas | Revisión de navegación y atajos de Inicio | Parcial | Menú lateral y atajos de Inicio; sin buscador global | Decidir si se exige una tercera vía |
| 2.4.6 | Encabezados y etiquetas | AA | Sí | 24 vistas | axe `page-has-heading-one` y `label`; pruebas por vista | Implementado y probado en navegador | Títulos y etiquetas descriptivos | Revisión editorial |
| 2.4.7 | Foco visible | AA | Sí | Todos los controles | Prueba de contorno ≥ 2 px en el barrido con Tab | Implementado y probado en navegador | `:focus-visible` con anillo y halo | Revisión manual en colores forzados |
| 2.4.11 | Foco no oculto (mínimo) | AA | Sí | Barra superior fija y panel adhesivo | Barrido de 60 pasos con Tab en 24 vistas a 1280x720 y 320x640 | Implementado y probado en navegador | PR 3 y `scroll-padding` de 6 rem | Zoom nativo y teclado en pantalla |
| 2.5.1 | Gestos del puntero | A | No aplica | No hay gestos con trayectoria ni de varios puntos | Revisión | No aplica | — | — |
| 2.5.2 | Cancelación del puntero | A | Sí | Botones y enlaces | Controles nativos que actúan al soltar | Por construcción, sin prueba específica | — | Revisión manual con puntero |
| 2.5.3 | Etiqueta en el nombre | A | Sí | Formularios, tablas, tablero | Pruebas de nombre accesible; axe | Implementado y probado con mocks | PR 1 y PR 3 | Control por voz real |
| 2.5.4 | Activación por movimiento | A | No aplica | Sin sensores de movimiento | Revisión | No aplica | — | — |
| 2.5.7 | Movimientos de arrastre | AA | No aplica | Sin arrastre; la reordenación usa botones | Búsqueda de eventos de arrastre | No aplica | PR 2 | — |
| 2.5.8 | Tamaño del objetivo (mínimo) | AA | Sí | 24 vistas | Medición de todos los controles a 1280 y 320 px | Implementado y probado en navegador | PR 3 y PR 5: radios, casillas y selector de archivos | — |
| 3.1.1 | Idioma de la página | A | Sí | Todas | `lang="es"` en el documento; axe `html-has-lang` | Implementado y probado en navegador | — | — |
| 3.1.2 | Idioma de las partes | AA | Sí | Contenido editorial | Revisión de la interfaz | Parcial | Interfaz íntegramente en español | Fragmentos en otro idioma del diccionario y contenido cargado |
| 3.2.1 | Al recibir el foco | A | Sí | Todas | Barrido con Tab sin cambios de contexto | Implementado y probado en navegador | — | — |
| 3.2.2 | Al introducir datos | A | Sí | Filtros y formularios | Los filtros actualizan la lista en la misma página con aviso de estado; pruebas de PR 2 | Implementado y probado con mocks | PR 2 | — |
| 3.2.3 | Navegación coherente | AA | Sí | Estructura común | Estructura única de `Shell` | Implementado y probado en navegador | — | — |
| 3.2.4 | Identificación coherente | AA | Sí | Acciones repetidas | Registro único de vistas y componentes compartidos | Por construcción, sin prueba específica | — | — |
| 3.2.6 | Ayuda coherente | A | No aplica | El panel no ofrece un mecanismo de ayuda repetido | Revisión | No aplica | — | Reevaluar si se añade ayuda |
| 3.3.1 | Identificación de errores | A | Sí | Formularios, diálogos, errores del servidor | Pruebas de errores asociados y mapeo del servidor | Implementado y probado con mocks | PR 1 | Lector de pantalla |
| 3.3.2 | Etiquetas o instrucciones | A | Sí | Formularios | Pruebas de etiquetas y ayudas | Implementado y probado con mocks | PR 1 | — |
| 3.3.3 | Sugerencia ante errores | AA | Sí | Formularios y diálogos | Pruebas de mensajes con corrección indicada | Implementado y probado con mocks | PR 1 | Revisión editorial de mensajes del servidor |
| 3.3.4 | Prevención de errores (legal, financiero, datos) | AA | Sí | Privacidad, sanciones, casos, documentos legales | PR 4: pruebas de revisión previa y confirmación | Implementado y probado con mocks | PR 4: revisión en resolución, ampliación y caso | Mensajes al titular y verificación de identidad sin revisión previa (decisión abierta) |
| 3.3.7 | Entrada redundante | A | No aplica | No se vuelve a pedir información ya capturada; la contraseña de reautenticación es excepción de seguridad | Revisión de formularios | No aplica | — | — |
| 3.3.8 | Autenticación accesible (mínimo) | AA | Sí | V01, V02, reautenticación | PR 4: pegar y autocompletar; sin pruebas cognitivas | Implementado y probado con mocks | PR 4: el código acepta espacios y guiones | Prueba con gestor de contraseñas real |
| 4.1.2 | Nombre, función, valor | A | Sí | Pestañas, diálogos, controles | axe `aria-*` y `name-role-value`; pruebas | Implementado y probado en navegador | — | Lector de pantalla |
| 4.1.3 | Mensajes de estado | AA | Sí | Búsquedas, cargas, errores, reordenación | Pruebas de regiones de estado | Implementado y probado con mocks | PR 2 y PR 4 | Lector de pantalla |

## Pendiente para aceptar

- Recorrido manual con teclado de las 24 vistas y de cada acción.
- Lector de pantalla (NVDA con navegador de escritorio) en acceso, formularios dinámicos, diálogos, reordenación y mensajes de estado.
- Control por voz sobre nombres accesibles.
- Zoom nativo del 200 % y 400 %, texto ampliado y colores forzados.
- Contraste medido en estados `hover`, deshabilitado y marcador de posición.
- Extensión de la sesión absoluta (backend), confirmación de texto alternativo de medios (contrato) y originales del logo y del jaguar (D03).
- Integración con la API real y navegador contra el sitio desplegado: las pruebas actuales usan respuestas simuladas.
