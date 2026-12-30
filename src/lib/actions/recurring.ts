"use server";

import { and, asc, eq, or, type SQL } from "drizzle-orm";
import { z } from "zod";

import { requireBelegbotUser } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import { recurringPayments, type RecurringPaymentRow } from "@/lib/db/schema/recurring-payments";
import type { Area, RecurringPayment, RecurringPaymentInput, User } from "@/lib/types";

// TK-0010: Wiederkehrende Zahlungen. Sichtbarkeit wie bei Belegen:
// privat = nur eigene, gemeinsam = beide Nutzer duerfen sehen und aendern.

type Result = { ok: true } | { ok: false; error: string };

const inputSchema = z
  .object({
    description: z.string().trim().min(1, "Beschreibung fehlt.").max(100, "Beschreibung ist zu lang."),
    amount: z.number("Betrag fehlt.").min(0.01, "Betrag muss größer als 0 sein.").max(99_999_999, "Betrag ist zu hoch."),
    category: z.string().trim().min(1, "Kategorie fehlt.").max(50),
    is_shared: z.boolean(),
    paid_by: z.enum(["lena", "moritz"]),
    start_date: z.iso.date("Startdatum fehlt oder ist ungültig."),
    end_date: z.iso.date("Enddatum ist ungültig.").nullable(),
  })
  .refine((v) => !v.end_date || v.end_date >= v.start_date, "Enddatum liegt vor dem Startdatum.");

function toColumns(input: z.infer<typeof inputSchema>) {
  return {
    description: input.description,
    amount: input.amount.toFixed(2),
    category: input.category,
    isShared: input.is_shared,
    paidBy: input.paid_by,
    startDate: input.start_date,
    endDate: input.end_date,
  };
}

const toRecurringPayment = (r: RecurringPaymentRow): RecurringPayment => ({
  id: r.id,
  owner: r.owner as User,
  is_shared: r.isShared,
  paid_by: r.paidBy as User,
  description: r.description,
  amount: Number(r.amount),
  category: r.category,
  start_date: r.startDate,
  end_date: r.endDate,
});

function editableBy(id: string, me: User): SQL {
  const visible = or(eq(recurringPayments.owner, me), eq(recurringPayments.isShared, true));
  return and(eq(recurringPayments.id, id), visible) as SQL;
}

export async function listRecurringPayments(area: Area): Promise<RecurringPayment[]> {
  const { user } = await requireBelegbotUser();
  const scope = area === "shared"
    ? eq(recurringPayments.isShared, true)
    : and(eq(recurringPayments.isShared, false), eq(recurringPayments.owner, user));
  const rows = await db.select().from(recurringPayments).where(scope).orderBy(asc(recurringPayments.description));
  return rows.map(toRecurringPayment);
}

/** Anlegen (id = null) oder aendern. */
export async function saveRecurringPayment(id: string | null, input: RecurringPaymentInput): Promise<Result> {
  const { user } = await requireBelegbotUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Ungültige Eingabe." };

  const columns = toColumns(parsed.data);
  if (!id) {
    await db.insert(recurringPayments).values({ ...columns, owner: user });
    return { ok: true };
  }
  const updated = await db
    .update(recurringPayments)
    .set({ ...columns, updatedAt: new Date() })
    .where(editableBy(id, user))
    .returning({ id: recurringPayments.id });
  return updated.length > 0 ? { ok: true } : { ok: false, error: "Zahlung nicht gefunden." };
}

export async function deleteRecurringPayment(id: string): Promise<void> {
  const { user } = await requireBelegbotUser();
  await db.delete(recurringPayments).where(editableBy(id, user));
}
