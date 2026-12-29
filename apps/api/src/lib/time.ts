import { DateTime, IANAZone } from 'luxon';

export interface LocalTime {
  utc: string;
  /** Date and time on the user's clock, without an offset. */
  local: string;
  timezone: string;
  /** Ready to show, such as "2 Jan 2027, 10:00 am GMT+5:30". */
  display: string;
}

export type LocalTimeResult = { ok: true; date: Date } | { ok: false; reason: string };

/** Accepts named zones only. A fixed offset such as +05:30 ignores daylight saving. */
export const isTimeZone = (value: string) => /^[A-Za-z]/.test(value) && IANAZone.isValidZone(value);

/** Turns a date and time from the user's clock, such as 2027-01-02T10:00, into an exact moment. */
export function localTimeToDate(local: string, timezone: string): LocalTimeResult {
  const time = DateTime.fromISO(local, { zone: timezone });
  if (!time.isValid) return { ok: false, reason: 'Enter a valid date and time' };

  // When clocks go forward an hour is skipped, and Luxon moves such times to the next real one.
  if (time.toFormat("yyyy-MM-dd'T'HH:mm") !== local) {
    return { ok: false, reason: 'This time is skipped by a daylight saving change' };
  }
  // When clocks go back an hour happens twice. Use the first.
  const earliest = Math.min(...time.getPossibleOffsets().map((option) => option.toMillis()));
  return { ok: true, date: new Date(earliest) };
}

export function toLocalTime(date: Date, timezone: string): LocalTime {
  const time = DateTime.fromJSDate(date, { zone: timezone });
  return {
    utc: date.toISOString(),
    local: time.toFormat("yyyy-MM-dd'T'HH:mm:ss"),
    timezone,
    display: time.setLocale('en-GB').toLocaleString({
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZoneName: 'short',
    }),
  };
}
