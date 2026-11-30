# Criterika Admin

Panel administrativo web de Criterika. Repositorio independiente de la aplicación móvil y del backend.

## Estado inicial

Este repositorio contiene la planificación e instrucciones de implementación. Las vistas todavía no están implementadas. El desarrollo de la aplicación se encarga a Claude por módulos y PR pequeños.

## Tecnología acordada

React para web, TypeScript, Vite y React Router. Interfaz en español, adaptable a escritorio y tablet y utilizable con teclado. Consumir la API NestJS existente; las reglas y permisos los decide el servidor.

## Empezar

1. Leer [AGENTS.md](AGENTS.md) y [CLAUDE.md](CLAUDE.md).
2. Revisar las [23 vistas](docs/01-vistas.md), la [matriz de las 83 operaciones](docs/02-matriz-api.md) y el [orden de entregas](docs/03-entregas.md).
3. Comprobar las [dependencias de integración](docs/05-dependencias.md) antes de configurar el acceso desde navegador.
4. Crear una rama de funcionalidad desde `develop` y comenzar con P00: base del proyecto.
5. Registrar el avance conforme a los [criterios de aceptación](docs/04-aceptacion.md).

`main` conserva entregas estables; `develop` es la base de integración. Las reglas de protección no se consideran configuradas por la existencia de estas instrucciones.

## Fuentes

- Backend: https://github.com/jacalvoag/criterika-backend
- Contrato: [OpenAPI v1.0.2 en el commit de referencia](https://github.com/jacalvoag/criterika-backend/blob/b6bd8664bc9bf0d52ed5b084dec78ecabf5a3e85/docs/openapi/criterika_openapi_v1.yaml)
- API desplegada de referencia: `https://criterika.duckdns.org/api/v1`.
- Base revisada del backend: `b6bd8664bc9bf0d52ed5b084dec78ecabf5a3e85`, 30 de noviembre de 2026.

La URL pública sirve como referencia de integración, no como autorización para ejecutar pruebas destructivas sobre sus datos. La dirección del servicio debe ser configurable.

## Alcance

23 vistas funcionales, 83 operaciones administrativas mapeadas y componentes compartidos para medios, sesión y reautenticación. Una vista puede atender rutas de creación y edición o un detalle mediante pestaña o panel lateral. No se cuenta cada diálogo como una vista independiente.

El registro público de administradores y la promoción de jugadores a administrador no forman parte del alcance.
