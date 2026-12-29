import type { LocalTime } from '../lib/types';
import { clockTime, dayAndMonth, zoneCity, zoneOffset } from '../lib/time';

const sizes = {
  lead: {
    clock: 'text-[clamp(2.75rem,14vw,3.5rem)] md:text-[clamp(3.5rem,9vw,7.5rem)]',
    label: 'text-base md:text-lg',
    gap: 'gap-4',
  },
  card: { clock: 'text-4xl', label: 'text-sm', gap: 'gap-3' },
  row: { clock: 'text-xl', label: 'text-xs', gap: 'gap-2.5' },
};

/** The portal's signature: a moment, on the viewer's own clock. */
export function EventTime({ time, size }: { time: LocalTime; size: keyof typeof sizes }) {
  const { clock, label, gap } = sizes[size];
  return (
    <time dateTime={time.utc} title={time.display} className={`flex items-center ${gap}`}>
      <span className={`clock ${clock}`}>{clockTime(time.utc, time.timezone)}</span>
      <span className={`flex flex-col leading-tight whitespace-nowrap ${label}`}>
        <span className="font-semibold">{dayAndMonth(time.utc, time.timezone)}</span>
        <span className="opacity-75">
          {zoneCity(time.timezone)} {size !== 'row' && zoneOffset(time.utc, time.timezone)}
        </span>
      </span>
    </time>
  );
}
