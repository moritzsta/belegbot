"use client";

import { AlertCircle } from "lucide-react";

import { useRecurringPayments } from "@/hooks/useRecurringPayments";
import { formatDate } from "@/lib/categories";
import { todayIso } from "@/lib/months";
import { isExpiringSoon, lastDueDate } from "@/lib/recurring";
import type { Area, RecurringPayment } from "@/lib/types";

/** TK-0010: Hinweis auf Zahlungen, deren letzte Wiederholung naht. */
export default function ExpiringHint({ payments }: { payments: RecurringPayment[] }) {
  const today = todayIso();
  const expiring = payments.filter((p) => isExpiringSoon(p, today));
  if (expiring.length === 0) return null;

  return (
    <div role="status" style={{
      display: "flex", gap: 10, alignItems: "flex-start",
      padding: "12px 16px", marginBottom: 16,
      background: "var(--accent-bg)", border: "1px solid rgba(232, 168, 56, 0.25)",
      borderRadius: "var(--r-md)", fontSize: "0.85rem", color: "var(--accent)",
    }}>
      <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
      <div>
        {expiring.map((p) => (
          <div key={p.id}>„{p.description}“ läuft aus, letzte Zahlung am {formatDate(lastDueDate(p))}.</div>
        ))}
      </div>
    </div>
  );
}

/** Variante fuers Dashboard, die ihre Daten selbst laedt. */
export function DashboardExpiringHint({ area }: { area: Area }) {
  const { payments } = useRecurringPayments(area);
  return <ExpiringHint payments={payments} />;
}
