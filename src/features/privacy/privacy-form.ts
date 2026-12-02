import { z } from 'zod';
import type { ServerFieldMap } from '@/shared/forms/server-paths';
import type { IdentityCheckInput, PrivacyExtensionInput, PrivacyResolutionInput } from './api';

const reason = z
  .string()
  .trim()
  .min(10, 'Escribe entre 10 y 500 caracteres.')
  .max(500, 'Escribe entre 10 y 500 caracteres.');

export function splitLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter((item) => item !== '');
}

function uuidLines(raw: string, max: number, path: string, context: z.RefinementCtx) {
  const items = splitLines(raw);
  if (items.length > max) {
    context.addIssue({ code: 'custom', path: [path], message: `Máximo ${max} identificadores.` });
  }
  if (new Set(items).size !== items.length) {
    context.addIssue({ code: 'custom', path: [path], message: 'Hay identificadores repetidos.' });
  }
  if (items.some((item) => !z.uuid().safeParse(item).success)) {
    context.addIssue({
      code: 'custom',
      path: [path],
      message: 'Cada línea debe ser un identificador válido.',
    });
  }
}

export const identitySchema = z
  .object({
    resultado: z.enum(['VERIFICADA', 'REQUIERE_EVIDENCIA', 'NO_ACREDITADA']),
    motivo: reason,
    evidencias: z.string(),
  })
  .superRefine((values, context) => uuidLines(values.evidencias, 5, 'evidencias', context));

export type IdentityForm = z.infer<typeof identitySchema>;

export function toIdentityInput(values: IdentityForm): IdentityCheckInput {
  return {
    resultado: values.resultado,
    motivo: values.motivo.trim(),
    evidenciasMediaIds: splitLines(values.evidencias),
  };
}

export const messageSchema = z.object({
  mensaje: z.string().trim().min(1, 'Escribe un mensaje.').max(2000, 'Máximo 2000 caracteres.'),
});

export type MessageForm = z.infer<typeof messageSchema>;

export const extensionSchema = z.object({
  fase: z.enum(['RESPUESTA', 'EJECUCION']),
  motivo: reason,
});

export type ExtensionForm = z.infer<typeof extensionSchema>;

export function toExtensionInput(values: ExtensionForm): PrivacyExtensionInput {
  return { fase: values.fase, motivo: values.motivo.trim() };
}

const correctionSchema = z.object({
  campo: z.enum(['NOMBRE', 'APELLIDOS', 'FECHA_NACIMIENTO', 'CORREO']),
  valor: z.string().trim().min(1, 'Indica el valor.').max(254, 'Valor demasiado largo.'),
});

export const resolutionSchema = z
  .object({
    resultado: z.enum(['PROCEDENTE', 'PARCIAL', 'IMPROCEDENTE']),
    motivo: z.string().trim().min(10, 'Escribe al menos 10 caracteres.').max(2000, 'Máximo 2000.'),
    fundamento: z
      .string()
      .trim()
      .min(10, 'Escribe al menos 10 caracteres.')
      .max(2000, 'Máximo 2000.'),
    rectificaciones: z.array(correctionSchema).max(4, 'Máximo 4 rectificaciones.'),
    finalidades: z.string(),
    bloqueoHasta: z.string(),
    datosConservados: z.string(),
  })
  .superRefine((values, context) => {
    const purposes = splitLines(values.finalidades);
    if (purposes.length > 30 || new Set(purposes).size !== purposes.length) {
      context.addIssue({
        code: 'custom',
        path: ['finalidades'],
        message: 'Máximo 30 finalidades, sin repetir.',
      });
    }
    const kept = splitLines(values.datosConservados);
    if (kept.length > 30 || kept.some((item) => item.length > 300)) {
      context.addIssue({
        code: 'custom',
        path: ['datosConservados'],
        message: 'Máximo 30 líneas de hasta 300 caracteres.',
      });
    }
    values.rectificaciones.forEach((item, index) => {
      if (item.campo === 'CORREO' && !z.email().safeParse(item.valor).success) {
        context.addIssue({
          code: 'custom',
          path: ['rectificaciones', index, 'valor'],
          message: 'Correo no válido.',
        });
      }
      if (item.campo === 'FECHA_NACIMIENTO' && !/^\d{4}-\d{2}-\d{2}$/.test(item.valor)) {
        context.addIssue({
          code: 'custom',
          path: ['rectificaciones', index, 'valor'],
          message: 'Usa el formato AAAA-MM-DD.',
        });
      }
    });
  });

export type ResolutionForm = z.infer<typeof resolutionSchema>;

export function toResolutionInput(values: ResolutionForm): PrivacyResolutionInput {
  return {
    resultado: values.resultado,
    motivo: values.motivo.trim(),
    fundamento: values.fundamento.trim(),
    rectificacionesAprobadas: values.rectificaciones.map((item) => ({
      campo: item.campo,
      valor: item.valor.trim(),
    })) as PrivacyResolutionInput['rectificacionesAprobadas'],
    finalidadesAfectadasIds: splitLines(values.finalidades),
    bloqueoHasta: values.bloqueoHasta ? new Date(values.bloqueoHasta).toISOString() : null,
    datosConservados: splitLines(values.datosConservados),
  };
}

export const IDENTITY_SERVER_FIELDS: ServerFieldMap = [
  'resultado',
  'motivo',
  { server: 'evidenciasMediaIds', form: 'evidencias' },
  { server: 'evidenciasMediaIds.*', form: 'evidencias' },
];

export const MESSAGE_SERVER_FIELDS: ServerFieldMap = ['mensaje'];

export const EXTENSION_SERVER_FIELDS: ServerFieldMap = ['fase', 'motivo'];

export const RESOLUTION_SERVER_FIELDS: ServerFieldMap = [
  'resultado',
  'motivo',
  'fundamento',
  { server: 'finalidadesAfectadasIds', form: 'finalidades' },
  { server: 'finalidadesAfectadasIds.*', form: 'finalidades' },
  'bloqueoHasta',
  'datosConservados',
  { server: 'datosConservados.*', form: 'datosConservados' },
  { server: 'rectificacionesAprobadas', form: 'rectificaciones.root' },
  { server: 'rectificacionesAprobadas.*.campo', form: 'rectificaciones.*.campo' },
  { server: 'rectificacionesAprobadas.*.valor', form: 'rectificaciones.*.valor' },
];
