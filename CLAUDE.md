# Encargo para Claude

Implementar todas las vistas del panel administrativo de Criterika descritas en este repositorio.

## Lectura obligatoria

1. [AGENTS.md](AGENTS.md): reglas de implementación, sesión, Git y validación.
2. [docs/01-vistas.md](docs/01-vistas.md): alcance de las 23 vistas.
3. [docs/02-matriz-api.md](docs/02-matriz-api.md): las 83 operaciones y sus consumidores.
4. [docs/03-entregas.md](docs/03-entregas.md): secuencia de PR.
5. [docs/04-aceptacion.md](docs/04-aceptacion.md): criterios y evidencias.
6. [docs/05-dependencias.md](docs/05-dependencias.md): condiciones reales de integración.

## Primera entrega

Comenzar por P00, desde una rama de funcionalidad basada en `develop`. Preparar React + TypeScript + Vite + React Router, estructura, layout accesible, configuración pública de API y validación automatizada. No intentar implementar las 23 vistas en el mismo PR.

Continuar por P01: acceso administrativo, verificación por correo, permisos y ciclo completo de sesión. Una sesión exitosa desde Python no acredita que cookies y CSRF funcionen en navegador.

Después completar P02–P11, sin omitir ninguna vista o acción de la matriz. No crear vistas de ejemplo como sustituto de formularios, errores y conexiones reales.

## Cómo informar

Por cada PR, enumerar vistas y operaciones cubiertas, pruebas ejecutadas, dependencias abiertas y cómo comprobarlo. Utilizar los estados PENDIENTE, EN_DESARROLLO, IMPLEMENTADA, INTEGRADA y ACEPTADA con la evidencia indicada en el documento de aceptación.

El siguiente trabajo consiste en implementar el panel; esta planificación no representa vistas ya construidas.
