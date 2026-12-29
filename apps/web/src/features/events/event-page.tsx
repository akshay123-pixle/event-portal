import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../../components/button';
import { Message } from '../../components/message';
import { PageTitle } from '../../components/page-title';
import { TimePlate } from '../../components/time-plate';
import { ApiError } from '../../lib/api';
import { useUser } from '../auth/use-auth';
import { DeleteOwnDialog } from './delete-own-dialog';
import { Gallery, Thumbnails } from './gallery';
import { CategoryPath } from './picture';
import { useEvent, useRefreshEvents } from './use-events';

export function EventPage() {
  const { id = '' } = useParams();
  // The key forgets the selected photo when moving to another event.
  return <EventDetails key={id} id={id} />;
}

function EventDetails({ id }: { id: string }) {
  const { data, error, refetch } = useEvent(id);
  const refresh = useRefreshEvents();
  const user = useUser();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(0);
  const [deleting, setDeleting] = useState(false);

  if (error instanceof ApiError && error.status === 404) {
    return (
      <Message
        heading="h1"
        title="This event is not available"
        action={
          <Link to="/" className="font-semibold underline underline-offset-4">
            Go to events
          </Link>
        }
      >
        It may have been deleted, or it is not published yet.
      </Message>
    );
  }
  if (!data) {
    if (!error) {
      return (
        <div role="status" aria-label="Loading event" className="motion-safe:animate-pulse">
          <div className="h-[min(75vw,72dvh)] min-h-72 bg-line" />
          <div className="mx-5 mt-8 h-14 w-2/3 bg-line md:mx-10" />
        </div>
      );
    }
    return (
      <Message
        heading="h1"
        title="The event could not be loaded"
        action={<Button onClick={() => void refetch()}>Try again</Button>}
      >
        {error.message}
      </Message>
    );
  }

  const { event, clockOffset } = data;
  const photos = { photos: event.media, selected, onSelect: setSelected };
  return (
    <article className="pb-24">
      <PageTitle>{event.title}</PageTitle>
      <Gallery {...photos} title={event.title} />
      <div className="mx-auto grid max-w-[1600px] gap-x-10 gap-y-6 md:px-10 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div className="relative z-10 -mt-12 flex w-fit max-w-full flex-col gap-6 self-start md:-mt-20">
          <TimePlate event={event} clockOffset={clockOffset} onEnd={refresh} />
          <div className="px-5 md:px-0">
            <Thumbnails {...photos} />
          </div>
        </div>
        <div className="min-w-0 px-5 md:px-0 lg:pt-8">
          <h1 className="sign text-[clamp(2.25rem,5vw,4.5rem)] wrap-anywhere">{event.title}</h1>
          <div className="mt-4">
            <CategoryPath path={event.category.path} />
          </div>
          <p className="mt-8 max-w-[65ch] text-lg leading-relaxed wrap-anywhere whitespace-pre-line">
            {event.description}
          </p>
          <div className="mt-10 flex max-w-[65ch] flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
            <p className="text-muted">
              Added by <span className="font-semibold text-ink">{event.createdBy.name}</span>
            </p>
            {event.createdBy.id === user.id && (
              <Button onClick={() => setDeleting(true)}>
                <Trash2 size={18} aria-hidden />
                Delete
              </Button>
            )}
          </div>
        </div>
      </div>
      {deleting && (
        <DeleteOwnDialog
          event={event}
          onClose={() => setDeleting(false)}
          onDeleted={() => void navigate('/mine', { replace: true })}
        />
      )}
    </article>
  );
}
