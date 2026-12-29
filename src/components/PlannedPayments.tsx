"use client";

import { Repeat } from "lucide-react";

import { capitalize, formatDate, formatEuro } from "@/lib/categories";
import { dueDateInMonth, sumAmounts } from "@/lib/recurring";
import type { RecurringPayment } from "@/lib/types";

interface Props {
  payments: RecurringPayment[];
  month: string;
  isShared: boolean;
}

/** TK-0010: Wiederkehrende Zahlungen eines Monats als Block in der Monatsuebersicht. */
export default function PlannedPayments({ payments, month, isShared }: Props) {
  if (payments.length === 0) return null;
  const sorted = [...payments].sort((a, b) =>
    dueDateInMonth(a.start_date, month).localeCompare(dueDateInMonth(b.start_date, month)));

  return (
    <section className="card" style={{ padding: "14px 16px", marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 6 }}>
        <h2 style={{ fontWeight: 600, fontSize: "0.95rem", display: "flex", alignItems: "center", gap: 8 }}>
          <Repeat size={14} /> Geplante Zahlungen
        </h2>
        <span className="amount" style={{ fontWeight: 700 }}>{formatEuro(sumAmounts(payments))}</span>
      </div>
      {sorted.map((p) => (
        <div key={p.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "7px 0", borderTop: "1px solid var(--border-subtle)", fontSize: "0.85rem" }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 500, overflowWrap: "anywhere" }}>{p.description}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              {formatDate(dueDateInMonth(p.start_date, month))} · {p.category}{isShared && ` · ${capitalize(p.paid_by)}`}
            </div>
          </div>
          <span className="amount">{formatEuro(p.amount)}</span>
        </div>
      ))}
    </section>
  );
}
