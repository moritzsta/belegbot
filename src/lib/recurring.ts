// TK-0010: Faelligkeiten wiederkehrender Zahlungen berechnen (reine Funktionen).
// Alle Daten sind ISO-Strings "YYYY-MM-DD" und damit direkt vergleichbar.
import { monthEnd, shiftMonth } from "./months";
import type { RecurringPayment } from "./types";

type Schedule = Pick<RecurringPayment, "start_date" | "end_date">;

/** So viele Tage vor der letzten Zahlung erscheint der Auslauf-Hinweis. */
export const EXPIRY_NOTICE_DAYS = 60;
export const MAX_DURATION_MONTHS = 600;

/** Faelligkeit in einem Monat; der 31. rutscht in kurzen Monaten auf den Monatsletzten. */
export function dueDateInMonth(startDate: string, month: string): string {
  const due = `${month}-${startDate.slice(8, 10)}`;
  const last = monthEnd(month);
  return due > last ? last : due;
}

export function isDueInMonth(p: Schedule, month: string): boolean {
  if (month < p.start_date.slice(0, 7)) return false;
  return !p.end_date || dueDateInMonth(p.start_date, month) <= p.end_date;
}

/** Datum der letzten Zahlung bei einer Laufzeit von n Monaten (n = Anzahl Zahlungen). */
export function endDateForMonths(startDate: string, months: number): string {
  return dueDateInMonth(startDate, shiftMonth(startDate.slice(0, 7), months - 1));
}

/** Letzte tatsaechliche Zahlung, null bei unbegrenzter Laufzeit. */
export function lastDueDate(p: Schedule): string | null {
  if (!p.end_date) return null;
  const endMonth = p.end_date.slice(0, 7);
  const month = isDueInMonth(p, endMonth) ? endMonth : shiftMonth(endMonth, -1);
  return dueDateInMonth(p.start_date, month);
}

/** Naechste Zahlung ab heute (inklusive), null wenn abgelaufen. */
export function nextDueDate(p: Schedule, today: string): string | null {
  if (p.start_date >= today) return p.start_date;
  const month = today.slice(0, 7);
  const thisMonth = dueDateInMonth(p.start_date, month);
  const next = thisMonth >= today ? thisMonth : dueDateInMonth(p.start_date, shiftMonth(month, 1));
  return p.end_date && next > p.end_date ? null : next;
}

/** Laufende Zahlung, deren letzte Wiederholung in den naechsten 60 Tagen liegt. */
export function isExpiringSoon(p: Schedule, today: string): boolean {
  const last = lastDueDate(p);
  if (!last || last < today || p.start_date > today) return false;
  const days = (Date.parse(last) - Date.parse(today)) / 86_400_000;
  return days <= EXPIRY_NOTICE_DAYS;
}

export const sumAmounts = (payments: RecurringPayment[]): number =>
  payments.reduce((sum, p) => sum + p.amount, 0);
