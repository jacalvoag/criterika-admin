# Registro de avance

Estados según [04-aceptacion.md](04-aceptacion.md). Ningún estado implica el siguiente.

## Vistas

| ID | Vista | Entrega | Estado | Rama / PR | Pruebas | Dependencias abiertas |
| --- | --- | --- | --- | --- | --- | --- |
| V01 | Inicio de sesión | P01 | PENDIENTE | | | |
| V02 | Código administrativo | P01 | PENDIENTE | | | |
| V03 | Inicio y dashboard | P02 | PENDIENTE | | | |
| V04 | Listado de unidades | P03 | PENDIENTE | | | |
| V05 | Editor de unidad | P03 | PENDIENTE | | | |
| V06 | Niveles de una unidad | P05 | PENDIENTE | | | |
| V07 | Editor de nivel | P05 | PENDIENTE | | | |
| V08 | Editor de actividad | P06 | PENDIENTE | | | |
| V09 | Revisión de tablero | P06 | PENDIENTE | | | |
| V10 | Diccionario | P04 | PENDIENTE | | | |
| V11 | Editor de término | P04 | PENDIENTE | | | |
| V12 | Carta de unidad | P07 | PENDIENTE | | | |
| V13 | Evoluciones de carta | P07 | PENDIENTE | | | |
| V14 | Listado de jugadores | P08 | PENDIENTE | | | |
| V15 | Expediente del jugador | P08 | PENDIENTE | | | |
| V16 | Sanciones de un jugador | P09 | PENDIENTE | | | |
| V17 | Casos de revisión | P09 | PENDIENTE | | | |
| V18 | Bandeja de privacidad | P10 | PENDIENTE | | | |
| V19 | Expediente de privacidad | P10 | PENDIENTE | | | |
| V20 | Documentos legales | P11 | PENDIENTE | | | |
| V21 | Editor/publicación legal | P11 | PENDIENTE | | | |
| V22 | Auditoría | P11 | PENDIENTE | | | |
| V23 | Mantenimiento | P11 | PENDIENTE | | | |

## Componentes transversales

| Componente | Entrega | Estado | Notas |
| --- | --- | --- | --- |
| Cliente HTTP, errores, idempotencia | P00 | IMPLEMENTADA | Pruebas con servidor simulado (MSW). Sin integración real. |
| Shell y accesibilidad base | P00 | IMPLEMENTADA | Pruebas con Testing Library; sin revisión visual en navegador. |
| Sesión, permisos, reautenticación | P01 | PENDIENTE | |
| Medios | P03 / P07 | PENDIENTE | |

## Dependencias abiertas del backend

Se documentan en [08-dependencias-abiertas.md](08-dependencias-abiertas.md).
