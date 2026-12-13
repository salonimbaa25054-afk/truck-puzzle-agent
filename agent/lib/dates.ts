// Tiny date helpers. All dates are plain "YYYY-MM-DD" strings (India local calendar days),
// so there is no timezone drift in the maths.

const DAY_MS = 86_400_000;
const NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function parseDay(day: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) throw new Error(`Bad date "${day}", expected YYYY-MM-DD`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function formatDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  return formatDay(parseDay(day) + n * DAY_MS);
}

/** Whole days from `a` to `b` (positive when b is later). */
export function diffDays(a: string, b: string): number {
  return Math.round((parseDay(b) - parseDay(a)) / DAY_MS);
}

export function weekday(day: string): (typeof NAMES)[number] {
  return NAMES[new Date(parseDay(day)).getUTCDay()];
}

/** "Sat 19 Dec" */
export function label(day: string): string {
  const d = new Date(parseDay(day));
  const month = d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" });
  return `${weekday(day)} ${d.getUTCDate()} ${month}`;
}

/** Today in India. DISPATCH_TODAY pins the date so demos and tests are repeatable. */
export function today(): string {
  const pinned = process.env.DISPATCH_TODAY;
  if (pinned) return pinned;
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}
