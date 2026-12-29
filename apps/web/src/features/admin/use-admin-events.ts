import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { AdminEvent } from '../../lib/types';
import { fetchEvents, REFRESH_MS, useEventChange } from '../events/use-events';

export type AdminFilter = 'published' | 'unpublished' | 'deleted' | null;
export type DeleteMode = 'temporary' | 'permanent';

export const useAdminEvents = (status: AdminFilter, page: number) =>
  useQuery({
    queryKey: ['events', 'admin', status, page],
    queryFn: () =>
      fetchEvents<AdminEvent>(
        `/admin/events?limit=20&page=${page}${status ? `&status=${status}` : ''}`,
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
