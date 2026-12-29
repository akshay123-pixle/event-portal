import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext } from 'react';
import { api, ApiError } from '../../lib/api';
import type { User } from '../../lib/types';
import { authKey, type AuthState, startSession } from './session';

export const useAuth = () =>
  useQuery({
    queryKey: authKey,
    staleTime: Infinity,
    queryFn: async (): Promise<AuthState> => {
      try {
        const { data } = await api<{ data: { user: User } }>('/auth/me');
        return { user: data.user, replacedAt: null };
      } catch (err) {
        if (!(err instanceof ApiError) || err.status !== 401) throw err;
        const { replacedAt } = err.details;
        return { user: null, replacedAt: typeof replacedAt === 'string' ? replacedAt : null };
      }
    },
  });

/**
 * Set once, around every page behind the login. Pages must not read the user from the query: it
 * empties on logout a moment before the pages are taken away.
 */
export const UserContext = createContext<User | null>(null);

/** The logged-in user. Only for pages behind the login. */
export function useUser(): User {
  const user = useContext(UserContext);
  if (!user) throw new Error('useUser was used outside the logged-in pages');
  return user;
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { username: string; password: string }) =>
      api<{ data: { user: User } }>('/auth/login', { method: 'POST', body }),
    onSuccess: ({ data }) => startSession(queryClient, { user: data.user, replacedAt: null }),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api('/auth/logout', { method: 'POST' }),
    onSuccess: () => startSession(queryClient, { user: null, replacedAt: null }),
  });
}

/** Every time on the page comes from the server, so changing the zone reloads the events. */
export function useChangeTimezone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (timezone: string) =>
      api<{ data: { user: User } }>('/users/me/timezone', { method: 'PATCH', body: { timezone } }),
    onSuccess: async ({ data }) => {
      queryClient.setQueryData<AuthState>(authKey, { user: data.user, replacedAt: null });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}
