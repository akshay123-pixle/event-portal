import { useState } from 'react';
import type { PortalEvent } from '../lib/types';
import { Countdown } from './countdown';
import { EventTime } from './event-time';

const JUST_LIVE_MS = 10_000;

interface TimePlateProps {
  event: Pick<PortalEvent, 'status' | 'publishAt'>;
  clockOffset: number;
  /** Runs when the countdown ends. The server decides whether the event is really live. */
  onEnd?: () => void;
}

/** Yellow means live. An event that has just gone live wipes in over the waiting sign. */
function LivePlate({ event, clockOffset }: TimePlateProps) {
  const [justLive] = useState(
    () => Date.now() + clockOffset - new Date(event.publishAt.utc).getTime() < JUST_LIVE_MS,
  );
  return (
    <div className="bg-board">
      <div
        className={`bg-signal px-5 py-5 text-on-signal md:px-8 md:py-8 ${justLive ? 'go-live' : ''}`}
      >
        {justLive && (
          <p role="status" className="sign mb-4 text-xl">
            Live now
          </p>
        )}
        <EventTime time={event.publishAt} size="lead" />
      </div>
    </div>
  );
}

export function TimePlate({ event, clockOffset, onEnd }: TimePlateProps) {
  if (event.status === 'published') return <LivePlate event={event} clockOffset={clockOffset} />;
  return (
    <div className="flex flex-col gap-5 bg-board px-5 py-5 text-on-board md:px-8 md:py-8">
      <p className="text-board-muted">Goes live in</p>
      <Countdown
        until={event.publishAt.utc}
        clockOffset={clockOffset}
        {...(onEnd && { onEnd })}
        className="text-[clamp(2.25rem,6vw,4.5rem)]"
      />
      <EventTime time={event.publishAt} size="card" />
    </div>
  );
}
