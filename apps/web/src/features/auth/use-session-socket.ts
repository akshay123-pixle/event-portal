import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { authKey, type AuthState, startSession } from './session';

const RECHECK_DELAY_MS = 1000;

/** Logs this browser out the moment the account is logged in from another one. */
export function useSessionSocket() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = io();
    let timer: number | undefined;

    socket.on('session:replaced', ({ replacedAt }: { replacedAt: string }) => {
      startSession(queryClient, { user: null, replacedAt });
    });

    // The session ended in another way, such as logging out, or logging in again, in another tab.
    // Wait for the browser to store any new cookie, then ask the server who is logged in.
    const recheck = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: authKey }).then(() => {
          if (queryClient.getQueryData<AuthState>(authKey)?.user) socket.connect();
        });
      }, RECHECK_DELAY_MS);
    };
    socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') recheck();
    });
    // Lost connections are retried automatically. A refused one is not, so find out why.
    socket.on('connect_error', () => {
      if (!socket.active) recheck();
    });

    return () => {
      window.clearTimeout(timer);
      socket.disconnect();
    };
  }, [queryClient]);
}
