"use client";

import { useState } from 'react';
import { Receipt, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useMonthReceipts } from '@/hooks/useReceipts';
import ReceiptModal from './ReceiptModal';
import ReceiptRow from './ReceiptRow';
import type { Area, Receipt as ReceiptType } from '@/lib/types';
import { formatEuro } from '@/lib/categories';
import { currentMonth, monthLabel, shiftMonth } from '@/lib/months';
import { isDueInMonth, sumAmounts } from '@/lib/recurring';
import { useRecurringPayments } from '@/hooks/useRecurringPayments';
import CategorySelect from './CategorySelect';
import PlannedPayments from './PlannedPayments';

interface Props {
  area: Area;
}

export default function MonthlyOverview({ area }: Props) {
  const [month, setMonth] = useState<string>(currentMonth());
  const [category, setCategory] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<ReceiptType | null>(null);

  const { receipts, total, loading, error, refetch, updateReceipt, deleteReceipt } =
    useMonthReceipts(area, month, category, paidBy);

  // TK-0010: getrennt geladen — ein Fehler hier darf die Belege nicht blockieren.
  const recurring = useRecurringPayments(area);
  const planned = recurring.payments.filter(p =>
    isDueInMonth(p, month) && (!category || p.category === category) && (!paidBy || p.paid_by === paidBy));
  const plannedTotal = sumAmounts(planned);

  const isShared = area === 'shared';
  const accentColor = isShared ? 'var(--teal)' : 'var(--accent)';
  const isCurrentMonth = month === currentMonth();
  const hasFilters = category !== '' || paidBy !== '';

  const resetFilters = () => { setCategory(''); setPaidBy(''); };

  return (
    <div className="animate-fade-in">
      {/* Header: Titel + Gesamtsumme des Monats */}
      <div className="page-header">
        <div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
            {monthLabel(month)}
          </h1>
          {!loading && (
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: 2 }}>
              Gesamt:{' '}
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: accentColor }}>
                {formatEuro(total)}
              </span>
              {' '}· {receipts.length} {receipts.length === 1 ? 'Beleg' : 'Belege'}
            </p>
          )}
          {!loading && planned.length > 0 && (
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: 2 }}>
              Inkl. geplanter Zahlungen:{' '}
              <span className="amount" style={{ fontWeight: 700 }}>{formatEuro(total + plannedTotal)}</span>
            </p>
          )}
        </div>

        {/* Monatsnavigation */}
        <div className="page-header-actions">
          <button
            onClick={() => setMonth(shiftMonth(month, -1))}
            className="btn btn-ghost btn-sm"
            title="Vorheriger Monat"
            aria-label="Vorheriger Monat"
            style={{ padding: '5px 8px', flex: '0 0 auto' }}
          >
            <ChevronLeft size={15} />
          </button>
          <input
            type="month"
            value={month}
            onChange={e => { if (e.target.value) setMonth(e.target.value); }}
            className="month-input input-sm"
            aria-label="Monat waehlen"
          />
          <button
            onClick={() => setMonth(shiftMonth(month, 1))}
            className="btn btn-ghost btn-sm"
            title="Naechster Monat"
            aria-label="Naechster Monat"
            style={{ padding: '5px 8px', flex: '0 0 auto' }}
          >
            <ChevronRight size={15} />
          </button>
          {!isCurrentMonth && (
            <button onClick={() => setMonth(currentMonth())} className="btn btn-ghost btn-sm" style={{ flex: '0 0 auto' }}>
              Heute
            </button>
          )}
          <button onClick={() => { refetch(); recurring.refetch(); }} className="btn btn-ghost btn-sm" aria-label="Aktualisieren" disabled={loading} style={{ padding: '5px 8px', flex: '0 0 auto' }}>
            <RefreshCw size={14} style={{ animation: loading ? 'spin 0.6s linear infinite' : 'none' }} />
          </button>
        </div>
      </div>

      {/* Filter innerhalb des Monats */}
      <div className="card filter-row" style={{ padding: '14px 16px', marginBottom: 16 }}>
        <CategorySelect
          value={category}
          onChange={setCategory}
          emptyLabel="Alle Kategorien"
          className="filter-select input-sm"
          aria-label="Kategorie filtern"
        />

        {isShared && (
          <select
            value={paidBy}
            onChange={e => setPaidBy(e.target.value)}
            className="filter-select input-sm"
            aria-label="Ausleger filtern"
          >
            <option value="">Alle Ausleger</option>
            <option value="lena">Lena</option>
            <option value="moritz">Moritz</option>
          </select>
        )}

        {hasFilters && (
          <button onClick={resetFilters} className="btn btn-ghost btn-sm">
            Filter zurücksetzen
          </button>
        )}
      </div>

      {error && (
        <div style={{ background: 'var(--red-bg)', border: '1px solid rgba(232,80,80,0.25)', borderRadius: 'var(--r-md)', padding: '12px 16px', marginBottom: 16, fontSize: '0.875rem', color: 'var(--red)' }}>
          Fehler: {error}
        </div>
      )}

      {recurring.error && (
        <p role="alert" style={{ color: 'var(--red)', fontSize: '0.875rem', marginBottom: 16 }}>{recurring.error}</p>
      )}
      <PlannedPayments payments={planned} month={month} isShared={isShared} />

      {loading ? (
        <div className="loading-center"><span className="loading-spinner" /> Belege werden geladen…</div>
      ) : receipts.length === 0 ? (
        <div className="empty-state card">
          <Receipt size={40} />
          <p style={{ fontWeight: 500 }}>Keine Belege in {monthLabel(month)}</p>
          {hasFilters && (
            <button onClick={resetFilters} className="btn btn-ghost btn-sm" style={{ marginTop: 8 }}>
              Filter zurücksetzen
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {receipts.map((r, i) => (
            <ReceiptRow
              key={r.id}
              receipt={r}
              accentColor={accentColor}
              isShared={isShared}
              animDelay={i * 30}
              onClick={() => setSelectedReceipt(r)}
            />
          ))}
        </div>
      )}

      {selectedReceipt && (
        <ReceiptModal
          receipt={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
          onSave={updateReceipt}
          onDelete={deleteReceipt}
        />
      )}
    </div>
  );
}
