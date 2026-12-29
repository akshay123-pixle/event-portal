import { useState } from 'react';
import { EventTime } from '../../components/event-time';
import { useTone } from '../../lib/tone';
import type { PortalEvent } from '../../lib/types';
import { EventLink, useMorph } from './event-link';
import { CategoryPath, Picture, titleSize } from './picture';
import { Stage } from './stage';

/** The newest events, one at a time over the whole screen. */
export function Showcase({ events }: { events: PortalEvent[] }) {
  // Remembered by id, so a newly published event does not swap the photo being looked at.
  const [shown, setShown] = useState<{ id: string; before?: PortalEvent }>({ id: '' });
  const event = events.find(({ id }) => id === shown.id) ?? events[0];
  const photo = event?.media[0];
  const tone = useTone(photo?.url);
  const morph = useMorph(event?.id ?? '');
  if (!event) return null;
  const { before } = shown;

  return (
    <section aria-label="Newest events" className="tone" style={tone.style}>
      <Stage
        photo={
          <>
            {before && (
              <Picture photo={before.media[0]} eager className="absolute! inset-0 -z-20" />
            )}
            <Picture
              key={event.id}
              photo={photo}
              eager
              morph={morph}
              onLoad={tone.onLoad}
              className={`absolute! inset-0 -z-20 ${before ? 'wipe' : ''}`}
            />
          </>
        }
      >
        <div className="flex flex-col gap-8 px-5 pt-28 pb-24 md:px-10 md:pb-8">
          <div key={event.id} className="rise relative flex flex-col items-start gap-5">
            <h2 className={`display max-w-[14ch] wrap-anywhere ${titleSize(event.title, 'stage')}`}>
              <EventLink id={event.id}>{event.title}</EventLink>
            </h2>
            <div className="flex flex-wrap items-center gap-x-10 gap-y-3">
              <EventTime time={event.publishAt} size="card" label="Published" />
              <CategoryPath path={event.category.path} className="text-base!" />
            </div>
          </div>
          {events.length > 1 && (
            <ul
              aria-label="Choose an event"
              className="-mx-5 flex gap-3 overflow-x-auto px-5 py-1 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0"
            >
              {events.map((item) => (
                <li key={item.id} className="w-28 shrink-0 md:w-auto">
                  <button
                    type="button"
                    aria-pressed={item.id === event.id}
                    aria-label={`Show ${item.title}`}
                    onClick={() => item.id !== event.id && setShown({ id: item.id, before: event })}
                    className="press group/thumb flex w-full flex-col gap-2.5 text-left"
                  >
                    <Picture
                      photo={item.media[0]}
                      className="h-16 w-full rounded-box opacity-70 ring-signal transition-opacity group-hover/thumb:opacity-100 group-aria-pressed/thumb:opacity-100 group-aria-pressed/thumb:ring-3 md:h-24"
                    />
                    <span className="hidden max-w-full truncate font-semibold md:block">
                      {item.title}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Stage>
    </section>
  );
}
