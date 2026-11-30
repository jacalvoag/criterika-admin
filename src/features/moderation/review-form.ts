import { z } from 'zod';

export const resolutionSchema = z
  .object({
    resultado: z.enum(['DESCARTADO', 'CORREGIDO']),
    motivo: z
      .string()
      .trim()
      .min(10, 'Escribe entre 10 y 500 caracteres.')
      .max(500, 'Escribe entre 10 y 500 caracteres.'),
    correcciones: z.string(),
  })
  .superRefine((values, context) => {
    const ids = parseCorrectionIds(values.correcciones);
    if (ids.length > 20) {
      context.addIssue({
        code: 'custom',
        path: ['correcciones'],
        message: 'Máximo 20 correcciones.',
      });
    }
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: 'custom',
        path: ['correcciones'],
        message: 'Hay identificadores repetidos.',
      });
    }
    if (ids.some((id) => !z.uuid().safeParse(id).success)) {
      context.addIssue({
        code: 'custom',
        path: ['correcciones'],
        message: 'Cada línea debe ser un identificador válido.',
      });
    }
    if (values.resultado === 'CORREGIDO' && ids.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['correcciones'],
        message: 'Para marcar el caso como corregido indica al menos una corrección aplicada.',
      });
    }
  });

export type ResolutionForm = z.infer<typeof resolutionSchema>;

export function parseCorrectionIds(raw: string): string[] {
  return raw
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter((item) => item !== '');
}
