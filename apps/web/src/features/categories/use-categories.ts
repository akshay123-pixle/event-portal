import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { Category } from '../../lib/types';

const categoriesKey = ['categories'];

export const useCategories = () =>
  useQuery({
    queryKey: categoriesKey,
    queryFn: async () => (await api<{ data: Category[] }>('/categories')).data,
  });

export function useAddCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; parentId: string | null }) =>
      api<{ data: Category }>('/admin/categories', { method: 'POST', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoriesKey }),
  });
}

/** Every category in reading order: each parent is followed by everything inside it. */
export function flattenCategories(roots: Category[]): Category[] {
  const result: Category[] = [];
  const pending = [...roots].reverse();
  for (let next = pending.pop(); next; next = pending.pop()) {
    result.push(next);
    pending.push(...[...next.children].reverse());
  }
  return result;
}
