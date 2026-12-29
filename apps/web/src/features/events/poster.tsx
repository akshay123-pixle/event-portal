import type { ReactNode } from 'react';
import { EventTime } from '../../components/event-time';
import { useTone } from '../../lib/tone';
import type { PortalEvent } from '../../lib/types';
import { EventLink, useMorph } from './event-link';
import { CategoryPath, Picture, titleSize } from './picture';

type Shape = 'photo' | 'split' | 'full';

const boxes: Record<Shape, string> = {
  photo: 'justify-end md:col-span-7',
  split: 'md:col-span-5',
  full: 'md:col-span-12 md:flex-row-reverse',
};
const pictures: Record<Shape, string> = {
  photo: 'absolute! inset-0 -z-20',
  split: 'min-h-64 flex-1',
  full: 'min-h-64 flex-1 md:flex-[7]',
};

/** One event, in colours taken from its photo. */
function Poster({
  event,
  shape,
  action,
}: {
  event: PortalEvent;
  shape: Shape;
  action?: ReactNode;
}) {
  const photo = event.media[0];
  const tone = useTone(photo?.url);
  const morph = useMorph(event.id);
  return (
    <li
      className={`tone group relative isolate flex min-h-[30rem] flex-col overflow-hidden rounded-box bg-tone text-white md:min-h-[min(46rem,88svh)] ${boxes[shape]}`}
      style={tone.style}
    >
      <Picture
        photo={photo}
        morph={morph}
        onLoad={tone.onLoad}
        imageClass="settle"
        className={pictures[shape]}
      />
      {shape === 'photo' && (
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-linear-to-t from-tone-deep from-10% via-tone-deep/55 via-35% to-transparent to-65%"
        />
      )}
      <div
        className={`flex min-w-0 flex-col gap-5 p-5 md:p-8 ${shape === 'full' ? 'md:flex-[5] md:justify-between' : ''}`}
      >
        <h3 className={`display wrap-anywhere ${titleSize(event.title, 'poster')}`}>
          <EventLink id={event.id}>{event.title}</EventLink>
        </h3>
        <div className="flex flex-col gap-5">
          {shape === 'full' && (
            <p className="line-clamp-4 max-w-[48ch] text-lg wrap-anywhere text-tone-light">
              {event.description}
            </p>
          )}
          <div className="flex items-end justify-between gap-4 text-tone-light">
            <div className="flex min-w-0 flex-col gap-3">
              <EventTime time={event.publishAt} size="card" />
              <CategoryPath path={event.category.path} />
            </div>
            {action}
          </div>
        </div>
      </div>
    </li>
  );
}

/** Varies the posters, and never leaves a gap whatever the number of events. */
function shapeFor(index: number, total: number): Shape {
  const pattern: Shape[] = ['split', 'photo', 'full', 'photo', 'split'];
  const place = index % pattern.length;
  const startsPair = place === 0 || place === 3;
  return startsPair && index === total - 1 ? 'full' : (pattern[place] ?? 'full');
}

export const PosterWall = ({
  events,
  actionFor,
}: {
  events: PortalEvent[];
  actionFor?: (event: PortalEvent) => ReactNode;
}) => (
  <ul className="grid gap-3 px-3 md:grid-cols-12 md:gap-4 md:px-4">
    {events.map((event, index) => (
      <Poster
        key={event.id}
        event={event}
        shape={shapeFor(index, events.length)}
        action={actionFor?.(event)}
      />
    ))}
  </ul>
);
