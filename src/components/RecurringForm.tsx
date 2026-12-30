"use client";

import { useState } from "react";

import { saveRecurringPayment } from "@/lib/actions/recurring";
import { formatDate } from "@/lib/categories";
import { todayIso } from "@/lib/months";
import { endDateForMonths, MAX_DURATION_MONTHS } from "@/lib/recurring";
import type { Area, RecurringPayment, RecurringPaymentInput, User } from "@/lib/types";
import CategorySelect from "./CategorySelect";

type Duration = "unlimited" | "months" | "years" | "until";

interface FormState {
  description: string;
  amount: string;
  category: string;
  isShared: boolean;
  paidBy: User;
  startDate: string;
  duration: Duration;
  count: string;
  endDate: string;
}

interface Props {
  payment?: RecurringPayment;
  defaultArea: Area;
  defaultUser: User;
  onSaved: () => void;
  onCancel: () => void;
}

const createForm = (p: RecurringPayment | undefined, area: Area, user: User): FormState => ({
  description: p?.description ?? "",
  amount: p?.amount.toString() ?? "",
  category: p?.category ?? "Sonstiges",
  isShared: p?.is_shared ?? area === "shared",
  paidBy: p?.paid_by ?? user,
  startDate: p?.start_date ?? todayIso(),
  duration: p?.end_date ? "until" : "unlimited",
  count: "12",
  endDate: p?.end_date ?? "",
});

/** Enddatum aus der gewaehlten Laufzeit: null = unbegrenzt, undefined = Eingabe unvollstaendig. */
function resolveEndDate(f: FormState): string | null | undefined {
  if (f.duration === "unlimited") return null;
  if (f.duration === "until") return f.endDate || undefined;
  const months = Number(f.count) * (f.duration === "years" ? 12 : 1);
  const isValid = Number.isInteger(months) && months >= 1 && months <= MAX_DURATION_MONTHS;
  return isValid && f.startDate ? endDateForMonths(f.startDate, months) : undefined;
}

const toInput = (f: FormState, endDate: string | null): RecurringPaymentInput => ({
  description: f.description,
  amount: Number(f.amount),
  category: f.category,
  is_shared: f.isShared,
  paid_by: f.paidBy,
  start_date: f.startDate,
  end_date: endDate,
});

/** TK-0010: Wiederkehrende Zahlung anlegen oder bearbeiten. */
export default function RecurringForm({ payment, defaultArea, defaultUser, onSaved, onCancel }: Props) {
  const [form, setForm] = useState(() => createForm(payment, defaultArea, defaultUser));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  const endDate = resolveEndDate(form);
  const canSave = !busy && form.description.trim() !== "" && Number(form.amount) > 0 && form.startDate !== "" && endDate !== undefined;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave || endDate === undefined) return;
    setBusy(true);
    setError(null);
    try {
      const res = await saveRecurringPayment(payment?.id ?? null, toInput(form, endDate));
      if (res.ok) onSaved();
      else setError(res.error);
    } catch {
      setError("Speichern fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card" style={{ marginBottom: 12, display: "flex", flexDirection: "column", gap: 14 }}>
      <h3 style={{ fontFamily: "var(--font-heading)", fontWeight: 600, fontSize: "0.95rem" }}>
        {payment ? "Zahlung bearbeiten" : "Neue wiederkehrende Zahlung"}
      </h3>
      <div className="grid-2">
        <DetailFields form={form} set={set} />
        <DurationFields form={form} set={set} endDate={endDate} />
      </div>
      {payment && (
        <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
          Änderungen gelten für die gesamte Laufzeit, auch für vergangene Monate.
        </p>
      )}
      {error && <div role="alert" style={{ fontSize: "0.85rem", color: "var(--red)" }}>{error}</div>}
      <div className="modal-actions" style={{ justifyContent: "flex-end", paddingTop: 12 }}>
        <button type="button" onClick={onCancel} className="btn btn-ghost btn-sm">Abbrechen</button>
        <button type="submit" className={`btn btn-sm ${form.isShared ? "btn-teal" : "btn-primary"}`} disabled={!canSave}>
          {busy ? "Speichern…" : "Speichern"}
        </button>
      </div>
    </form>
  );
}

interface FieldsProps {
  form: FormState;
  set: (patch: Partial<FormState>) => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="form-group">
      <span className="form-label">{label}</span>
      {children}
    </label>
  );
}

function DetailFields({ form, set }: FieldsProps) {
  return (
    <>
      <Field label="Beschreibung">
        <input value={form.description} maxLength={100} onChange={(e) => set({ description: e.target.value })} placeholder="z.B. Miete" autoFocus />
      </Field>
      <Field label="Betrag pro Monat (€)">
        <input type="number" inputMode="decimal" step="0.01" min="0.01" value={form.amount} onChange={(e) => set({ amount: e.target.value })} />
      </Field>
      {/* Kein <label>: CategorySelect enthaelt beim Anlegen eigene Buttons. */}
      <div className="form-group">
        <span className="form-label">Kategorie</span>
        <CategorySelect value={form.category} onChange={(category) => set({ category })} allowCreate aria-label="Kategorie" />
      </div>
      <Field label="Bereich">
        <select value={form.isShared ? "shared" : "private"} onChange={(e) => set({ isShared: e.target.value === "shared" })}>
          <option value="private">Privat</option>
          <option value="shared">Gemeinsam</option>
        </select>
      </Field>
      <Field label="Ausleger">
        <select value={form.paidBy} onChange={(e) => set({ paidBy: e.target.value as User })}>
          <option value="lena">Lena</option>
          <option value="moritz">Moritz</option>
        </select>
      </Field>
    </>
  );
}

function DurationFields({ form, set, endDate }: FieldsProps & { endDate: string | null | undefined }) {
  const isCounted = form.duration === "months" || form.duration === "years";
  return (
    <>
      <Field label="Erste Zahlung am">
        <input type="date" value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} />
      </Field>
      <Field label="Laufzeit">
        <select value={form.duration} onChange={(e) => set({ duration: e.target.value as Duration })}>
          <option value="unlimited">Unbegrenzt</option>
          <option value="months">Anzahl Monate</option>
          <option value="years">Anzahl Jahre</option>
          <option value="until">Bis Enddatum</option>
        </select>
      </Field>
      {isCounted && (
        <Field label={form.duration === "years" ? "Jahre" : "Monate"}>
          <input type="number" inputMode="numeric" min="1" step="1" value={form.count} onChange={(e) => set({ count: e.target.value })} />
          {endDate && <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>Letzte Zahlung am {formatDate(endDate)}</span>}
        </Field>
      )}
      {form.duration === "until" && (
        <Field label="Enddatum">
          <input type="date" min={form.startDate} value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} />
        </Field>
      )}
    </>
  );
}
