import { z } from 'zod';
import type { TermInput } from './api';

export const termFormSchema = z.object({
  nombre: z.string().trim().min(1, 'Escribe un nombre.').max(120, 'Máximo 120 caracteres.'),
  categoria: z.string().trim().min(1, 'Escribe una categoría.').max(120, 'Máximo 120 caracteres.'),
  definicion: z
    .string()
    .trim()
    .min(1, 'Escribe una definición.')
    .max(2000, 'Máximo 2000 caracteres.'),
  ejemplo: z.string().trim().min(1, 'Escribe un ejemplo.').max(2000, 'Máximo 2000 caracteres.'),
  fuenteUrl: z
    .string()
    .trim()
    .refine((value) => value === '' || isHttpUrl(value), 'Escribe una URL válida con https://.'),
});

export type TermForm = z.infer<typeof termFormSchema>;

export const TERM_FIELDS = ['nombre', 'categoria', 'definicion', 'ejemplo', 'fuenteUrl'];

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export function emptyTermForm(): TermForm {
  return { nombre: '', categoria: '', definicion: '', ejemplo: '', fuenteUrl: '' };
}

export function termToForm(term: {
  nombre: string;
  categoria: string;
  definicion: string;
  ejemplo: string;
  fuenteUrl: string | null;
}): TermForm {
  return {
    nombre: term.nombre,
    categoria: term.categoria,
    definicion: term.definicion,
    ejemplo: term.ejemplo,
    fuenteUrl: term.fuenteUrl ?? '',
  };
}

export function formToInput(values: TermForm): TermInput {
  return {
    nombre: values.nombre,
    categoria: values.categoria,
    definicion: values.definicion,
    ejemplo: values.ejemplo,
    fuenteUrl: values.fuenteUrl === '' ? null : values.fuenteUrl,
  };
}
