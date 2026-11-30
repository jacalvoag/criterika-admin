import { z } from 'zod';

export const cardFormSchema = z.object({
  nombre: z.string().trim().min(1, 'Escribe un nombre.').max(120, 'Máximo 120 caracteres.'),
  descripcion: z
    .string()
    .trim()
    .min(1, 'Escribe una descripción.')
    .max(2000, 'Máximo 2000 caracteres.'),
  imagenBaseMediaId: z.string().nullable(),
});

export type CardForm = z.infer<typeof cardFormSchema>;

export const CARD_FIELDS = ['nombre', 'descripcion', 'imagenBaseMediaId'];
