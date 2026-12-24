import type { Schedule, Slot } from './types';

export const DAY_KEYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type DayKey = (typeof DAY_KEYS)[number];

/** Day index (0 = Monday) and minutes since midnight in the station's time zone. */
export function stationNow(timeZone: string, date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const day = DAY_KEYS.indexOf(get('weekday') as DayKey);
  return { day: day < 0 ? 0 : day, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

/** Station date (YYYY-MM-DD) of a timetable day this week (0 = Monday). */
export function stationDate(timeZone: string, dayIndex: number, date = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date).map((x) => [x.type, x.value]),
  );
  const d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
  d.setUTCDate(d.getUTCDate() + dayIndex - stationNow(timeZone, date).day);
  return d.toISOString().slice(0, 10);
}

/** The YYYY-MM-DD date n days after (or before, if negative) the given one. */
export function addDays(ymd: string, n: number) {
  const d = new Date(ymd + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export const slotsFor = (schedule: Schedule, day: number) => schedule[DAY_KEYS[((day % 7) + 7) % 7]] ?? [];

export function isOnAir(slot: Slot, minutes: number) {
  const start = toMinutes(slot[0]);
  let end = toMinutes(slot[1]);
  if (end <= start) end += 24 * 60; // runs past midnight
  return minutes >= start && minutes < end;
}

/** The programme on air now and the one after it (rolling over to tomorrow). */
export function onAirAndNext(schedule: Schedule, timeZone: string, date = new Date()) {
  const { day, minutes } = stationNow(timeZone, date);
  const today = slotsFor(schedule, day);
  const i = today.findIndex((s) => isOnAir(s, minutes));
  const current = i >= 0 ? today[i] : null;
  let next: Slot | null = null;
  let nextTomorrow = false;
  if (i >= 0 && i + 1 < today.length) next = today[i + 1];
  else if (i < 0) next = today.find((s) => toMinutes(s[0]) > minutes) ?? null;
  if (!next) {
    next = slotsFor(schedule, day + 1)[0] ?? null;
    nextTomorrow = !!next;
  }
  return { current, next, nextTomorrow, minutes, day };
}

/** Minutes until the current programme ends (for "sleep at end of show"). */
export function minutesLeft(slot: Slot, minutes: number) {
  let end = toMinutes(slot[1]);
  if (end <= toMinutes(slot[0])) end += 24 * 60;
  return Math.max(1, end - minutes);
}
