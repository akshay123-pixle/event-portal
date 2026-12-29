import { Link, useSearchParams } from 'react-router';
import { Button } from '../../components/button';
import { Countdown } from '../../components/countdown';
import { EventTime } from '../../components/event-time';
import { Message } from '../../components/message';
import { PageTitle } from '../../components/page-title';
import { Pager } from '../../components/pager';
import { TimePlate } from '../../components/time-plate';
import type { PortalEvent } from '../../lib/types';
import { CategoryPath, Picture } from './picture';
import { useEvents, useRefreshEvents, useWaitingEvents } from './use-events';

/** The next event this user has scheduled, counting down. */
function NextUp() {
  const { data } = useWaitingEvents();
  const refresh = useRefreshEvents();
  const next = data?.data[0];
  if (!next) return null;

  return (
    <aside aria-label="Your next event" className="bg-board text-on-board">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-4 md:px-10">
        <p className="min-w-0">
          <span className="text-board-muted">Your next event: </span>
          <Link to={`/events/${next.id}`} className="font-semibold wrap-anywhere hover:underline">
            {next.title}
          </Link>
        </p>
        <p className="flex items-baseline gap-3">
          <span className="text-board-muted">goes live in</span>
          <Countdown
            key={next.id}
            until={next.publishAt.utc}
            clockOffset={data?.clockOffset ?? 0}
            onEnd={refresh}
            className="text-2xl"
          />
        </p>
      </div>
    </aside>
  );
}

function LeadEvent({ event, clockOffset }: { event: PortalEvent; clockOffset: number }) {
  return (
    <article className="group relative">
      <Picture photo={event.media[0]} eager className="h-[min(62vw,68dvh)] min-h-72 w-full" />
      <div className="mx-auto grid max-w-[1600px] gap-x-10 gap-y-6 md:px-10 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div className="relative z-10 -mt-12 w-fit self-start md:-mt-20">
          <TimePlate event={event} clockOffset={clockOffset} />
        </div>
        <div className="min-w-0 px-5 md:px-0 lg:pt-8">
          <h2 className="sign text-[clamp(2.25rem,5vw,4.5rem)] wrap-anywhere">
            <Link to={`/events/${event.id}`} className="after:absolute after:inset-0">
              {event.title}
            </Link>
          </h2>
          <p className="mt-4 line-clamp-2 max-w-[60ch] wrap-anywhere text-lg text-muted">
            {event.description}
          </p>
          <div className="mt-3">
            <CategoryPath path={event.category.path} />
          </div>
        </div>
      </div>
    </article>
  );
}

type Shape = 'wide' | 'narrow' | 'full';
const spans: Record<Shape, string> = {
  wide: 'md:col-span-7',
  narrow: 'md:col-span-5',
  full: 'md:col-span-12 md:grid md:grid-cols-12 md:gap-x-10',
};
const pictures: Record<Shape, string> = {
  wide: 'aspect-[3/2]',
  narrow: 'aspect-[3/2] md:aspect-[5/6]',
  full: 'aspect-[3/2] md:aspect-[21/10] md:col-span-8',
};

/** Varies the size of events, and never leaves a gap whatever the number of events. */
function shapeFor(index: number, total: number): Shape {
  const pattern: Shape[] = ['wide', 'narrow', 'full', 'narrow', 'wide'];
  const place = index % pattern.length;
  const startsPair = place === 0 || place === 3;
  return startsPair && index === total - 1 ? 'full' : (pattern[place] ?? 'full');
}

function EventCard({ event, shape }: { event: PortalEvent; shape: Shape }) {
  return (
    <article className={`group relative ${spans[shape]}`}>
      <Picture photo={event.media[0]} className={pictures[shape]} />
      <div
        className={`flex min-w-0 flex-col gap-3 pt-5 ${shape === 'full' ? 'md:col-span-4 md:justify-end md:pt-0' : ''}`}
      >
        <EventTime time={event.publishAt} size="card" />
        <h3 className="sign text-2xl wrap-anywhere md:text-3xl">
          <Link to={`/events/${event.id}`} className="after:absolute after:inset-0">
            {event.title}
          </Link>
        </h3>
        {shape === 'full' && (
          <p className="line-clamp-3 wrap-anywhere text-muted">{event.description}</p>
        )}
        <CategoryPath path={event.category.path} />
      </div>
    </article>
  );
}

const EventsLoading = () => (
  <div role="status" aria-label="Loading events" className="motion-safe:animate-pulse">
    <div className="h-[min(62vw,68dvh)] min-h-72 bg-line" />
    <div className="mx-auto max-w-[1600px] px-5 md:px-10">
      <div className="mt-8 h-14 w-2/3 bg-line" />
    </div>
  </div>
);

export function EventsPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const { data, error, refetch } = useEvents(page);
  // The countdown bar sits above the events, so wait for it instead of pushing them down later.
  const { isPending: isBarPending } = useWaitingEvents();

  if (!data || isBarPending) {
    if (!error) return <EventsLoading />;
    return (
      <Message
        title="Events could not be loaded"
        action={<Button onClick={() => void refetch()}>Try again</Button>}
      >
        {error.message}
      </Message>
    );
  }

  const { data: events, meta, clockOffset } = data;
  const [lead, ...rest] = events;

  return (
    <>
      <PageTitle>Events</PageTitle>
      <h1 className="sr-only">Events</h1>
      <NextUp />
      {!lead && (
        <Message title="Nothing is live yet">
          Events appear here by themselves the moment they are published.
        </Message>
      )}
      {lead && <LeadEvent key={lead.id} event={lead} clockOffset={clockOffset} />}
      <div className="mx-auto mt-16 grid max-w-[1600px] gap-x-10 gap-y-16 px-5 pb-20 md:mt-24 md:grid-cols-12 md:gap-y-24 md:px-10">
        {rest.map((event, index) => (
          <EventCard key={event.id} event={event} shape={shapeFor(index, rest.length)} />
        ))}
      </div>
      <Pager
        page={page}
        totalPages={meta.totalPages}
        onChange={(next) => setParams({ page: String(next) })}
        labels={['Newer', 'Older']}
        className="justify-center pb-20"
      />
    </>
  );
}
