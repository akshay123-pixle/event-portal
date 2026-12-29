import { Countdown } from '../../components/countdown';
import { EventTime } from '../../components/event-time';
import { useTone } from '../../lib/tone';
import type { PortalEvent } from '../../lib/types';
import { EventLink, useMorph } from './event-link';
import { Picture } from './picture';
import { useRefreshEvents } from './use-events';

/** The next event this user has scheduled. It waits in black and white, counting down. */
export function NextUp({ event, clockOffset }: { event: PortalEvent; clockOffset: number }) {
  const refresh = useRefreshEvents();
  const photo = event.media[0];
  const tone = useTone(photo?.url);
  const morph = useMorph(event.id);
  return (
    <aside
      aria-label="Your next event"
      className="tone relative isolate overflow-hidden bg-tone-deep text-white"
      style={tone.style}
    >
      <Picture
        photo={photo}
        look="mono"
        morph={morph}
        onLoad={tone.onLoad}
        imageClass="settle"
        className="absolute! inset-0 -z-20"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-r from-tone-deep/90 to-tone-deep/55"
      />
      <div className="flex flex-col gap-8 px-5 py-16 md:px-10 md:py-24">
        <h2 className="sign max-w-[24ch] text-3xl wrap-anywhere md:text-5xl">
          <span className="block text-tone-light">Your next event goes live in</span>
        </h2>
        <Countdown
          key={event.id}
          until={event.publishAt.utc}
          clockOffset={clockOffset}
          onEnd={refresh}
          fill
        />
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <p className="sign max-w-[28ch] min-w-0 text-3xl wrap-anywhere md:text-5xl">
            <EventLink id={event.id}>{event.title}</EventLink>
          </p>
          <EventTime time={event.publishAt} size="card" label="Goes live" />
        </div>
      </div>
    </aside>
  );
}
