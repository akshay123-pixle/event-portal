import type { ReactNode } from 'react';
import { EventTime } from '../../components/event-time';
import { useTone } from '../../lib/tone';
import type { PortalEvent } from '../../lib/types';
import { EventLink, useMorph } from './event-link';
import { CategoryPath, Picture, titleSize } from './picture';

/** One card in a row on phones, two on tablets and three on desktops. */
export const cardGrid = 'grid gap-3 px-3 md:grid-cols-2 md:gap-4 md:px-4 lg:grid-cols-3';

/** One event, in colours taken from its photo. */
function Poster({ event, action }: { event: PortalEvent; action?: ReactNode }) {
  const photo = event.media[0];
  const tone = useTone(photo?.url);
  const morph = useMorph(event.id);
  return (
    <li
      className="tone group relative isolate flex flex-col overflow-hidden rounded-box bg-tone text-white"
      style={tone.style}
    >
      <Picture
        photo={photo}
        morph={morph}
        onLoad={tone.onLoad}
        imageClass="settle"
        className="aspect-[4/3]"
      />
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-6 p-5">
        <h3 className={`display wrap-anywhere ${titleSize(event.title, 'card')}`}>
          <EventLink id={event.id}>{event.title}</EventLink>
        </h3>
        <div className="flex items-end justify-between gap-4 text-tone-light">
          <div className="flex min-w-0 flex-col gap-3">
            <EventTime time={event.publishAt} size="card" label="Published" />
            <CategoryPath path={event.category.path} />
          </div>
          {action}
        </div>
      </div>
    </li>
  );
}

export const PosterWall = ({
  events,
  actionFor,
}: {
  events: PortalEvent[];
  actionFor?: (event: PortalEvent) => ReactNode;
}) => (
  <ul className={cardGrid}>
    {events.map((event) => (
      <Poster key={event.id} event={event} action={actionFor?.(event)} />
    ))}
  </ul>
);
