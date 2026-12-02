# Registro de avance

Estados según [04-aceptacion.md](04-aceptacion.md). Ningún estado implica el siguiente.

## Vistas

| ID | Vista | Entrega | Estado | Rama / PR | Pruebas | Dependencias abiertas |
| --- | --- | --- | --- | --- | --- | --- |
| V01 | Inicio de sesión | P01 | IMPLEMENTADA | feat/admin-acceso | `access-flow.test.tsx` (servidor simulado) | D01, D02, D05 |
| V02 | Código administrativo | P01 | IMPLEMENTADA | feat/admin-acceso | `access-flow.test.tsx` (servidor simulado) | D02, D05 |
| V03 | Inicio y dashboard | P02 | IMPLEMENTADA | feat/admin-dashboard | `dashboard.test.tsx` (servidor simulado) | D01, D05 |
| V04 | Listado de unidades | P03 | IMPLEMENTADA | feat/admin-unidades | features/units/units.test.tsx | D01, D05 |
| V05 | Editor de unidad | P03 | IMPLEMENTADA | feat/admin-unidades | features/units/units.test.tsx | D01, D05 |
| V06 | Niveles de una unidad | P05 | IMPLEMENTADA | feat/admin-niveles | features/levels/levels.test.tsx | D01, D05 |
| V07 | Editor de nivel | P05 | IMPLEMENTADA | feat/admin-niveles | features/levels/levels.test.tsx | D01, D05 |
| V08 | Editor de actividad | P06 | IMPLEMENTADA | feat/admin-actividades | features/activities/activities.test.tsx | D01, D05 |
| V09 | Revisión de tablero | P06 | IMPLEMENTADA | feat/admin-actividades | features/activities/activities.test.tsx | D01, D05 |
| V10 | Diccionario | P04 | IMPLEMENTADA | feat/admin-diccionario | features/terms/terms.test.tsx | D01, D05 |
| V11 | Editor de término | P04 | IMPLEMENTADA | feat/admin-diccionario | features/terms/terms.test.tsx | D01, D05 |
| V12 | Carta de unidad | P07 | IMPLEMENTADA | feat/admin-cartas | features/cards/cards.test.tsx | D01, D05, D07 |
| V13 | Evoluciones de carta | P07 | IMPLEMENTADA | feat/admin-cartas | features/cards/cards.test.tsx | D01, D05, D07 |
| V14 | Listado de jugadores | P08 | IMPLEMENTADA | feat/admin-jugadores | features/players/players.test.tsx | D01, D05 |
| V15 | Expediente del jugador, incluida pestaña Aceptaciones legales | P08 | IMPLEMENTADA | feat/player-legal-acceptances | features/players/legal-acceptances.test.tsx (API simulada); players.test.tsx previo | D01, D05; desplegar backend del historial antes que panel |
| V16 | Sanciones de un jugador | P09 | IMPLEMENTADA | feat/admin-moderacion | features/moderation/moderation.test.tsx | D01, D05 |
| V17 | Casos de revisión | P09 | IMPLEMENTADA | feat/admin-moderacion | features/moderation/moderation.test.tsx | D01, D05 |
| V18 | Bandeja de privacidad | P10 | IMPLEMENTADA | feat/admin-privacidad | features/privacy/privacy.test.tsx | D01, D05 |
| V19 | Expediente de privacidad | P10 | IMPLEMENTADA | feat/admin-privacidad | features/privacy/privacy.test.tsx | D01, D05 |
| V20 | Documentos legales | P11 | IMPLEMENTADA | feat/admin-legal-auditoria | features/legal/legal.test.tsx | D01, D05 |
| V21 | Editor/publicación legal | P11 | IMPLEMENTADA | feat/admin-legal-auditoria | features/legal/legal.test.tsx | D01, D05 |
| V22 | Auditoría | P11 | IMPLEMENTADA | feat/admin-legal-auditoria | features/legal/legal.test.tsx; features/audit/audit-actor.test.tsx (3 casos con consultas simuladas; audit.test.tsx bloqueada por sesión inicial también en la base) | D01, D05 |
| V23 | Mantenimiento | P11 | IMPLEMENTADA | feat/admin-legal-auditoria | features/legal/legal.test.tsx | D01, D05 |

## Componentes transversales

| Componente | Entrega | Estado | Notas |
| --- | --- | --- | --- |
| Cliente HTTP, errores, idempotencia | P00 | IMPLEMENTADA | Pruebas con servidor simulado (MSW). Sin integración real. |
| Shell y accesibilidad base | P00 | IMPLEMENTADA | Pruebas con Testing Library; sin revisión visual en navegador. |
| Sesión, refresh, logout, reautenticación | P01 | IMPLEMENTADA | Ver [09-p01-acceso.md](09-p01-acceso.md). Pruebas con servidor simulado; sin integración real. |
| Permisos por rol | P01 | EN_DESARROLLO | Bloqueado por D01: el contrato no devuelve permisos. |
| Medios | P03 / P07 | PENDIENTE | |

## Dependencias abiertas del backend

Se documentan en [08-dependencias-abiertas.md](08-dependencias-abiertas.md).
