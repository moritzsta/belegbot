// TK-0010: Wiederkehrende monatliche Zahlungen (Miete, Abos, Versicherungen).
// Gespeichert wird nur die Regel, KEINE Belege pro Monat: die Faelligkeiten
// werden beim Anzeigen berechnet (src/lib/recurring.ts).
// Angelegt per scripts/migrate-tk0010-recurring.mjs (idempotent, kein db:push).
import { pgTable, uuid, text, boolean, numeric, date, timestamp, index } from "drizzle-orm/pg-core";

export const recurringPayments = pgTable(
  "belegbot_recurring_payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),

    // Ownership wie bei Belegen — 'lena' | 'moritz'
    owner: text("owner").notNull(),
    isShared: boolean("is_shared").default(false).notNull(),
    paidBy: text("paid_by").notNull(),

    description: text("description").notNull(),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    // Freitext ohne Fremdschluessel, wie receipts.category
    category: text("category").notNull(),

    // Der Tag des Startdatums ist zugleich der monatliche Faelligkeitstag.
    startDate: date("start_date").notNull(),
    // null = unbegrenzte Laufzeit
    endDate: date("end_date"),
  },
  (t) => [index("belegbot_recurring_payments_owner_idx").on(t.owner)],
);

export type RecurringPaymentRow = typeof recurringPayments.$inferSelect;
