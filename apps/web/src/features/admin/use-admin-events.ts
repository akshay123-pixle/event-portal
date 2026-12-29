import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { AdminEvent } from '../../lib/types';
import { fetchEvents, REFRESH_MS, useEventChange } from '../events/use-events';

export type AdminFilter = 'published' | 'unpublished' | 'deleted' | null;
export type DeleteMode = 'temporary' | 'permanent';

export const useAdminEvents = (status: AdminFilter, page: number, search: string) =>
  useQuery({
    queryKey: ['events', 'admin', status, page, search],
    queryFn: () =>
      fetchEvents<AdminEvent>(
        `/admin/events?${new URLSearchParams({
          limit: '20',
          page: String(page),
          ...(status && { status }),
          ...(search && { q: search }),
        }).toString()}`,
      ),
    refetchInterval: REFRESH_MS,
    placeholderData: keepPreviousData,
  });

export const useDeleteEvent = () =>
  useEventChange(({ id, mode }: { id: string; mode: DeleteMode }) =>
    api(`/admin/events/${id}?mode=${mode}`, { method: 'DELETE' }),
  );

export const useRestoreEvent = () =>
  useEventChange((id: string) => api(`/admin/events/${id}/restore`, { method: 'POST' }));
