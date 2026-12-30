"use client";

import { useState } from "react";
import { Pencil, Plus, Repeat, Trash2 } from "lucide-react";

import { useCategories } from "@/hooks/useCategories";
import { useRecurringPayments } from "@/hooks/useRecurringPayments";
import { deleteRecurringPayment } from "@/lib/actions/recurring";
import { capitalize, formatDate, formatEuro } from "@/lib/categories";
import { currentMonth, todayIso } from "@/lib/months";
import { isDueInMonth, isExpiringSoon, lastDueDate, nextDueDate, sumAmounts } from "@/lib/recurring";
import type { Area, RecurringPayment, User } from "@/lib/types";
import CategoryIcon from "./CategoryIcon";
import ExpiringHint from "./ExpiringHint";
import RecurringForm from "./RecurringForm";

/** TK-0010: Uebersicht und Verwaltung wiederkehrender Zahlungen. */
export default function RecurringPage({ currentUser, area }: { currentUser: User; area: Area }) {
  const { payments, loading, error, refetch } = useRecurringPayments(area);
  const [editing, setEditing] = useState<RecurringPayment | "new" | null>(null);

  const closeForm = () => setEditing(null);
  const onSaved = () => { closeForm(); refetch(); };
  const monthTotal = sumAmounts(payments.filter((p) => isDueInMonth(p, currentMonth())));

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 style={{ fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.5rem", letterSpacing: "-0.02em" }}>Fixkosten</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", marginTop: 2 }}>
            Wiederkehrende Zahlungen · diesen Monat {formatEuro(monthTotal)}
          </p>
        </div>
        <div className="page-header-actions">
          <button onClick={() => setEditing("new")} className={`btn btn-sm ${area === "shared" ? "btn-teal" : "btn-primary"}`} disabled={editing === "new"}>
            <Plus size={14} /> Neue Zahlung
          </button>
        </div>
      </div>

      <ExpiringHint payments={payments} />
      {error && <p role="alert" style={{ color: "var(--red)", fontSize: "0.875rem", marginBottom: 16 }}>{error}</p>}

      {editing === "new" && (
        <RecurringForm defaultArea={area} defaultUser={currentUser} onSaved={onSaved} onCancel={closeForm} />
      )}

      {loading ? (
        <div className="loading-center"><span className="loading-spinner" /> Zahlungen werden geladen…</div>
      ) : payments.length === 0 ? (
        !error && editing !== "new" && <EmptyState />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {payments.map((p) =>
            editing !== "new" && editing?.id === p.id ? (
              <RecurringForm key={p.id} payment={p} defaultArea={area} defaultUser={currentUser} onSaved={onSaved} onCancel={closeForm} />
            ) : (
              <RecurringRow key={p.id} payment={p} onEdit={() => setEditing(p)} onDeleted={refetch} />
            ),
          )}
        </div>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="empty-state card">
      <Repeat size={40} />
      <p style={{ fontWeight: 500 }}>Noch keine wiederkehrenden Zahlungen</p>
      <p>Trage Miete, Abos oder Versicherungen einmal ein. Sie erscheinen dann in jedem Monat der Laufzeit in der Monatsübersicht.</p>
    </div>
  );
}

/** "unbegrenzt · nächste Zahlung 01.02.2027" */
function describeSchedule(p: RecurringPayment, today: string): string {
  const last = lastDueDate(p);
  const next = nextDueDate(p, today);
  if (!next) return `abgelaufen · letzte Zahlung ${formatDate(last)}`;
  const duration = last ? `bis ${formatDate(last)}` : "unbegrenzt";
  return `${duration} · nächste Zahlung ${formatDate(next)}`;
}

function RecurringRow({ payment: p, onEdit, onDeleted }: { payment: RecurringPayment; onEdit: () => void; onDeleted: () => void }) {
  const { byName, colorOf } = useCategories();
  const today = todayIso();
  const isExpired = !nextDueDate(p, today);

  return (
    <div className="receipt-row" style={{ cursor: "default", flexWrap: "wrap", opacity: isExpired ? 0.6 : 1 }}>
      <CategoryIcon icon={byName(p.category)?.icon ?? null} color={colorOf(p.category)} size={18} />
      <div style={{ flex: "1 1 180px", minWidth: 0 }}>
        <div style={{ fontWeight: 500, fontSize: "0.9rem", overflowWrap: "anywhere" }}>
          {p.description} {isExpiringSoon(p, today) && <span className="badge badge-amber">läuft aus</span>}
        </div>
        <div className="receipt-row-meta" style={{ flexWrap: "wrap" }}>
          <span>{p.category}</span>
          {p.is_shared && <span>{capitalize(p.paid_by)}</span>}
          <span>{describeSchedule(p, today)}</span>
        </div>
      </div>
      <span className="amount" style={{ fontWeight: 700 }}>{formatEuro(p.amount)}</span>
      <div style={{ display: "flex", gap: 6 }}>
        <button onClick={onEdit} className="btn btn-ghost btn-sm" aria-label={`${p.description} bearbeiten`} style={{ padding: "5px 8px" }}><Pencil size={14} /></button>
        <DeleteButton payment={p} onDeleted={onDeleted} />
      </div>
    </div>
  );
}

function DeleteButton({ payment, onDeleted }: { payment: RecurringPayment; onDeleted: () => void }) {
  const [state, setState] = useState<"idle" | "confirm" | "busy" | "failed">("idle");

  const remove = async () => {
    setState("busy");
    try {
      await deleteRecurringPayment(payment.id);
      setState("idle");
      onDeleted();
    } catch {
      setState("failed");
    }
  };

  if (state === "idle") {
    return (
      <button onClick={() => setState("confirm")} className="btn btn-ghost btn-sm" aria-label={`${payment.description} löschen`} style={{ padding: "5px 8px" }}>
        <Trash2 size={14} />
      </button>
    );
  }
  const label = { confirm: "Wirklich löschen?", busy: "Löschen…", failed: "Fehler – erneut?" }[state];
  return (
    <button onClick={remove} onBlur={() => state === "confirm" && setState("idle")} className="btn btn-danger btn-sm" disabled={state === "busy"} autoFocus>
      {label}
    </button>
  );
}
