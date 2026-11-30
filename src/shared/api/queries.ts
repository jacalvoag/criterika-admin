import {
  useInfiniteQuery,
  useQuery,
  type QueryKey,
  type UseInfiniteQueryResult,
} from '@tanstack/react-query';
import { apiRequest, type QueryValue } from '@/shared/http/client';

export type Resource<T> = {
  data: T;
  etag: string | null;
};

export function useAdminResource<T>(
  key: QueryKey,
  path: string,
  options: { enabled?: boolean } = {},
) {
  return useQuery<Resource<T>>({
    queryKey: key,
    enabled: options.enabled ?? true,
    queryFn: async ({ signal }) => {
      const response = await apiRequest<T>({ path, signal });
      return { data: response.data, etag: response.etag };
    },
  });
}

export type CursorPage<T> = {
  items: T[];
  nextCursor: string | null;
};

export function useCursorList<T, P extends CursorPage<T> = CursorPage<T>>(
  key: QueryKey,
  path: string,
  params: Record<string, QueryValue> = {},
  options: { enabled?: boolean } = {},
): UseInfiniteQueryResult<{ pages: P[]; pageParams: unknown[] }> & {
  items: T[];
} {
  const query = useInfiniteQuery({
    queryKey: [...key, params],
    enabled: options.enabled ?? true,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam, signal }) => {
      const response = await apiRequest<P>({
        path,
        signal,
        query: { limit: 20, ...params, cursor: pageParam },
      });
      return response.data;
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  return Object.assign(query, { items });
}
