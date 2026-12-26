// Dates are UTC days, so they must be shown as UTC too, or some people see the day before.
const long = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const short = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", timeZone: "UTC" });

/** "2026-12-24" as "Dec 24, 2026", in the visitor's own language. */
export const longDate = (date: string) => format(long, date);

/** "2026-12-24" as "Dec 24". */
export const shortDate = (date: string) => format(short, date);

/** Someone can type anything into the address bar, so a date that isn't one gives no text. */
function format(style: Intl.DateTimeFormat, date: string): string {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "" : style.format(parsed);
}
