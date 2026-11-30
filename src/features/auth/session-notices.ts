import type { SessionNotice } from './session-manager';

export type NoticeContent = {
  tone: 'warning' | 'success' | 'info';
  title: string;
  text: string;
};

export function describeSessionNotice(notice: SessionNotice): NoticeContent | null {
  switch (notice) {
    case 'expired':
      return {
        tone: 'warning',
        title: 'Tu sesión venció',
        text: 'Inicia sesión de nuevo para continuar. Los datos de la sesión anterior se eliminaron de este navegador.',
      };
    case 'revoked':
      return {
        tone: 'warning',
        title: 'Tu sesión fue cerrada',
        text: 'El servidor cerró esta sesión. Inicia sesión de nuevo.',
      };
    case 'unauthorized':
      return {
        tone: 'warning',
        title: 'Sesión no válida',
        text: 'No se pudo renovar tu sesión. Inicia sesión de nuevo.',
      };
    case 'logout':
      return {
        tone: 'success',
        title: 'Sesión cerrada',
        text: 'Cerraste sesión correctamente.',
      };
    case 'logout-unconfirmed':
      return {
        tone: 'warning',
        title: 'Cierre de sesión sin confirmar',
        text: 'Se eliminaron los datos de este navegador, pero el servidor no confirmó el cierre. Si usas un equipo compartido, vuelve a intentar cerrar sesión cuando haya conexión.',
      };
    default:
      return null;
  }
}
