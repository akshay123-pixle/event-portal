import { describe, expect, it } from 'vitest';
import { isTimeZone, localTimeToDate, toLocalTime } from '../src/lib/time.js';

const utc = (local: string, zone: string) => {
  const result = localTimeToDate(local, zone);
  return result.ok ? result.date.toISOString() : result.reason;
};

describe('time zones', () => {
  it('reads the same clock time differently in each zone', () => {
    expect(utc('2027-01-02T10:00', 'Asia/Kolkata')).toBe('2027-01-02T04:30:00.000Z');
    expect(utc('2027-01-02T10:00', 'Europe/London')).toBe('2027-01-02T10:00:00.000Z');
    expect(utc('2027-07-02T10:00', 'Europe/London')).toBe('2027-07-02T09:00:00.000Z');
  });

  it('refuses a time skipped when clocks go forward', () => {
    expect(utc('2027-03-14T02:30', 'America/New_York')).toMatch(/daylight saving/);
    expect(utc('2027-03-14T03:00', 'America/New_York')).toBe('2027-03-14T07:00:00.000Z');
  });

  it('uses the first of two identical times when clocks go back', () => {
    expect(utc('2027-11-07T01:30', 'America/New_York')).toBe('2027-11-07T05:30:00.000Z');
    expect(utc('2027-10-31T01:30', 'Europe/London')).toBe('2027-10-31T00:30:00.000Z');
  });

  it('refuses dates that do not exist', () => {
    expect(utc('2027-02-30T10:00', 'UTC')).toBe('Enter a valid date and time');
  });

  it('shows one moment on each user’s own clock', () => {
    const moment = new Date('2027-01-01T20:00:00Z');
    expect(toLocalTime(moment, 'Asia/Kolkata')).toMatchObject({
      utc: '2027-01-01T20:00:00.000Z',
      local: '2027-01-02T01:30:00',
      timezone: 'Asia/Kolkata',
      display: expect.stringMatching(/2 Jan 2027.*1:30.*GMT\+5:30/) as string,
    });
    expect(toLocalTime(moment, 'America/New_York').local).toBe('2027-01-01T15:00:00');
  });

  it('accepts only named zones', () => {
    expect(['Asia/Kolkata', 'UTC'].every(isTimeZone)).toBe(true);
    expect(['+05:30', 'Mars/Base', ''].some(isTimeZone)).toBe(false);
  });
});
