import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '../../components/button';
import { Countdown } from '../../components/countdown';
import { EventTime } from '../../components/event-time';
import { Message } from '../../components/message';
import { PageTitle } from '../../components/page-title';
import { Pager } from '../../components/pager';
import type { PortalEvent } from '../../lib/types';
import { DeleteOwnDialog } from './delete-own-dialog';
import { CategoryPath, Picture } from './picture';
import { useOwnLiveEvents, useRefreshEvents, useWaitingEvents } from './use-events';

function DeleteButton({ event, onDelete }: { event: PortalEvent; onDelete: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Delete ${event.title}`}
      title="Delete"
      onClick={onDelete}
      className="press relative z-10 grid size-11 shrink-0 place-items-center rounded-sign opacity-75 hover:opacity-100"
    >
      <Trash2 size={18} aria-hidden />
    </button>
  );
}

/** One line of the departures board. It turns yellow at the moment its event goes live. */
function BoardRow({
  event,
  clockOffset,
  onEnd,
  onDelete,
}: {
  event: PortalEvent;
  clockOffset: number;
  onEnd: () => void;
  onDelete: () => void;
}) {
  const live = event.status === 'published';
  return (
    <li className="border-b border-white/15 last:border-0">
      <div
        className={`relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-4 px-5 py-6 md:px-8 lg:grid-cols-[minmax(0,1fr)_14rem_17rem_auto] ${live ? 'go-live bg-signal text-on-signal' : ''}`}
      >
        <div className="min-w-0">
          <h3 className="sign text-2xl wrap-anywhere">
            <Link to={`/events/${event.id}`} className="after:absolute after:inset-0">
              {event.title}
            </Link>
          </h3>
          <p className="mt-1.5 text-sm wrap-anywhere opacity-75">
            {event.category.path.join(' / ')}
          </p>
        </div>
        <div className="col-start-1 lg:col-start-2">
          <EventTime time={event.publishAt} size="row" />
        </div>
        <div className="col-start-1 text-4xl lg:col-start-3 lg:text-right">
          {live ? (
            <p role="status" className="sign">
              Live now
            </p>
          ) : (
            <Countdown until={event.publishAt.utc} clockOffset={clockOffset} onEnd={onEnd} />
          )}
        </div>
        <div className="col-start-2 row-start-1 lg:col-start-4">
          <DeleteButton event={event} onDelete={onDelete} />
        </div>
      </div>
    </li>
  );
}

function LiveRow({ event, onDelete }: { event: PortalEvent; onDelete: () => void }) {
  return (
    <li className="group relative grid grid-cols-[6rem_minmax(0,1fr)_auto] items-start gap-x-4 border-b border-line py-6 md:grid-cols-[15rem_minmax(0,1fr)_auto] md:gap-x-8">
      <Picture photo={event.media[0]} className="aspect-[3/2]" />
      <div className="flex min-w-0 flex-col gap-2 md:gap-3">
        <h3 className="sign text-xl wrap-anywhere md:text-3xl">
          <Link to={`/events/${event.id}`} className="after:absolute after:inset-0">
            {event.title}
          </Link>
        </h3>
        <EventTime time={event.publishAt} size="row" />
        <CategoryPath path={event.category.path} />
      </div>
      <DeleteButton event={event} onDelete={onDelete} />
    </li>
  );
}

/** Remembers which events were waiting, so one that goes live stays on the board to be seen. */
function useSeenWaiting(waiting: PortalEvent[]) {
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const added = waiting.filter((event) => !seen.has(event.id));
  if (added.length > 0) setSeen(new Set([...seen, ...added.map((event) => event.id)]));
  return seen;
}

const nothing: PortalEvent[] = [];

export function MyEventsPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const waiting = useWaitingEvents();
  const live = useOwnLiveEvents(page);
  const refresh = useRefreshEvents();
  const [deleting, setDeleting] = useState<PortalEvent | null>(null);

  const waitingEvents = waiting.data?.data ?? nothing;
  const seen = useSeenWaiting(waitingEvents);
  const waitingIds = new Set(waitingEvents.map((event) => event.id));
  const liveEvents = (live.data?.data ?? nothing).filter((event) => !waitingIds.has(event.id));
  const justLive = liveEvents.filter((event) => seen.has(event.id));
  const board = [...justLive, ...waitingEvents];
  const others = liveEvents.filter((event) => !seen.has(event.id));

  const error = waiting.error ?? live.error;
  const ready = waiting.data && live.data;
  const total = waiting.data?.meta.total ?? 0;

  return (
    <div className="mx-auto max-w-[1600px] py-8 md:px-10 md:py-12">
      <PageTitle>My events</PageTitle>
      <h1 className="sign px-5 text-4xl md:px-0 md:text-5xl">My events</h1>

      {!ready && !error && (
        <div
          role="status"
          aria-label="Loading your events"
          className="mt-8 h-64 bg-line motion-safe:animate-pulse"
        />
      )}
      {!ready && error && (
        <Message
          title="Your events could not be loaded"
          action={
            <Button
              onClick={() => {
                void waiting.refetch();
                void live.refetch();
              }}
            >
              Try again
            </Button>
          }
        >
          {error.message}
        </Message>
      )}
      {ready && board.length + liveEvents.length === 0 && page === 1 && (
        <Message
          title="You have not added an event yet"
          action={
            <Link
              to="/events/new"
              className="press inline-flex min-h-12 items-center rounded-sign bg-signal px-5 font-semibold text-on-signal"
            >
              Add your first event
            </Link>
          }
        >
          Choose when it goes live, and count down to that moment here.
        </Message>
      )}

      {ready && board.length > 0 && (
        <section aria-labelledby="waiting-title" className="mt-8 bg-board text-on-board">
          <h2
            id="waiting-title"
            className="border-b border-white/15 px-5 py-4 text-board-muted md:px-8"
          >
            Waiting to go live
            {total > waitingEvents.length && ` (the next ${waitingEvents.length} of ${total})`}
          </h2>
          <ul>
            {board.map((event) => (
              <BoardRow
                key={event.id}
                event={event}
                clockOffset={waiting.data.clockOffset}
                onEnd={refresh}
                onDelete={() => setDeleting(event)}
              />
            ))}
          </ul>
        </section>
      )}
      {ready && others.length > 0 && (
        <section aria-labelledby="live-title" className="mt-14 px-5 md:px-0">
          <h2 id="live-title" className="sign border-b-2 border-ink pb-4 text-2xl">
            Live
          </h2>
          <ul>
            {others.map((event) => (
              <LiveRow key={event.id} event={event} onDelete={() => setDeleting(event)} />
            ))}
          </ul>
        </section>
      )}
      {ready && (
        <Pager
          page={page}
          totalPages={live.data.meta.totalPages}
          onChange={(next) => setParams({ page: String(next) })}
          labels={['Newer', 'Older']}
          className="mt-10 px-5 md:px-0"
        />
      )}
      {deleting && <DeleteOwnDialog event={deleting} onClose={() => setDeleting(null)} />}
    </div>
  );
}
