import type { QueryClient } from '@tanstack/react-query';
import type { User } from '../../lib/types';

export interface AuthState {
  user: User | null;
  /** When another browser took over this login, if that is why the user is logged out. */
  replacedAt: string | null;
}

export const authKey = ['auth'];

/** Stores who is logged in now and forgets everything loaded for the previous user. */
export function startSession(queryClient: QueryClient, state: AuthState) {
  queryClient.setQueryData<AuthState>(authKey, state);
  queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== authKey[0] });
}
