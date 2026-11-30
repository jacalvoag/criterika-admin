# Cobertura de operaciones

Consumidor y evidencia por operación. Estado según [04-aceptacion.md](04-aceptacion.md). Todas las pruebas usan servidor simulado (MSW); ninguna operación está INTEGRADA con un backend real (ver D05).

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
