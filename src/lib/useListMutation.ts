import { useMutation, useQueryClient } from '@tanstack/react-query';

/**
 * Optimistic write over a cached list: applied on tap, rolled back on failure,
 * never followed by a refetch (polling and window focus reconcile).
 */
export function useListMutation<Item, Input>(
  key: string[],
  write: (input: Input) => Promise<void>,
  apply: (list: Item[], input: Input) => Item[],
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: write,
    onMutate: async (input: Input) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<Item[]>(key);
      client.setQueryData<Item[]>(key, (list) => apply(list ?? [], input));
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
    },
  });
}
