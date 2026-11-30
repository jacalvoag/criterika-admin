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
