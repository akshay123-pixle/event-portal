import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../../components/button';
import { Countdown } from '../../components/countdown';
import { EventTime } from '../../components/event-time';
import { Message } from '../../components/message';
import { PageTitle } from '../../components/page-title';
import { ApiError } from '../../lib/api';
import { useTone } from '../../lib/tone';
import type { PortalEvent } from '../../lib/types';
import { useUser } from '../auth/use-auth';
import { DeleteOwnDialog } from './delete-own-dialog';
import { GalleryControls, StagePhoto } from './gallery';
import { CategoryPath, titleSize, useJustLive } from './picture';
import { Stage } from './stage';
import { useEvent, useRefreshEvents } from './use-events';

export function EventPage() {
  const { id = '' } = useParams();
  // The key forgets the selected photo when moving to another event.
  return <EventDetails key={id} id={id} />;
}

function EventDetails({ id }: { id: string }) {
  const { data, error, refetch } = useEvent(id);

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
        <div role="status" aria-label="Loading event" data-stage className="h-svh bg-[#17191c]" />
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

  return <EventView {...data} />;
}

function EventView({ event, clockOffset }: { event: PortalEvent; clockOffset: number }) {
  const refresh = useRefreshEvents();
  const user = useUser();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(0);
  const [deleting, setDeleting] = useState(false);
  // One event keeps the colour of its cover, whichever photo is on the stage.
  const tone = useTone(event.media[0]?.url);
  const justLive = useJustLive(event, clockOffset);

  const live = event.status === 'published';
  const { media, title } = event;
  return (
    <article className="event-page tone bg-tone text-white" style={tone.style}>
      <PageTitle>{title}</PageTitle>
      <Stage
        photo={
          <StagePhoto
            photo={media[selected]}
            alt={media.length > 1 ? `${title}, photo ${selected + 1} of ${media.length}` : title}
            look={!live ? 'mono' : justLive ? 'going-live' : 'colour'}
            onLoad={tone.onLoad}
          />
        }
      >
        <div className="flex flex-col gap-8 px-5 pt-32 pb-24 md:px-10 md:pb-10">
          <h1 className={`display max-w-[16ch] wrap-anywhere ${titleSize(title, 'stage')}`}>
            {title}
          </h1>
          {!live && (
            <div className="flex flex-col gap-4">
              <p className="text-xl text-tone-light">Goes live in</p>
              <Countdown
                until={event.publishAt.utc}
                clockOffset={clockOffset}
                onEnd={refresh}
                className="text-[min(18vw,16svh)] md:text-[min(12vw,22svh)]"
              />
            </div>
          )}
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
              {justLive && (
                <p
                  role="status"
                  className="display rounded-box bg-signal px-4 py-3 text-4xl text-on-signal"
                >
                  Live now
                </p>
              )}
              <EventTime time={event.publishAt} size={live ? 'lead' : 'card'} />
            </div>
            <GalleryControls photos={media} selected={selected} onSelect={setSelected} />
          </div>
        </div>
      </Stage>

      <div className="grid gap-x-16 gap-y-12 bg-linear-to-b from-tone-deep to-tone to-60% px-5 pt-14 pb-32 md:px-10 md:pt-24 md:pb-28 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <p className="max-w-[46ch] text-2xl leading-snug font-medium text-pretty wrap-anywhere whitespace-pre-line md:text-4xl">
          {event.description}
        </p>
        <div className="flex flex-col items-start gap-8 text-lg">
          <dl className="flex flex-col gap-6">
            <div>
              <dt className="text-base text-tone-light">Category</dt>
              <dd className="mt-1 font-semibold">
                <CategoryPath path={event.category.path} className="text-xl!" />
              </dd>
            </div>
            <div>
              <dt className="text-base text-tone-light">Added by</dt>
              <dd className="mt-1 text-xl font-semibold wrap-anywhere">{event.createdBy.name}</dd>
            </div>
          </dl>
          {event.createdBy.id === user.id && (
            <Button look="onPhoto" onClick={() => setDeleting(true)}>
              <Trash2 size={18} aria-hidden />
              Delete
            </Button>
          )}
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
