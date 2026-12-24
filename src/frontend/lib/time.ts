// All business dates are Asia/Manila calendar dates (UTC+8, no daylight saving).
const OFFSET = 8 * 3600_000;
const DAY = 86_400_000;

export interface Calendar { workdays: number[]; cutoff: string | null; holidays: { date: string; name: string }[] }

export const manilaDate = (d: Date): string => new Date(d.getTime() + OFFSET).toISOString().slice(0, 10);
export const manilaTime = (d: Date): string => new Date(d.getTime() + OFFSET).toISOString().slice(11, 16);
export const startOfDay = (date: string): Date => new Date(`${date}T00:00:00+08:00`);
export const addDays = (date: string, n: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const isDate = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && addDays(s, 0) === s;

export function isWorkday(date: string, cal: Calendar): boolean {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
  return cal.workdays.includes(dow) && !cal.holidays.some(h => h.date === date);
}
export function nextWorkday(date: string, cal: Calendar): string {
  let d = date;
  for (let i = 0; i < 400; i++) { if (isWorkday(d, cal)) return d; d = addDays(d, 1); }
  throw new Error('Calendar has no working day within 400 days');
}
/** n working days after `date` (n may be 0). */
export function addWorkingDays(date: string, n: number, cal: Calendar): string {
  let d = n === 0 ? nextWorkday(date, cal) : date;
  for (let left = n; left > 0; left--) d = nextWorkday(addDays(d, 1), cal);
  return d;
}
/** The latest day that is at least n working days before `date`. */
export function workingDaysBefore(date: string, n: number, cal: Calendar): string {
  let d = date;
  for (let left = n; left > 0; d = addDays(d, -1)) if (isWorkday(d, cal)) left--;
  return d;
}
/** Working days in (from, to]. Zero when to <= from. */
export function workingDaysBetween(from: string, to: string, cal: Calendar): number {
  let n = 0;
  for (let d = addDays(from, 1); d <= to; d = addDays(d, 1)) if (isWorkday(d, cal)) n++;
  return n;
}
/** Work that arrives on a rest day or after the cutoff counts from the next working day. */
export function dueDate(start: Date, days: number, cal: Calendar): string {
  let day = manilaDate(start);
  if (!isWorkday(day, cal)) day = nextWorkday(day, cal);
  else if (cal.cutoff && manilaTime(start) > cal.cutoff) day = nextWorkday(addDays(day, 1), cal);
  return addWorkingDays(day, days, cal);
}
export const DUE_SOON_DAYS = 2;
export type Timeliness = 'overdue' | 'due_soon' | 'on_track' | 'none';
export function timeliness(due: string | null, today: string, cal: Calendar): Timeliness {
  if (!due) return 'none';
  if (today > due) return 'overdue';
  return due <= addWorkingDays(today, DUE_SOON_DAYS, cal) ? 'due_soon' : 'on_track';
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function longDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}
export function shortDate(date: string | null): string {
  if (!date) return 'Not set';
  const [y, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
}
export function stamp(d: Date): string {
  const [h, min] = manilaTime(d).split(':').map(Number);
  return `${shortDate(manilaDate(d))}, ${h % 12 || 12}:${String(min).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
