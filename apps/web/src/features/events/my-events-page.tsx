import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '../../components/button';
import { Countdown } from '../../components/countdown';
import { EventTime } from '../../components/event-time';
import { Message } from '../../components/message';
import { PageTitle } from '../../components/page-title';
import { Pager } from '../../components/pager';
import { useTone } from '../../lib/tone';
import type { PortalEvent } from '../../lib/types';
import { DeleteOwnDialog } from './delete-own-dialog';
import { EventLink, useMorph } from './event-link';
import { CategoryPath, Picture } from './picture';
import { PosterWall } from './poster';
import { useOwnLiveEvents, useRefreshEvents, useWaitingEvents } from './use-events';

function DeleteButton({ event, onDelete }: { event: PortalEvent; onDelete: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Delete ${event.title}`}
      title="Delete"
      onClick={onDelete}
      className="press relative z-10 grid size-11 shrink-0 place-items-center rounded-full border border-white/50 text-white hover:bg-white hover:text-black"
    >
      <Trash2 size={18} aria-hidden />
    </button>
  );
}

/** Waits in black and white. At the moment the event goes live, colour is drawn across it. */
function WaitingRow({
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
  const photo = event.media[0];
  const tone = useTone(photo?.url);
  const morph = useMorph(event.id);
  return (
    <li
      className="tone relative isolate overflow-hidden rounded-box bg-tone-deep text-white"
      style={tone.style}
    >
      <Picture
        photo={photo}
        look={live ? 'going-live' : 'mono'}
        morph={morph}
        onLoad={tone.onLoad}
        className="absolute! inset-0 -z-20"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-r from-tone-deep/90 to-tone-deep/35"
      />
      <div className="flex min-h-80 flex-col justify-between gap-10 p-5 md:p-8">
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <h3 className="display text-4xl wrap-anywhere md:text-6xl">
              <EventLink id={event.id}>{event.title}</EventLink>
            </h3>
            <CategoryPath path={event.category.path} className="mt-3 text-tone-light" />
          </div>
          <DeleteButton event={event} onDelete={onDelete} />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          {live ? (
            <p
              role="status"
              className="display rounded-box bg-signal px-4 py-3 text-6xl text-on-signal md:text-8xl"
            >
              Live now
            </p>
          ) : (
            <Countdown
              until={event.publishAt.utc}
              clockOffset={clockOffset}
              onEnd={onEnd}
              className="text-[16vw] md:text-9xl"
            />
          )}
          <EventTime time={event.publishAt} size="card" />
        </div>
      </div>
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
    <div className="pt-8 md:pt-14">
      <PageTitle>My events</PageTitle>
      <h1 className="display px-5 text-7xl md:px-10 md:text-9xl">My events</h1>

      {!ready && !error && (
        <div
          role="status"
          aria-label="Loading your events"
          className="mx-3 mt-8 h-80 rounded-box bg-surface motion-safe:animate-pulse md:mx-4"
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
              className="press inline-flex min-h-12 items-center rounded-full bg-ink px-6 font-semibold text-bg"
            >
              Add your first event
            </Link>
          }
        >
          Choose when it goes live, and count down to that moment here.
        </Message>
      )}

      {ready && board.length > 0 && (
        <section aria-labelledby="waiting-title" className="mt-10">
          <h2 id="waiting-title" className="px-5 pb-5 text-xl font-semibold md:px-10">
            Waiting to go live
            {total > waitingEvents.length && ` (the next ${waitingEvents.length} of ${total})`}
          </h2>
          <ul className="grid gap-3 px-3 md:gap-4 md:px-4">
            {board.map((event) => (
              <WaitingRow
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
        <section aria-labelledby="live-title" className="mt-16">
          <h2 id="live-title" className="px-5 pb-5 text-xl font-semibold md:px-10">
            Live
          </h2>
          <PosterWall
            events={others}
            actionFor={(event) => (
              <DeleteButton event={event} onDelete={() => setDeleting(event)} />
            )}
          />
        </section>
      )}
      {ready && (
        <Pager
          page={page}
          totalPages={live.data.meta.totalPages}
          onChange={(next) => setParams({ page: String(next) })}
          labels={['Newer', 'Older']}
          className="justify-center pt-14"
        />
      )}
      {deleting && <DeleteOwnDialog event={deleting} onClose={() => setDeleting(null)} />}
    </div>
  );
}
