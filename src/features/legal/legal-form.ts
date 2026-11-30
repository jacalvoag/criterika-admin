import { z } from 'zod';
import type { LegalDocument, LegalDocumentInput } from './api';

export const typeLabels: Record<LegalDocument['tipo'], string> = {
  TERMINOS: 'Términos y condiciones',
  AVISO_PRIVACIDAD: 'Aviso de privacidad',
};

export const changeLabels: Record<LegalDocument['tipoCambio'], string> = {
  EDITORIAL: 'Editorial',
  CONTRACTUAL: 'Contractual',
  NUEVA_FINALIDAD: 'Nueva finalidad',
};

export const legalFormSchema = z.object({
  tipo: z.enum(['TERMINOS', 'AVISO_PRIVACIDAD']),
  version: z.string().trim().min(1, 'Indica la versión.').max(40, 'Máximo 40 caracteres.'),
  tipoCambio: z.enum(['EDITORIAL', 'CONTRACTUAL', 'NUEVA_FINALIDAD']),
  contenidoMarkdown: z
    .string()
    .min(50, 'El contenido debe tener al menos 50 caracteres.')
    .max(100000, 'El contenido no puede superar 100000 caracteres.'),
  finalidades: z
    .array(
      z.object({
        purposeId: z
          .string()
          .trim()
          .regex(/^[a-z][a-z0-9_]{2,63}$/, 'Usa minúsculas, números y guion bajo (3 a 64).'),
        descripcion: z
          .string()
          .trim()
          .min(1, 'Describe la finalidad.')
          .max(2000, 'Máximo 2000 caracteres.'),
      }),
    )
    .max(30, 'Máximo 30 finalidades.'),
});

export type LegalForm = z.infer<typeof legalFormSchema>;

export function emptyLegalForm(): LegalForm {
  return {
    tipo: 'TERMINOS',
    version: '',
    tipoCambio: 'EDITORIAL',
    contenidoMarkdown: '',
    finalidades: [],
  };
}

export function documentToForm(document: LegalDocument): LegalForm {
  return {
    tipo: document.tipo,
    version: document.version,
    tipoCambio: document.tipoCambio,
    contenidoMarkdown: document.contenidoMarkdown,
    finalidades: document.finalidades.map((purpose) => ({
      purposeId: purpose.id,
      descripcion: purpose.descripcion,
    })),
  };
}

export function formToInput(values: LegalForm): LegalDocumentInput {
  return {
    tipo: values.tipo,
    version: values.version.trim(),
    tipoCambio: values.tipoCambio,
    contenidoMarkdown: values.contenidoMarkdown,
    finalidades: values.finalidades.map((purpose) => ({
      id: purpose.purposeId.trim(),
      descripcion: purpose.descripcion.trim(),
      necesaria: true as const,
    })),
  };
}

export type LegalStatus = 'BORRADOR' | 'VIGENTE' | 'HISTORICO' | 'PUBLICADO';

export function legalStatuses(
  documents: LegalDocument[],
  complete: boolean,
): Map<string, LegalStatus> {
  const current = new Map<string, string>();
  for (const document of documents) {
    if (!document.publicadoEn) continue;
    const best = documents.find((item) => item.id === current.get(document.tipo));
    if (!best || (best.publicadoEn ?? '') < document.publicadoEn) {
      current.set(document.tipo, document.id);
    }
  }
  const result = new Map<string, LegalStatus>();
  for (const document of documents) {
    if (!document.publicadoEn) result.set(document.id, 'BORRADOR');
    else if (!complete) result.set(document.id, 'PUBLICADO');
    else
      result.set(document.id, current.get(document.tipo) === document.id ? 'VIGENTE' : 'HISTORICO');
  }
  return result;
}
