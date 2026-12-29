import { RotateCcw, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  Link,
  NavigationType,
  useLocation,
  useNavigationType,
  useSearchParams,
} from 'react-router';
import { Button } from '../../components/button';
import { Countdown } from '../../components/countdown';
import { EventTime } from '../../components/event-time';
import { inputClass } from '../../components/field';
import { Message } from '../../components/message';
import { PageTitle } from '../../components/page-title';
import { Pager } from '../../components/pager';
import { StatusLabel } from '../../components/status-label';
import type { AdminEvent } from '../../lib/types';
import { useRefreshEvents } from '../events/use-events';
import { DeleteDialog } from './delete-dialog';
import { type AdminFilter, useAdminEvents, useRestoreEvent } from './use-admin-events';

const filters: { value: AdminFilter; label: string }[] = [
  { value: null, label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'unpublished', label: 'Not published' },
  { value: 'deleted', label: 'Trash' },
];

const photoSummary = (event: AdminEvent) => {
  const kilobytes = event.media.reduce((sum, item) => sum + item.sizeBytes, 0) / 1024;
  const size =
    kilobytes < 1000 ? `${Math.ceil(kilobytes)} KB` : `${(kilobytes / 1024).toFixed(1)} MB`;
  const count = event.media.length;
  return `${count} ${count === 1 ? 'photo' : 'photos'}, ${size}`;
};

function EventRow({
  event,
  clockOffset,
  onDelete,
}: {
  event: AdminEvent;
  clockOffset: number;
  onDelete: () => void;
}) {
  const restore = useRestoreEvent();
  const refresh = useRefreshEvents();
  const cover = event.media[0];
  return (
    <tr className="grid grid-cols-[5rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 border-b border-line py-4 xl:table-row xl:py-0 xl:hover:bg-surface">
      <td className="row-span-2 self-start xl:w-32 xl:py-3 xl:pr-4 xl:pl-3">
        {cover && (
          <img
            src={cover.url}
            alt=""
            width={96}
            height={64}
            loading="lazy"
            className="h-16 w-20 rounded-md bg-line object-cover xl:w-24"
          />
        )}
      </td>
      <th scope="row" className="min-w-0 text-left font-normal xl:py-3 xl:pr-6">
        <span className="block leading-snug font-semibold wrap-anywhere">
          {event.deletedAt ? (
            event.title
          ) : (
            <Link
              to={`${event.status === 'published' ? '' : '/admin'}/events/${event.id}`}
              className="inline-block py-0.5 hover:underline"
            >
              {event.title}
            </Link>
          )}
        </span>
        <span className="block text-sm wrap-anywhere text-muted">
          {event.category.path.join(' / ')}
        </span>
      </th>
      <td className="col-start-2 text-sm xl:pr-6">
        <span className="font-semibold xl:block">{event.createdBy.name}</span>{' '}
        <span className="text-muted">@{event.createdBy.username}</span>
        <span className="block text-muted xl:hidden">{photoSummary(event)}</span>
      </td>
      <td className="hidden pr-6 text-sm whitespace-nowrap text-muted xl:table-cell">
        {photoSummary(event)}
      </td>
      <td className="col-start-2 text-sm xl:pr-6">
        <StatusLabel status={event.deletedAt ? 'deleted' : event.status} />
        {!event.deletedAt && event.status === 'unpublished' && (
          <span className="mt-0.5 block text-muted">
            in{' '}
            <Countdown
              until={event.publishAt.utc}
              clockOffset={clockOffset}
              onEnd={refresh}
              className="text-base text-ink"
            />
          </span>
        )}
      </td>
      <td className="col-start-2 xl:pr-6">
        <EventTime time={event.publishAt} size="row" />
      </td>
      <td className="col-start-3 row-start-1 xl:pr-3 xl:text-right">
        <span className="inline-flex">
          {event.deletedAt && (
            <button
              type="button"
              aria-label={`Restore ${event.title}`}
              title="Restore"
              disabled={restore.isPending}
              onClick={() => restore.mutate(event.id)}
              className="press grid size-11 place-items-center rounded-full text-muted hover:bg-line hover:text-ink"
            >
              <RotateCcw size={18} aria-hidden />
            </button>
          )}
          <button
            type="button"
            aria-label={`Delete ${event.title}`}
            title="Delete"
            onClick={onDelete}
            className="press grid size-11 place-items-center rounded-full text-muted hover:bg-line hover:text-danger"
          >
            <Trash2 size={18} aria-hidden />
          </button>
        </span>
      </td>
    </tr>
  );
}

