import { useSearchParams } from 'react-router';
import { Button } from '../../components/button';
import { Message } from '../../components/message';
import { PageTitle } from '../../components/page-title';
import { Pager } from '../../components/pager';
import { NextUp } from './next-up';
import { PosterWall } from './poster';
import { Showcase } from './showcase';
import { useEvents, useWaitingEvents } from './use-events';

const SHOWCASE_SIZE = 4;

export function EventsPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const { data, error, refetch } = useEvents(page);
  // The countdown sits between the events, so wait for it instead of pushing them down later.
  const { data: waiting, isPending: isWaitingPending } = useWaitingEvents();

  if (!data || isWaitingPending) {
    if (!error) {
      return (
        <div role="status" aria-label="Loading events" data-stage className="h-svh bg-[#17191c]" />
      );
    }
    return (
      <Message
        title="Events could not be loaded"
        action={<Button onClick={() => void refetch()}>Try again</Button>}
      >
        {error.message}
      </Message>
    );
  }

  const { data: events, meta } = data;
  const newest = page === 1 ? events.slice(0, SHOWCASE_SIZE) : [];
  const rest = events.slice(newest.length);
  const next = page === 1 ? waiting?.data[0] : undefined;

  return (
    <>
      <PageTitle>Events</PageTitle>
      <h1 className="sr-only">Events</h1>
      <Showcase events={newest} />
      {events.length === 0 && (
        <Message title="Nothing is live yet">
          Events appear here by themselves the moment they are published.
        </Message>
      )}
      {next && <NextUp event={next} clockOffset={waiting?.clockOffset ?? 0} />}
      {rest.length > 0 && (
        <section aria-labelledby="more-title" className="pt-14 md:pt-24">
          <h2 id="more-title" className="display px-5 pb-8 text-6xl md:px-10 md:pb-12 md:text-9xl">
            {page === 1 ? 'Also live' : 'Earlier events'}
          </h2>
          <PosterWall events={rest} />
        </section>
      )}
      <Pager
        page={page}
        totalPages={meta.totalPages}
        onChange={(to) => setParams({ page: String(to) })}
        labels={['Newer', 'Older']}
        className="justify-center pt-14"
      />
    </>
  );
}
