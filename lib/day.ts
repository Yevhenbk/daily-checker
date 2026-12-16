// Days are plain "YYYY-MM-DD" strings everywhere, so no time zone can shift them.

/** Today on this device, or in `timeZone` when one is given. */
export function today(timeZone?: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addDays(day: string, count: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** How many days from `first` to `last`, counting both. */
export function daysFrom(first: string, last: string) {
  const ms = Date.parse(`${last}T00:00:00Z`) - Date.parse(`${first}T00:00:00Z`);
  return Math.max(0, ms / 86_400_000 + 1);
}

export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** The month `count` months away from `month` ("YYYY-MM"). */
export function addMonths(month: string, count: number) {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}

/** Every day of a month, and how many blank cells precede it in a Monday-first week. */
export function monthGrid(month: string) {
  const first = `${month}-01`;
  const length = Number(addDays(`${addMonths(month, 1)}-01`, -1).slice(8));
  return {
    blanks: (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7,
    days: Array.from({ length }, (_, i) => addDays(first, i)),
  };
}
