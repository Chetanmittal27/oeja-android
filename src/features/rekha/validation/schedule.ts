/** Calendar and clock helpers for a hospital's own time zone. Slot times from the backend are wall-clock times in that zone. */

interface ZoneClock { date: string; time: string; offsetMinutes: number }

const pad = (n: number) => String(n).padStart(2, "0");

function clockAt(ms: number, timeZone?: string): ZoneClock | null {
  if (!timeZone) return null;
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(ms));
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
    const [y, mo, d, h, mi] = [get("year"), get("month"), get("day"), get("hour") % 24, get("minute")];
    if (![y, mo, d, h, mi].every(Number.isFinite)) return null;
    return { date: `${y}-${pad(mo)}-${pad(d)}`, time: `${pad(h)}:${pad(mi)}`, offsetMinutes: Math.round((Date.UTC(y, mo - 1, d, h, mi) - Math.floor(ms / 60_000) * 60_000) / 60_000) };
  } catch {
    return null;
  }
}

function deviceClock(ms: number): ZoneClock {
  const d = new Date(ms);
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}`, offsetMinutes: -d.getTimezoneOffset() };
}

/** The current date, time and UTC offset in the given zone (the device zone when none is given or the zone is unknown). */
export function zoneNow(timeZone?: string): ZoneClock {
  const now = Date.now();
  return clockAt(now, timeZone) ?? deviceClock(now);
}

/** UTC offset in minutes (east positive) of a wall-clock date and time in the zone. */
export function zoneOffsetFor(timeZone: string | undefined, date: string, time: string): number {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  if (![y, mo, d, h, mi].every(Number.isFinite)) return zoneNow(timeZone).offsetMinutes;
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const first = clockAt(guess, timeZone);
  if (!first) return -new Date(y, mo - 1, d, h, mi).getTimezoneOffset();
  return clockAt(guess - first.offsetMinutes * 60_000, timeZone)?.offsetMinutes ?? first.offsetMinutes;
}

/** The next `count` calendar days starting today in the zone. */
export function datesFrom(timeZone: string | undefined, count: number): { iso: string; day: string; num: string; month: string }[] {
  const [y, m, d] = zoneNow(timeZone).date.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(Date.UTC(y, m - 1, d + i, 12));
    return {
      iso: `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}`,
      day: day.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }).toUpperCase(),
      num: String(day.getUTCDate()),
      month: day.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })
    };
  });
}

/** Start times offered for an hourly booking, every 30 minutes. */
export const HOURLY_TIMES: string[] = Array.from({ length: 36 }, (_, i) => `${pad(6 + Math.floor(i / 2))}:${i % 2 ? "30" : "00"}`);

export const isRealDate = (value: string): boolean => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
};
