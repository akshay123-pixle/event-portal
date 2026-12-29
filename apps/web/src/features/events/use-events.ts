import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { EventPage, PortalEvent } from '../../lib/types';

/** Newly published events appear without a reload. */
export const REFRESH_MS = 30_000;

/** How far the server's clock is ahead, so countdowns ignore a wrong clock on this device. */
const offsetFrom = (serverTime: string) => new Date(serverTime).getTime() - Date.now();

export async function fetchEvents<T = PortalEvent>(path: string) {
  const page = await api<EventPage<T>>(path);
  return { ...page, clockOffset: offsetFrom(page.meta.serverTime) };
}

export const useEvents = (page: number) =>
  useQuery({
    queryKey: ['events', 'published', page],
    queryFn: () => fetchEvents(`/events?page=${page}`),
    refetchInterval: REFRESH_MS,
    placeholderData: keepPreviousData,
  });

/** This user's waiting events, the soonest first. */
export const useWaitingEvents = () =>
  useQuery({
    queryKey: ['events', 'mine', 'unpublished'],
    queryFn: () => fetchEvents('/events/mine?status=unpublished&limit=50'),
  });

export const useOwnLiveEvents = (page: number) =>
  useQuery({
    queryKey: ['events', 'mine', 'published', page],
    queryFn: () => fetchEvents(`/events/mine?status=published&page=${page}`),
    placeholderData: keepPreviousData,
  });

export const useEvent = (id: string) =>
  useQuery({
    queryKey: ['events', 'one', id],
    queryFn: async () => {
      const { data, meta } = await api<{ data: PortalEvent; meta: { serverTime: string } }>(
        `/events/${encodeURIComponent(id)}`,
      );
      return { event: data, clockOffset: offsetFrom(meta.serverTime) };
    },
  });

/** Reloads every list, for example when a countdown ends. */
export function useRefreshEvents() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: ['events'] });
}

/** Runs a change, then reloads every list that could show it. */
export function useEventChange<Input, Result>(change: (input: Input) => Promise<Result>) {
  const refresh = useRefreshEvents();
  return useMutation({ mutationFn: change, onSuccess: refresh });
}

export const useCreateEvent = () =>
  useEventChange((form: FormData) =>
    api<{ data: PortalEvent }>('/events', { method: 'POST', body: form }),
  );

export const useDeleteOwnEvent = () =>
  useEventChange((id: string) => api(`/events/${id}`, { method: 'DELETE' }));
