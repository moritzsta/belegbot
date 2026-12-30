// Kalendermonate als "YYYY-MM" — gemeinsam fuer Monatsuebersicht und TK-0010.

const pad = (n: number): string => String(n).padStart(2, "0");

/** Heutiges Datum als "YYYY-MM-DD" (lokale Zeit, wie das Belegdatum). */
export function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Aktueller Kalendermonat als "YYYY-MM" (lokale Zeit). */
export function currentMonth(): string {
  return todayIso().slice(0, 7);
}

/** Monat verschieben: shiftMonth("2026-01", -1) === "2025-12". */
export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(year, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

/** Letzter Tag des Monats als ISO-Datum. */
export function monthEnd(month: string): string {
  const [year, m] = month.split("-").map(Number) as [number, number];
  return `${month}-${pad(new Date(Date.UTC(year, m, 0)).getUTCDate())}`;
}

/** "2026-09" → "September 2026" */
export function monthLabel(month: string): string {
  const [year, m] = month.split("-").map(Number) as [number, number];
  return new Date(year, m - 1, 1).toLocaleDateString("de-DE", { month: "long", year: "numeric" });
}
