import { useRef, useState } from 'react';
import { Button } from '../../components/button';
import { Dialog } from '../../components/dialog';
import { describeField, inputClass } from '../../components/field';
import {
  allTimezones,
  browserTimezone,
  clockTime,
  sameClock,
  useNow,
  zoneCity,
  zoneOffset,
} from '../../lib/time';
import { useChangeTimezone, useUser } from './use-auth';

const MAX_RESULTS = 40;
const zoneRegion = (zone: string) =>
  zone.includes('/') ? zone.slice(0, zone.indexOf('/')).replaceAll('_', ' ') : '';

function TimezoneDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const user = useUser();
  const change = useChangeTimezone();
  const now = useNow();
  // The zones this user is most likely to want come first.
  const [zones] = useState(() => allTimezones([user.timezone, browserTimezone()]));
  const [search, setSearch] = useState('');

  const wanted = search.trim().toLowerCase().replaceAll('_', ' ');
  const found = zones.filter((zone) =>
    `${zoneRegion(zone)} ${zoneCity(zone)} ${zone.replaceAll('_', ' ')}`
      .toLowerCase()
      .includes(wanted),
  );
  const shown = found.slice(0, MAX_RESULTS);

  return (
    <Dialog ref={dialog} title="Time zone" onClose={onClose}>
      <p className="mt-3 text-muted">Every time in the portal is shown on this clock.</p>
      <label htmlFor="zone-search" className="mt-6 block font-semibold">
        Find a city
      </label>
      <input
        id="zone-search"
        type="search"
        autoComplete="off"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className={`${inputClass} mt-2 h-12`}
        {...describeField('zone-search', undefined, true)}
      />
      <p id="zone-search-hint" role="status" className="mt-2 text-sm text-muted">
        {wanted && found.length === 0
          ? 'No city found. Try a larger city in the same zone.'
          : found.length > shown.length
            ? 'Type to see more cities.'
            : `${shown.length} found`}
      </p>
      {change.error && (
        <p role="alert" className="mt-3 font-medium text-danger">
          {change.error.message}
        </p>
      )}
      <ul className="mt-4 h-72 overflow-y-auto border-y border-line">
        {shown.map((zone) => (
          <li key={zone}>
            <button
              type="button"
              aria-current={zone === user.timezone}
              disabled={change.isPending}
              onClick={() => change.mutate(zone, { onSuccess: () => dialog.current?.close() })}
              className="flex min-h-12 w-full items-center justify-between gap-4 px-3 py-2 text-left hover:bg-line focus-visible:-outline-offset-4 aria-[current=true]:bg-ink aria-[current=true]:text-bg"
            >
              <span className="min-w-0">
                <span className="font-semibold">{zoneCity(zone)}</span>{' '}
                <span className="text-sm opacity-75">{zoneRegion(zone)}</span>
              </span>
              <span className="flex items-baseline gap-3">
                <span className="text-sm whitespace-nowrap opacity-75">
                  {zoneOffset(now, zone)}
                </span>
                <span className="clock text-lg">{clockTime(now, zone)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex justify-end">
        <Button onClick={() => dialog.current?.close()}>Close</Button>
      </div>
    </Dialog>
  );
}

/** The user's clock. Opens the time zone list. */
export function LocalClock() {
  const { timezone } = useUser();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        title="Change time zone"
        onClick={() => setOpen(true)}
        className="flex min-h-11 items-center gap-2 rounded-box whitespace-nowrap hover:underline"
      >
        <span className="sr-only">Change time zone. Now </span>
        <span className="clock text-2xl">{clockTime(useNow(), timezone)}</span>
        <span className="text-sm max-sm:sr-only">{zoneCity(timezone)}</span>
      </button>
      {open && <TimezoneDialog onClose={() => setOpen(false)} />}
    </>
  );
}

/** Offers to switch when this device is on a different clock. It never switches by itself. */
export function TimezoneOffer() {
  const user = useUser();
  const change = useChangeTimezone();
  const here = browserTimezone();
  const choice = `${user.id} ${user.timezone} ${here}`;
  const [kept, setKept] = useState(() => localStorage.getItem('keptTimezone'));
  if (kept === choice || sameClock(here, user.timezone)) return null;

  return (
    <aside
      aria-label="Time zone"
      className="fixed inset-x-3 bottom-21 z-40 rounded-box border border-line bg-bg p-4 text-ink shadow-xl md:right-auto md:bottom-4 md:left-4 md:max-w-md md:p-5"
    >
      <div className="flex flex-col gap-4">
        <p>
          This device is on <strong>{zoneCity(here)}</strong> time. Events are shown in{' '}
          <strong>{zoneCity(user.timezone)}</strong> time.
          {change.error && (
            <span role="alert" className="block font-medium text-danger">
              {change.error.message}
            </span>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button look="primary" busy={change.isPending} onClick={() => change.mutate(here)}>
            Switch to {zoneCity(here)}
          </Button>
          <Button
            onClick={() => {
              localStorage.setItem('keptTimezone', choice);
              setKept(choice);
            }}
          >
            Keep {zoneCity(user.timezone)}
          </Button>
        </div>
      </div>
    </aside>
  );
}
