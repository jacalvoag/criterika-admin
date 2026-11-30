import type { Schema } from '@/api/types';
import { apiRequest } from '@/shared/http/client';

export type MediaInfo = Schema<'MediaInfo'>;
export type MediaUse = 'CARTA_BASE' | 'EVOLUCION' | 'ILUSTRACION_UNIDAD';

export const MEDIA_MAX_BYTES = 5 * 1024 * 1024;
export const MEDIA_ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;

export async function uploadMedia(file: File, uso: MediaUse, idempotencyKey: string) {
  const formData = new FormData();
  formData.append('archivo', file);
  formData.append('uso', uso);
  const response = await apiRequest<MediaInfo>({
    path: '/admin/media',
    method: 'POST',
    formData,
    idempotencyKey,
  });
  return response.data;
}

export async function deleteMedia(mediaId: string, idempotencyKey: string) {
  await apiRequest({
    path: `/admin/media/${encodeURIComponent(mediaId)}`,
    method: 'DELETE',
    idempotencyKey,
  });
}

export function validateLocalFile(file: File): string | null {
  if (!(MEDIA_ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
    return 'Usa una imagen PNG, JPEG o WebP.';
  }
  if (file.size > MEDIA_MAX_BYTES) {
    return 'La imagen supera el máximo de 5 MiB.';
  }
  return null;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
}
