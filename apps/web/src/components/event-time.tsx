import type { LocalTime } from '../lib/types';
import { clockTime, dayAndMonth, zoneCity, zoneOffset } from '../lib/time';

const sizes = {
  lead: { clock: 'text-6xl md:text-8xl', label: 'text-base md:text-xl', gap: 'gap-4' },
  card: { clock: 'text-5xl', label: 'text-sm', gap: 'gap-3' },
  row: { clock: 'text-2xl', label: 'text-xs', gap: 'gap-2.5' },
};

interface EventTimeProps {
  time: LocalTime;
  size: keyof typeof sizes;
  /** Says what happens at this time, so it is not taken for the start of the event itself. */
  label?: 'Published' | 'Goes live';
}

/** A moment, on the viewer's own clock. */
export function EventTime({ time, size, label: meaning }: EventTimeProps) {
  const { clock, label, gap } = sizes[size];
  return (
    <time dateTime={time.utc} title={time.display} className={`flex items-center ${gap}`}>
      <span className={`clock ${clock}`}>{clockTime(time.utc, time.timezone)}</span>
      <span className={`flex flex-col leading-tight whitespace-nowrap ${label}`}>
        {meaning && <span className="font-semibold">{meaning}</span>}
        <span className={meaning ? '' : 'font-semibold'}>
          {dayAndMonth(time.utc, time.timezone)}
        </span>
        <span>
          {zoneCity(time.timezone)} {size !== 'row' && zoneOffset(time.utc, time.timezone)}
        </span>
      </span>
    </time>
  );
}
