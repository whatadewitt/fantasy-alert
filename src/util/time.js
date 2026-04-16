import { DateTime } from 'luxon';

export const TZ = 'America/New_York';

export function now() {
  return DateTime.now().setZone(TZ);
}

export function todayET() {
  return now().toISODate();
}

export function toET(dt) {
  return DateTime.isDateTime(dt) ? dt.setZone(TZ) : DateTime.fromJSDate(new Date(dt)).setZone(TZ);
}

export function isoNow() {
  return now().toISO();
}
