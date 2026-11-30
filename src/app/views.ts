export type Permission = 'AUTH_ADMIN' | 'ADMIN_MANAGE' | 'ADMIN_PRIVACY' | 'ADMIN_AUDIT_READ';

export type WorkStatus = 'PENDIENTE' | 'EN_DESARROLLO' | 'IMPLEMENTADA' | 'INTEGRADA' | 'ACEPTADA';

export type NavGroup = 'inicio' | 'contenido' | 'jugadores' | 'privacidad' | 'sistema';

export type ViewDefinition = {
  id: string;
  title: string;
  path: string;
  permission: Permission | null;
  delivery: string;
  status: WorkStatus;
  nav: { group: NavGroup; label: string } | null;
};

export const viewRegistry: readonly ViewDefinition[] = [
  {
    id: 'V01',
    title: 'Inicio de sesión',
    path: '/ingresar',
    permission: null,
    delivery: 'P01',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V02',
    title: 'Código administrativo',
    path: '/verificar-codigo',
    permission: null,
    delivery: 'P01',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V03',
    title: 'Inicio',
    path: '/inicio',
    permission: 'AUTH_ADMIN',
    delivery: 'P02',
    status: 'IMPLEMENTADA',
    nav: { group: 'inicio', label: 'Inicio' },
  },
  {
    id: 'V04',
    title: 'Unidades',
    path: '/unidades',
    permission: 'ADMIN_MANAGE',
    delivery: 'P03',
    status: 'IMPLEMENTADA',
    nav: { group: 'contenido', label: 'Unidades' },
  },
  {
    id: 'V05',
    title: 'Editor de unidad',
    path: '/unidades/:unitId',
    permission: 'ADMIN_MANAGE',
    delivery: 'P03',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V06',
    title: 'Niveles de una unidad',
    path: '/unidades/:unitId/niveles',
    permission: 'ADMIN_MANAGE',
    delivery: 'P05',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V07',
    title: 'Editor de nivel',
    path: '/niveles/:levelId',
    permission: 'ADMIN_MANAGE',
    delivery: 'P05',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V08',
    title: 'Editor de actividad',
    path: '/actividades/:activityId',
    permission: 'ADMIN_MANAGE',
    delivery: 'P06',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V09',
    title: 'Revisión de tablero',
    path: '/actividades/:activityId/tablero',
    permission: 'ADMIN_MANAGE',
    delivery: 'P06',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V10',
    title: 'Diccionario',
    path: '/diccionario',
    permission: 'ADMIN_MANAGE',
    delivery: 'P04',
    status: 'IMPLEMENTADA',
    nav: { group: 'contenido', label: 'Diccionario' },
  },
  {
    id: 'V11',
    title: 'Editor de término',
    path: '/diccionario/:termId',
    permission: 'ADMIN_MANAGE',
    delivery: 'P04',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V12',
    title: 'Carta de unidad',
    path: '/unidades/:unitId/carta',
    permission: 'ADMIN_MANAGE',
    delivery: 'P07',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V13',
    title: 'Evoluciones de carta',
    path: '/cartas/:cardId/evoluciones',
    permission: 'ADMIN_MANAGE',
    delivery: 'P07',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V14',
    title: 'Jugadores',
    path: '/jugadores',
    permission: 'ADMIN_MANAGE',
    delivery: 'P08',
    status: 'IMPLEMENTADA',
    nav: { group: 'jugadores', label: 'Jugadores' },
  },
  {
    id: 'V15',
    title: 'Expediente del jugador',
    path: '/jugadores/:playerId',
    permission: 'ADMIN_MANAGE',
    delivery: 'P08',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V16',
    title: 'Sanciones de un jugador',
    path: '/jugadores/:playerId/sanciones',
    permission: 'ADMIN_MANAGE',
    delivery: 'P09',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V17',
    title: 'Casos de revisión',
    path: '/revision',
    permission: 'ADMIN_MANAGE',
    delivery: 'P09',
    status: 'IMPLEMENTADA',
    nav: { group: 'jugadores', label: 'Casos de revisión' },
  },
  {
    id: 'V18',
    title: 'Bandeja de privacidad',
    path: '/privacidad',
    permission: 'ADMIN_PRIVACY',
    delivery: 'P10',
    status: 'IMPLEMENTADA',
    nav: { group: 'privacidad', label: 'Solicitudes' },
  },
  {
    id: 'V19',
    title: 'Expediente de privacidad',
    path: '/privacidad/:requestId',
    permission: 'ADMIN_PRIVACY',
    delivery: 'P10',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V20',
    title: 'Documentos legales',
    path: '/documentos-legales',
    permission: 'ADMIN_MANAGE',
    delivery: 'P11',
    status: 'IMPLEMENTADA',
    nav: { group: 'privacidad', label: 'Documentos legales' },
  },
  {
    id: 'V21',
    title: 'Editor legal',
    path: '/documentos-legales/:documentVersionId',
    permission: 'ADMIN_MANAGE',
    delivery: 'P11',
    status: 'IMPLEMENTADA',
    nav: null,
  },
  {
    id: 'V22',
    title: 'Auditoría',
    path: '/auditoria',
    permission: 'ADMIN_AUDIT_READ',
    delivery: 'P11',
    status: 'IMPLEMENTADA',
    nav: { group: 'sistema', label: 'Auditoría' },
  },
  {
    id: 'V23',
    title: 'Mantenimiento',
    path: '/mantenimiento',
    permission: 'ADMIN_AUDIT_READ',
    delivery: 'P11',
    status: 'IMPLEMENTADA',
    nav: { group: 'sistema', label: 'Mantenimiento' },
  },
];

export const navGroupLabels: Record<NavGroup, string> = {
  inicio: 'General',
  contenido: 'Contenido',
  jugadores: 'Jugadores',
  privacidad: 'Privacidad y legal',
  sistema: 'Sistema',
};

export const navGroupOrder: readonly NavGroup[] = [
  'inicio',
  'contenido',
  'jugadores',
  'privacidad',
  'sistema',
];

export function isNavigable(view: ViewDefinition): boolean {
  return view.status !== 'PENDIENTE' && view.nav !== null;
}

export function isImplemented(id: string): boolean {
  const view = viewRegistry.find((candidate) => candidate.id === id);
  return view !== undefined && view.status !== 'PENDIENTE';
}
