import { z } from 'zod';

const instant = z.iso.datetime({ offset: true });

export const adminIdentitySchema = z.object({
  id: z.uuid(),
  nombre: z.string().min(1).max(120),
  rol: z.literal('ADMINISTRADOR'),
});

export const adminSessionSchema = z.object({
  accessToken: z.string().min(32).max(4096),
  tokenType: z.literal('Bearer'),
  accessExpiresIn: z.number().int().min(1).max(900),
  sessionExpiresAt: instant,
  sessionId: z.uuid(),
  administrador: adminIdentitySchema,
});

export const challengeSchema = z.object({
  id: z.uuid(),
  expiraEn: instant,
  reenvioDisponibleEn: instant,
  vigenciaSegundos: z.number().int(),
  maximoIntentos: z.number().int(),
});

export const reauthenticationSchema = z.object({
  confirmadaEn: instant,
  validaHasta: instant,
});

export type AdminIdentity = z.infer<typeof adminIdentitySchema>;
export type AdminSession = z.infer<typeof adminSessionSchema>;
export type Challenge = z.infer<typeof challengeSchema>;
export type Reauthentication = z.infer<typeof reauthenticationSchema>;

export const credentialsFormSchema = z.object({
  correo: z
    .string()
    .trim()
    .min(1, 'Escribe tu correo.')
    .max(254, 'El correo es demasiado largo.')
    .pipe(z.email('Escribe un correo válido.')),
  contrasena: z
    .string()
    .min(1, 'Escribe tu contraseña.')
    .min(12, 'La contraseña tiene al menos 12 caracteres.')
    .max(128, 'La contraseña tiene como máximo 128 caracteres.'),
});

export const codeFormSchema = z.object({
  codigo: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, ''))
    .pipe(z.string().regex(/^[0-9]{6}$/, 'El código tiene seis dígitos.')),
});

export const reauthFormSchema = z.object({
  contrasena: credentialsFormSchema.shape.contrasena,
});

export type CredentialsForm = z.infer<typeof credentialsFormSchema>;
export type CodeForm = z.infer<typeof codeFormSchema>;
export type ReauthForm = z.infer<typeof reauthFormSchema>;
