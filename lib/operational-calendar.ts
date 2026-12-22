export interface OperationalWeekRange2026 {
  week: number;
  start: string;
  end: string;
}

export const DATE_TO_WEEK_2026: readonly OperationalWeekRange2026[] = [
  { week: 1, start: "2026-01-01", end: "2026-01-11" },
  { week: 2, start: "2026-01-12", end: "2026-01-18" },
  { week: 3, start: "2026-01-19", end: "2026-01-25" },
  { week: 4, start: "2026-01-26", end: "2026-02-01" },
  { week: 5, start: "2026-02-02", end: "2026-02-08" },
  { week: 6, start: "2026-02-09", end: "2026-02-15" },
  { week: 7, start: "2026-02-16", end: "2026-02-22" },
  { week: 8, start: "2026-02-23", end: "2026-03-01" },
  { week: 9, start: "2026-03-02", end: "2026-03-08" },
  { week: 10, start: "2026-03-09", end: "2026-03-15" },
  { week: 11, start: "2026-03-16", end: "2026-03-22" },
  { week: 12, start: "2026-03-23", end: "2026-03-29" },
  { week: 13, start: "2026-03-30", end: "2026-04-05" },
  { week: 14, start: "2026-04-06", end: "2026-04-12" },
  { week: 15, start: "2026-04-13", end: "2026-04-19" },
  { week: 16, start: "2026-04-20", end: "2026-04-26" },
  { week: 17, start: "2026-04-27", end: "2026-05-03" },
  { week: 18, start: "2026-05-04", end: "2026-05-10" },
  { week: 19, start: "2026-05-11", end: "2026-05-17" },
  { week: 20, start: "2026-05-18", end: "2026-05-24" },
  { week: 21, start: "2026-05-25", end: "2026-05-31" },
  { week: 22, start: "2026-06-01", end: "2026-06-07" },
  { week: 23, start: "2026-06-08", end: "2026-06-14" },
  { week: 24, start: "2026-06-15", end: "2026-06-21" },
  { week: 25, start: "2026-06-22", end: "2026-06-28" },
  { week: 26, start: "2026-06-29", end: "2026-06-30" },
  { week: 27, start: "2026-07-01", end: "2026-07-12" },
  { week: 28, start: "2026-07-13", end: "2026-07-19" },
  { week: 29, start: "2026-07-20", end: "2026-07-26" },
  { week: 30, start: "2026-07-27", end: "2026-08-02" },
  { week: 31, start: "2026-08-03", end: "2026-08-09" },
  { week: 32, start: "2026-08-10", end: "2026-08-16" },
  { week: 33, start: "2026-08-17", end: "2026-08-23" },
  { week: 34, start: "2026-08-24", end: "2026-08-30" },
  { week: 35, start: "2026-08-31", end: "2026-09-06" },
  { week: 36, start: "2026-09-07", end: "2026-09-13" },
  { week: 37, start: "2026-09-14", end: "2026-09-20" },
  { week: 38, start: "2026-09-21", end: "2026-09-27" },
  { week: 39, start: "2026-09-28", end: "2026-10-04" },
  { week: 40, start: "2026-10-05", end: "2026-10-11" },
  { week: 41, start: "2026-10-12", end: "2026-10-18" },
  { week: 42, start: "2026-10-19", end: "2026-10-25" },
  { week: 43, start: "2026-10-26", end: "2026-11-01" },
  { week: 44, start: "2026-11-02", end: "2026-11-08" },
  { week: 45, start: "2026-11-09", end: "2026-11-15" },
  { week: 46, start: "2026-11-16", end: "2026-11-22" },
  { week: 47, start: "2026-11-23", end: "2026-11-29" },
  { week: 48, start: "2026-11-30", end: "2026-12-06" },
  { week: 49, start: "2026-12-07", end: "2026-12-13" },
  { week: 50, start: "2026-12-14", end: "2026-12-20" },
  { week: 51, start: "2026-12-21", end: "2026-12-27" },
  { week: 52, start: "2026-12-28", end: "2026-12-31" },
];

export const MONTH_TO_WEEKS_2026: Readonly<Record<number, readonly number[]>> = {
  1: [1, 2, 3, 4],
  2: [5, 6, 7, 8],
  3: [9, 10, 11, 12, 13],
  4: [14, 15, 16, 17],
  5: [18, 19, 20, 21],
  6: [22, 23, 24, 25, 26],
  7: [27, 28, 29, 30],
  8: [31, 32, 33, 34],
  9: [35, 36, 37, 38, 39],
  10: [40, 41, 42, 43],
  11: [44, 45, 46, 47],
  12: [48, 49, 50, 51, 52],
};

function toDateKey(date: string | Date | null | undefined): string | null {
  if (!date) return null;
  const dateKey = date instanceof Date
    ? date.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })
    : String(date).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const [year, month, day] = dateKey.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.toISOString().slice(0, 10) === dateKey ? dateKey : null;
}

export function getOperationalWeekRange2026(week: number): OperationalWeekRange2026 | undefined {
  return DATE_TO_WEEK_2026.find((range) => range.week === week);
}

export function getOperationalWeek2026(date: string | Date | null | undefined): number | null {
  const dateKey = toDateKey(date);
  if (!dateKey || !dateKey.startsWith("2026-")) return null;
  return DATE_TO_WEEK_2026.find((range) => dateKey >= range.start && dateKey <= range.end)?.week ?? null;
}

export function getIsoWeekMinusOne(date: string | Date | null | undefined): number | null {
  const dateKey = toDateKey(date);
  if (!dateKey) return null;
  const [year, month, dayOfMonth] = dateKey.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1, dayOfMonth));
  const day = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const iso = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return Math.max(1, iso - 1);
}

export function getOperationalWeek(date: string | Date | null | undefined): number | null {
  const dateKey = toDateKey(date);
  if (!dateKey) return null;
  return dateKey.startsWith("2026-")
    ? getOperationalWeek2026(dateKey)
    : getIsoWeekMinusOne(dateKey);
}

export function getOperationalMonthForDate(date: string | Date | null | undefined): number | null {
  const dateKey = toDateKey(date);
  if (!dateKey) return null;
  if (dateKey.startsWith("2026-")) {
    const week = getOperationalWeek2026(dateKey);
    if (week === null) return null;
    return Number(
      Object.entries(MONTH_TO_WEEKS_2026).find(([, weeks]) => weeks.includes(week))?.[0],
    ) || null;
  }
  return Number(dateKey.slice(5, 7));
}
