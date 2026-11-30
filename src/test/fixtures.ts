import type { Schema } from '@/api/types';

export function uuid(n: number): string {
  return `0a1b2c3d-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

export function unitFixture(overrides: Partial<Schema<'AdminUnit'>> = {}): Schema<'AdminUnit'> {
  return {
    id: uuid(1001),
    nombre: 'Unidad de prueba',
    descripcion: 'Descripción de prueba',
    orden: 1,
    estado: 'BORRADOR',
    estructuraFijada: false,
    cartaId: null,
    nivelesIds: [],
    advertencias: [],
    version: 3,
    ...overrides,
  };
}

export function termFixture(overrides: Partial<Schema<'AdminTerm'>> = {}): Schema<'AdminTerm'> {
  return {
    id: uuid(2001),
    nombre: 'Privacidad',
    categoria: 'Datos',
    definicion: 'Derecho a controlar los datos personales.',
    ejemplo: 'Elegir qué datos se comparten.',
    fuenteUrl: null,
    estado: 'BORRADOR',
    version: 2,
    tieneCambiosSinPublicar: false,
    ...overrides,
  };
}

export function levelFixture(overrides: Partial<Schema<'AdminLevel'>> = {}): Schema<'AdminLevel'> {
  return {
    id: uuid(3001),
    unidadId: uuid(1001),
    nombre: 'Nivel de prueba',
    tipo: 'NORMAL',
    orden: 1,
    estado: 'BORRADOR',
    tieneCambiosSinPublicar: false,
    terminosIds: [],
    actividadesBorrador: [],
    revisionPublicada: null,
    version: 5,
    ...overrides,
  };
}

export function activityFixture(
  overrides: Partial<Schema<'AdminActivity'>> = {},
): Schema<'AdminActivity'> {
  return {
    id: uuid(4001),
    nivelId: uuid(3001),
    posicion: 1,
    instrucciones: 'Relaciona cada concepto',
    contenido: {
      tipo: 'RELACIONAR',
      parejas: [],
    } as unknown as Schema<'AdminActivity'>['contenido'],
    criterio: {} as unknown as Schema<'AdminActivity'>['criterio'],
    generacion: null,
    version: 1,
    ...overrides,
  };
}

export function cardFixture(overrides: Partial<Schema<'AdminCard'>> = {}): Schema<'AdminCard'> {
  return {
    id: uuid(5001),
    unidadId: uuid(1001),
    nombre: 'Carta de prueba',
    descripcion: 'Descripción de la carta',
    estado: 'BORRADOR',
    imagenBaseMediaId: uuid(8001),
    evoluciones: [
      { etapa: 1, imagenMediaId: uuid(8002), habilitada: true, costoGemas: 150 },
      { etapa: 2, imagenMediaId: uuid(8003), habilitada: true, costoGemas: 300 },
      { etapa: 3, imagenMediaId: null, habilitada: true, costoGemas: 500 },
    ],
    version: 3,
    tieneCambiosSinPublicar: false,
    ...overrides,
  };
}