/** Searches shortly after the last key press, so each letter is not a request of its own. */
function SearchBox({ value, onSearch }: { value: string; onSearch: (search: string) => void }) {
  const [text, setText] = useState(value);
  const wanted = text.trim();
  const { key } = useLocation();
  const wentBack = useNavigationType() === NavigationType.Pop;
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    // The browser's back button can bring back an earlier search.
    if (wentBack) setText(value);
  }
  useEffect(() => {
    if (wanted === value) return;
    const timer = window.setTimeout(() => onSearch(wanted), 300);
    return () => window.clearTimeout(timer);
  }, [wanted, value, onSearch]);
  return (
    <div role="search" className="relative w-full md:w-80">
      <Search
        size={18}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
      />
      <input
        type="search"
        aria-label="Search by title or username"
        placeholder="Title or username"
        value={text}
        maxLength={150}
        onChange={(event) => setText(event.target.value)}
        className={`${inputClass} h-11 pl-11 text-base! placeholder:text-muted`}
      />
    </div>
  );
}

export function AdminEventsPage() {
  const [params, setParams] = useSearchParams();
  const status = filters.find(({ value }) => value === params.get('status'))?.value ?? null;
  const search = params.get('q')?.trim().slice(0, 150) ?? '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const { data, error, refetch, isPlaceholderData } = useAdminEvents(status, page, search);
  const [deleting, setDeleting] = useState<AdminEvent | null>(null);

  const show = (next: AdminFilter, nextPage = 1) =>
    setParams({
      ...(next && { status: next }),
      ...(search && { q: search }),
      ...(nextPage > 1 && { page: String(nextPage) }),
    });

  const searchFor = useCallback(
    (text: string) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (text) next.set('q', text);
          else next.delete('q');
          next.delete('page');
          return next;
        },
        { replace: true, preventScrollReset: true },
      ),
    [setParams],
  );

  return (
    <div className="px-5 py-8 md:px-10 md:py-10">
      <PageTitle>Admin events</PageTitle>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="display text-6xl md:text-8xl">Events</h1>
          <p className="mt-2 text-muted" aria-live="polite">
            {data ? `${data.meta.total} ${data.meta.total === 1 ? 'event' : 'events'}` : 'Loading…'}
          </p>
        </div>
        <div className="flex max-w-full flex-wrap items-center gap-x-6 gap-y-3">
          <SearchBox value={search} onSearch={searchFor} />
          <div role="group" aria-label="Filter by status" className="flex flex-wrap sm:gap-1">
            {filters.map(({ value, label }) => (
              <button
                key={label}
                type="button"
                aria-pressed={value === status}
                onClick={() => show(value)}
                className="press min-h-11 rounded-full px-2.5 font-semibold text-muted hover:text-ink sm:px-4 aria-pressed:bg-ink aria-pressed:text-bg"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && !data && (
        <Message
          title="Events could not be loaded"
          action={<Button onClick={() => void refetch()}>Try again</Button>}
        >
          {error.message}
        </Message>
      )}
      {data?.data.length === 0 && (
        <Message
          title={
            search
              ? `Nothing found for “${search}”`
              : status === 'deleted'
                ? 'The trash is empty'
                : 'No events here'
          }
        >
          {search
            ? 'Check the spelling, or choose another filter.'
            : status
              ? 'Choose another filter to see more events.'
              : 'New events will appear here.'}
        </Message>
      )}
      {data && data.data.length > 0 && (
        <table
          className={`mt-8 block w-full border-t border-ink transition-opacity xl:table ${isPlaceholderData ? 'opacity-60' : ''}`}
        >
          <thead className="hidden text-left text-sm text-muted xl:table-header-group">
            <tr className="border-b border-line">
              <th scope="col" className="py-3 pl-3 font-medium">
                <span className="sr-only">Photo</span>
              </th>
              <th scope="col" className="py-3 font-medium">
                Event
              </th>
              <th scope="col" className="py-3 font-medium">
                Added by
              </th>
              <th scope="col" className="py-3 font-medium">
                Media
              </th>
              <th scope="col" className="py-3 font-medium">
                Status
              </th>
              <th scope="col" className="py-3 font-medium">
                Publish time
              </th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="block xl:table-row-group">
            {data.data.map((event) => (
              <EventRow
                key={event.id}
                event={event}
                clockOffset={data.clockOffset}
                onDelete={() => setDeleting(event)}
              />
            ))}
          </tbody>
        </table>
      )}
      {data && (
        <Pager
          page={page}
          totalPages={data.meta.totalPages}
          onChange={(next) => show(status, next)}
          className="mt-8"
        />
      )}

      {deleting && <DeleteDialog event={deleting} onClose={() => setDeleting(null)} />}
    </div>
  );
}
