import { useCallback, useRef } from 'react';
import {
  useMutation,
  useQueryClient,
  type QueryKey,
  type UseMutationResult,
} from '@tanstack/react-query';
import { useReauth } from '@/features/auth/reauth';
import { describeError, type ErrorDescription } from '@/shared/http/describe-error';
import { useIntentKey } from '@/shared/http/idempotency';
import { isApiError } from '@/shared/http/problem';

export type MutationContext = {
  idempotencyKey: string;
};

type Options<TVars, TData> = {
  request: (variables: TVars, context: MutationContext) => Promise<TData>;
  invalidate?: QueryKey[] | ((data: TData, variables: TVars) => QueryKey[]);
  onSuccess?: (data: TData, variables: TVars) => void;
};

export type AdminMutation<TVars, TData> = UseMutationResult<TData, Error, TVars> & {
  description: ErrorDescription | null;
  conflict: boolean;
};

export function useAdminMutation<TVars, TData = void>(
  options: Options<TVars, TData>,
): AdminMutation<TVars, TData> {
  const queryClient = useQueryClient();
  const intent = useIntentKey();
  const { runWithReauth } = useReauth();
  const lastIntent = useRef<string | null>(null);
  const request = options.request;
  const invalidate = options.invalidate;
  const onSuccess = options.onSuccess;

  const mutationFn = useCallback(
    async (variables: TVars) => {
      const signature = JSON.stringify(variables, (_, value: unknown) =>
        value instanceof File ? `${value.name}:${value.size}` : value,
      );
      if (lastIntent.current !== null && lastIntent.current !== signature) intent.renew();
      lastIntent.current = signature;
      const key = intent.current();
      return runWithReauth(() => request(variables, { idempotencyKey: key }));
    },
    [intent, request, runWithReauth],
  );

  const mutation = useMutation<TData, Error, TVars>({
    mutationFn,
    onSuccess: async (data, variables) => {
      intent.renew();
      lastIntent.current = null;
      const keys =
        typeof invalidate === 'function' ? invalidate(data, variables) : (invalidate ?? []);
      await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      onSuccess?.(data, variables);
    },
    onError: (error) => {
      if (isApiError(error)) {
        intent.renew();
        lastIntent.current = null;
      }
    },
  });

  const description = mutation.error ? describeError(mutation.error) : null;
  return Object.assign(mutation, {
    description,
    conflict: description?.kind === 'preconditionFailed',
  });
}
