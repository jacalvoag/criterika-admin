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

export function playerFixture(
  overrides: Partial<Schema<'PlayerSummary'>> = {},
): Schema<'PlayerSummary'> {
  return {
    id: uuid(6001),
    nombreVisible: 'Jugador de prueba',
    estado: 'ACTIVA',
    creadaEn: '2026-10-01T15:00:00Z',
    ...overrides,
  };
}

export function adminPlayerFixture(
  overrides: Partial<Schema<'PlayerSummary'>> = {},
): Schema<'AdminPlayer'> {
  return {
    jugador: playerFixture(overrides),
    economia: {
      gemas: 420,
      xp: 1300,
      vidas: {
        totales: 4,
        disponibles: 3,
        reservadas: 1,
        maximo: 5,
        proximaRegeneracionEn: null,
      },
      racha: {
        dias: 6,
        ultimaFechaLocalAprobada: '2026-11-29',
        zonaHoraria: 'America/Mexico_City',
      },
      calculadaEn: '2026-11-30T20:00:00Z',
    },
    progreso: {
      unidadesCompletadas: 1,
      nivelesCompletados: 5,
      siguienteNivelId: null,
      cartasObtenidas: 1,
      evolucionesObtenidas: 2,
      terminosDesbloqueados: 7,
    },
  };
}

export function sanctionFixture(overrides: Partial<Schema<'Sanction'>> = {}): Schema<'Sanction'> {
  return {
    id: uuid(7001),
    jugadorId: uuid(6001),
    tipo: 'TEMPORAL',
    motivo: 'Motivo privado de la sanción',
    administradorId: uuid(900),
    inicio: '2026-11-20T12:00:00Z',
    venceEn: '2026-12-01T12:00:00Z',
    levantadaEn: null,
    vigente: true,
    version: 2,
    ...overrides,
  };
}

export function reviewCaseFixture(
  overrides: Partial<Schema<'ReviewCase'>> = {},
): Schema<'ReviewCase'> {
  return {
    id: uuid(8501),
    tipo: 'SALDO_INCONSISTENTE',
    jugadorId: uuid(6001),
    estado: 'PENDIENTE',
    detectadoEn: '2026-11-29T05:00:00Z',
    descripcion: 'El saldo no coincide con los movimientos.',
    resueltoEn: null,
    version: 3,
    ...overrides,
  };
}

export function privacyRequestFixture(
  overrides: Partial<Schema<'AdminPrivacyRequest'>> = {},
): Schema<'AdminPrivacyRequest'> {
  return {
    id: uuid(9001),
    folio: 'PRIV-2026-0001',
    tipo: 'ACCESO',
    estado: 'EN_REVISION',
    alcance: 'TODOS_MIS_DATOS',
    descripcion: 'Solicito conocer los datos que se conservan de mi cuenta.',
    creadaEn: '2026-11-20T10:00:00Z',
    limiteRespuestaEn: '2026-12-15T10:00:00Z',
    limiteEjecucionEn: null,
    identidadVerificada: true,
    resolucion: null,
    completadaEn: null,
    version: 4,
    usuarioId: null,
    nombreSolicitante: 'Titular de prueba',
    correoNotificaciones: 'titular@example.test',
    evidenciasMediaIds: [],
    mensajes: [],
    ejecuciones: [],
    rectificacionesSolicitadas: [],
    finalidadesSolicitadasIds: [],
    avisos: [],
    ...overrides,
  };
}

export function legalDocumentFixture(
  overrides: Partial<Schema<'AdminLegalDocument'>> = {},
): Schema<'AdminLegalDocument'> {
  return {
    id: uuid(9501),
    tipo: 'TERMINOS',
    version: '2026-11',
    contenidoMarkdown: `# Términos\n\n${'Texto de prueba para los términos. '.repeat(3)}`,
    tipoCambio: 'EDITORIAL',
    finalidades: [],
    publicadoEn: null,
    sha256: null,
    versionRecurso: 2,
    ...overrides,
  };
}

export function auditEventFixture(
  overrides: Partial<Schema<'AuditEvent'>> = {},
): Schema<'AuditEvent'> {
  return {
    id: uuid(9601),
    administradorId: uuid(9602),
    administradorNombre: 'María Prueba',
    actorTipo: 'ADMINISTRADOR',
    accion: 'UNIDAD_PUBLICADA',
    recursoTipo: 'unidad',
    recursoId: uuid(9603),
    ocurridoEn: '2026-11-29T12:00:00Z',
    motivo: 'Motivo registrado del evento',
    cambios: [{ campo: 'estado', anterior: 'BORRADOR', posterior: 'PUBLICADO' }],
    requestId: uuid(9604),
    resultado: 'CONFIRMADO',
    expiraEn: '2027-11-29T12:00:00Z',
    ...overrides,
  };
}
