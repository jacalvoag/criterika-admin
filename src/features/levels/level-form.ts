import { z } from 'zod';
import type { AdminLevel, LevelUpdate } from './api';

export const levelTypeOptions = [
  { value: 'NORMAL', label: 'Normal' },
  { value: 'FINAL_UNIDAD', label: 'Final de unidad' },
] as const;

export const levelCreateSchema = z.object({
  nombre: z.string().trim().min(1, 'Escribe un nombre.').max(120, 'Máximo 120 caracteres.'),
  tipo: z.enum(['NORMAL', 'FINAL_UNIDAD']),
});

export const levelEditSchema = levelCreateSchema.extend({
  terminosIds: z.array(z.string()).max(100, 'Máximo 100 términos.'),
});

export type LevelCreateForm = z.infer<typeof levelCreateSchema>;
export type LevelEditForm = z.infer<typeof levelEditSchema>;

export const LEVEL_FIELDS = ['nombre', 'tipo', 'terminosIds'];

export function levelToForm(level: AdminLevel): LevelEditForm {
  return { nombre: level.nombre, tipo: level.tipo, terminosIds: [...level.terminosIds] };
}

export function levelPatch(level: AdminLevel, values: LevelEditForm): LevelUpdate {
  const patch: LevelUpdate = {};
  if (values.nombre !== level.nombre) patch.nombre = values.nombre;
  if (values.tipo !== level.tipo) patch.tipo = values.tipo;
  const before = [...level.terminosIds].sort().join(',');
  const after = [...values.terminosIds].sort().join(',');
  if (before !== after) patch.terminosIds = values.terminosIds;
  return patch;
}
