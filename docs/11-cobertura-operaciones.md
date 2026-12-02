# Cobertura de operaciones

Consumidor y evidencia por operación. Estado según [04-aceptacion.md](04-aceptacion.md). Las pruebas de interfaz usan servidor o funciones de API simulados; ninguna operación está INTEGRADA con un backend real (ver D05).

| Operación | Consumidor | Estado | Prueba |
| --- | --- | --- | --- |
| `POST /admin/auth/challenges` | V01 | IMPLEMENTADA | `features/auth/access-flow.test.tsx` |
| `POST /admin/auth/challenges/{challengeId}/resend` | V02 | IMPLEMENTADA | `features/auth/access-flow.test.tsx` |
| `POST /admin/auth/challenges/{challengeId}/verify` | V02 | IMPLEMENTADA | `features/auth/access-flow.test.tsx` |
| `POST /admin/auth/refresh` | Sesión | IMPLEMENTADA | `features/auth/session-manager.test.ts` |
| `POST /admin/auth/logout` | Sesión | IMPLEMENTADA | `features/auth/session-manager.test.ts` |
| `GET /admin/me` | Sesión | IMPLEMENTADA | `features/auth/access-flow.test.tsx` |
| `POST /auth/reauthentications` | Reautenticación | IMPLEMENTADA | `features/auth/reauth.test.tsx` |
| `GET /admin/dashboard` | V03 | IMPLEMENTADA | `features/dashboard/dashboard.test.tsx` |
| `GET /admin/units` | V04 | IMPLEMENTADA | `features/units/units.test.tsx` |
| `POST /admin/units` | V04 | IMPLEMENTADA | `features/units/units.test.tsx` |
| `POST /admin/units/order` | V04 | IMPLEMENTADA | `features/units/units.test.tsx` |
| `GET /admin/units/{unitId}` | V05 | IMPLEMENTADA | `features/units/units.test.tsx` |
| `PATCH /admin/units/{unitId}` | V05 | IMPLEMENTADA | `features/units/units.test.tsx` |
| `DELETE /admin/units/{unitId}` | V05 | IMPLEMENTADA | `features/units/units.test.tsx` |
| `POST /admin/units/{unitId}/publish` | V05 | IMPLEMENTADA | `features/units/units.test.tsx` |
| `POST /admin/units/{unitId}/disable` | V05 | IMPLEMENTADA | `features/units/units.test.tsx` |
| `POST /admin/units/{unitId}/enable` | V05 | IMPLEMENTADA | `features/units/units.test.tsx` |
| `GET /admin/terms` | V10 | IMPLEMENTADA | `features/terms/terms.test.tsx` |
| `POST /admin/terms` | V11 | IMPLEMENTADA | `features/terms/terms.test.tsx` |
| `GET /admin/terms/{termId}` | V11 | IMPLEMENTADA | `features/terms/terms.test.tsx` |
| `PATCH /admin/terms/{termId}` | V11 | IMPLEMENTADA | `features/terms/terms.test.tsx` |
| `DELETE /admin/terms/{termId}` | V11 | IMPLEMENTADA | `features/terms/terms.test.tsx` |
| `POST /admin/terms/{termId}/publish` | V11 | IMPLEMENTADA | `features/terms/terms.test.tsx` |
| `POST /admin/terms/{termId}/disable` | V11 | IMPLEMENTADA | `features/terms/terms.test.tsx` |
| `POST /admin/terms/{termId}/enable` | V11 | IMPLEMENTADA | `features/terms/terms.test.tsx` |
| `GET /admin/units/{unitId}/levels` | V06 | IMPLEMENTADA | `features/levels/levels.test.tsx` |
| `POST /admin/units/{unitId}/levels` | V06 | IMPLEMENTADA | `features/levels/levels.test.tsx` |
| `POST /admin/units/{unitId}/levels/order` | V06 | IMPLEMENTADA | `features/levels/levels.test.tsx` |
| `GET /admin/levels/{levelId}` | V07 | IMPLEMENTADA | `features/levels/levels.test.tsx` |
| `PATCH /admin/levels/{levelId}` | V07 | IMPLEMENTADA | `features/levels/levels.test.tsx` |
| `DELETE /admin/levels/{levelId}` | V07 | IMPLEMENTADA | `features/levels/levels.test.tsx` |
| `POST /admin/levels/{levelId}/publish` | V07 | IMPLEMENTADA | `features/levels/levels.test.tsx` |
| `POST /admin/levels/{levelId}/disable` | V07 | IMPLEMENTADA | `features/levels/levels.test.tsx` |
| `POST /admin/levels/{levelId}/enable` | V07 | IMPLEMENTADA | `features/levels/levels.test.tsx` |
| `GET /admin/levels/{levelId}/activities` | V07 | IMPLEMENTADA | `features/levels/levels.test.tsx` |
| `POST /admin/levels/{levelId}/activities/order` | V07 | IMPLEMENTADA | `features/levels/levels.test.tsx` |
| `POST /admin/levels/{levelId}/activities` | V08 | IMPLEMENTADA | `features/activities/activities.test.tsx` |
| `GET /admin/activities/{activityId}` | V08, V09 | IMPLEMENTADA | `features/activities/activities.test.tsx` |
| `PATCH /admin/activities/{activityId}` | V08 | IMPLEMENTADA | `features/activities/activities.test.tsx` |
| `DELETE /admin/activities/{activityId}` | V08 | IMPLEMENTADA | `features/activities/activities.test.tsx` |
| `POST /admin/activities/{activityId}/board-generations` | V09 | IMPLEMENTADA | `features/activities/activities.test.tsx` |
| `POST /admin/activities/{activityId}/board-approval` | V09 | IMPLEMENTADA | `features/activities/activities.test.tsx` |
| `GET /admin/units/{unitId}/card` | V12 | IMPLEMENTADA | `features/cards/cards.test.tsx` |
| `PUT /admin/units/{unitId}/card` | V12, V13 | IMPLEMENTADA | `features/cards/cards.test.tsx` |
| `GET /admin/cards/{cardId}` | V13 | IMPLEMENTADA | `features/cards/cards.test.tsx` |
| `POST /admin/cards/{cardId}/publish` | V12 | IMPLEMENTADA | `features/cards/cards.test.tsx` |
| `POST /admin/cards/{cardId}/disable` | V12 | IMPLEMENTADA | `features/cards/cards.test.tsx` |
| `POST /admin/cards/{cardId}/enable` | V12 | IMPLEMENTADA | `features/cards/cards.test.tsx` |
| `POST /admin/cards/{cardId}/evolutions/{stage}/disable` | V13 | IMPLEMENTADA | `features/cards/cards.test.tsx` |
| `POST /admin/cards/{cardId}/evolutions/{stage}/enable` | V13 | IMPLEMENTADA | `features/cards/cards.test.tsx` |
| `POST /admin/media` | V12, V13 (componente de medios) | IMPLEMENTADA | `features/cards/cards.test.tsx` |
| `DELETE /admin/media/{mediaId}` | V12, V13 (componente de medios) | IMPLEMENTADA | `features/cards/cards.test.tsx` |
| `GET /admin/players` | V14 | IMPLEMENTADA | `features/players/players.test.tsx` |
| `GET /admin/players/{playerId}` | V15 | IMPLEMENTADA | `features/players/players.test.tsx` |
| `POST /admin/players/{playerId}/personal-data-accesses` | V15 | IMPLEMENTADA | `features/players/players.test.tsx` |
| `POST /admin/players/{playerId}/legal-acceptance-accesses` | V15, `features/players/LegalAcceptances.tsx` | IMPLEMENTADA | `features/players/legal-acceptances.test.tsx` (API simulada) |
| `GET /admin/players/{playerId}/gem-movements` | V15 | IMPLEMENTADA | `features/players/players.test.tsx` |
| `POST /admin/players/{playerId}/gem-adjustments` | V15 | IMPLEMENTADA | `features/players/players.test.tsx` |
| `POST /admin/players/{playerId}/xp-adjustments` | V15 | IMPLEMENTADA | `features/players/players.test.tsx` |
| `POST /admin/players/{playerId}/life-adjustments` | V15 | IMPLEMENTADA | `features/players/players.test.tsx` |
| `POST /admin/players/{playerId}/progress-corrections` | V15 | IMPLEMENTADA | `features/players/players.test.tsx` |
| `GET /admin/players/{playerId}/sanctions` | V16 | IMPLEMENTADA | `features/moderation/moderation.test.tsx` |
| `POST /admin/players/{playerId}/sanctions` | V16 | IMPLEMENTADA | `features/moderation/moderation.test.tsx` |
| `GET /admin/sanctions/{sanctionId}` | V16 | IMPLEMENTADA | `features/moderation/moderation.test.tsx` |
| `POST /admin/sanctions/{sanctionId}/revocations` | V16 | IMPLEMENTADA | `features/moderation/moderation.test.tsx` |
| `GET /admin/review-cases` | V17 | IMPLEMENTADA | `features/moderation/moderation.test.tsx` |
| `GET /admin/review-cases/{caseId}` | V17 | IMPLEMENTADA | `features/moderation/moderation.test.tsx` |
| `POST /admin/review-cases/{caseId}/resolutions` | V17 | IMPLEMENTADA | `features/moderation/moderation.test.tsx` |
| `GET /admin/privacy/requests` | V18 | IMPLEMENTADA | `features/privacy/privacy.test.tsx` |
| `GET /admin/privacy/requests/{requestId}` | V19 | IMPLEMENTADA | `features/privacy/privacy.test.tsx` |
| `POST /admin/privacy/requests/{requestId}/identity-checks` | V19 | IMPLEMENTADA | `features/privacy/privacy.test.tsx` |
| `POST /admin/privacy/requests/{requestId}/messages` | V19 | IMPLEMENTADA | `features/privacy/privacy.test.tsx` |
| `POST /admin/privacy/requests/{requestId}/extensions` | V19 | IMPLEMENTADA | `features/privacy/privacy.test.tsx` |
| `POST /admin/privacy/requests/{requestId}/resolutions` | V19 | IMPLEMENTADA | `features/privacy/privacy.test.tsx` |
| `POST /admin/privacy/requests/{requestId}/executions` | V19 | IMPLEMENTADA | `features/privacy/privacy.test.tsx` |
| `GET /admin/privacy/executions/{privacyExecutionId}` | V19 | IMPLEMENTADA | `features/privacy/privacy.test.tsx` |
| `GET /admin/privacy/requests/{requestId}/export` | V19 | IMPLEMENTADA | `features/privacy/privacy.test.tsx` |
| `GET /admin/legal/documents` | V20 | IMPLEMENTADA | `features/legal/legal.test.tsx` |
| `POST /admin/legal/documents` | V21 | IMPLEMENTADA | `features/legal/legal.test.tsx` |
| `GET /admin/legal/documents/{documentVersionId}` | V21 | IMPLEMENTADA | `features/legal/legal.test.tsx` |
| `PUT /admin/legal/documents/{documentVersionId}` | V21 | IMPLEMENTADA | `features/legal/legal.test.tsx` |
| `POST /admin/legal/documents/{documentVersionId}/publish` | V21 | IMPLEMENTADA | `features/legal/legal.test.tsx` |
| `GET /admin/audit-events` | V22 | IMPLEMENTADA | `features/legal/legal.test.tsx` |
| `GET /admin/audit-events/{auditEventId}` | V22 | IMPLEMENTADA | `features/legal/legal.test.tsx` |
| `GET /admin/maintenance/status` | V23 | IMPLEMENTADA | `features/legal/legal.test.tsx` |
