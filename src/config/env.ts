import { z } from 'zod';

const envSchema = z.object({
  VITE_API_BASE_URL: z
    .string()
    .trim()
    .min(1)
    .refine((value) => !/^[a-z][a-z0-9+.-]*:\/\/[^/]*@/i.test(value), {
      message: 'La URL de la API no debe incluir credenciales.',
    })
    .transform((value) => value.replace(/\/+$/, '')),
});

export type AppEnv = {
  apiBaseUrl: string;
};

export function readEnv(raw: Record<string, unknown>): AppEnv {
  const parsed = envSchema.safeParse({
    VITE_API_BASE_URL: raw.VITE_API_BASE_URL ?? '/api/v1',
  });

  if (!parsed.success) {
    throw new Error(`Configuración pública inválida: ${parsed.error.issues[0]?.message ?? ''}`);
  }

  return { apiBaseUrl: parsed.data.VITE_API_BASE_URL };
}

export const env: AppEnv = readEnv(import.meta.env);
