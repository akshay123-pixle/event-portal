import { useEffect, useState } from 'react';

const SECOND = 1000;

/** The current time, updated on every whole second. */
export function useNow(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: number;
    const tick = () => {
      setNow(Date.now());
      timer = window.setTimeout(tick, SECOND - (Date.now() % SECOND));
    };
    timer = window.setTimeout(tick, SECOND - (Date.now() % SECOND));
    return () => window.clearTimeout(timer);
  }, []);
  return now;
}

/** Browsers still report some cities by an old name. */
const currentNames: Record<string, string> = {
  Calcutta: 'Kolkata',
  Katmandu: 'Kathmandu',
  Rangoon: 'Yangon',
  Saigon: 'Ho Chi Minh City',
};

/** "Asia/Kolkata" becomes "Kolkata". */
export const zoneCity = (timezone: string) => {
  const city = (timezone.split('/').pop() ?? timezone).replaceAll('_', ' ');
  return currentNames[city] ?? city;
};

export const browserTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

const format = (date: number | string, timezone: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: timezone, ...options }).format(new Date(date));

export const clockTime = (date: number | string, timezone: string) =>
  format(date, timezone, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export const dayAndMonth = (date: number | string, timezone: string) =>
  format(date, timezone, { weekday: 'short', day: 'numeric', month: 'short' });

export const zoneOffset = (date: number | string, timezone: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: timezone, timeZoneName: 'shortOffset' })
    .formatToParts(new Date(date))
    .find((part) => part.type === 'timeZoneName')?.value ?? '';

export function splitDuration(ms: number) {
  const total = Math.max(0, Math.ceil(ms / SECOND));
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor(total / 3600) % 24,
    minutes: Math.floor(total / 60) % 60,
    seconds: total % 60,
  };
}

/** What a clock in this zone shows at this moment, written as if it were UTC. */
function wallClock(ms: number, timezone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(ms);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return Date.UTC(
    read('year'),
    read('month') - 1,
    read('day'),
    read('hour'),
    read('minute'),
    read('second'),
  );
}

const DAY = 86_400 * SECOND;

/**
 * Previews the exact moment of a time such as "2027-01-02T10:00". The server makes the final
 * decision by the same rules: null if daylight saving skips it, and the first if it happens twice.
 */
export function localToUtc(local: string, timezone: string): string | null {
  // Without this check, browsers read an empty value as 1 January 2000.
  if (!/^\d{4,}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  const wall = Date.parse(`${local}:00Z`);
  if (Number.isNaN(wall)) return null;
  const moments = [wall - DAY, wall + DAY]
    .map((near) => wall - (wallClock(near, timezone) - near))
    .filter((moment) => wallClock(moment, timezone) === wall);
  return moments.length > 0 ? new Date(Math.min(...moments)).toISOString() : null;
}

/** The value a date and time input needs to show this moment. */
export const inputValue = (ms: number, timezone: string) =>
  new Date(wallClock(ms, timezone)).toISOString().slice(0, 16);

/** Different names can mean the same clock, such as Asia/Calcutta and Asia/Kolkata. */
export const sameClock = (a: string, b: string, now = Date.now()) =>
  [now, now + 182 * DAY].every((ms) => wallClock(ms, a) === wallClock(ms, b));

/** Every zone once, leaving out old names for a city that is already listed. */
export function allTimezones(first: string[]): string[] {
  const zones = [...first, 'UTC', ...Intl.supportedValuesOf('timeZone')];
  const byPlace = new Map<string, string>();
  for (const zone of zones) {
    const place = `${zone.split('/')[0]} ${zoneCity(zone)}`;
    if (!byPlace.has(place)) byPlace.set(place, zone);
  }
  return [...byPlace.values()];
}
