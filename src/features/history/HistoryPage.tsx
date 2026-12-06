import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { History, Pencil } from 'lucide-react';
import type { Obligation, ObligationStatus } from '@/models/types';
import { Button } from '@/components/ui/button';
import { useToday } from '@/hooks/useObligo';
import { canEditHistoryAmount, previousMonth } from '@/services/historyService';
import { formatAmount } from '@/services/completionAmount';
import { HistoryAmountDialog } from './HistoryAmountDialog';

function monthKey(record: ObligationStatus): string {
  return `${record.year}-${record.month}`;
}
function monthLabel(record: ObligationStatus): string {
  return format(new Date(record.year, record.month - 1, 1), 'MMMM yyyy');
}

export function HistoryPage({
  obligations,
  statuses,
}: {
  obligations: Obligation[];
  statuses: ObligationStatus[];
}) {
  const today = useToday();
  const [month, setMonth] = useState('all');
  const [obligationId, setObligationId] = useState('all');
  const [editing, setEditing] = useState<ObligationStatus | null>(null);
  const records = useMemo(
    () =>
      statuses
        .filter((s) => s.status === 'completed')
        .sort(
          (a, b) =>
            b.year - a.year || b.month - a.month || a.id.localeCompare(b.id),
        ),
    [statuses],
  );
  const byId = new Map(obligations.map((o) => [o.id, o]));
  const months = new Map(records.map((s) => [monthKey(s), monthLabel(s)]));
  const available = obligations
    .filter((o) => records.some((s) => s.obligationId === o.id))
    .sort((a, b) => a.title.localeCompare(b.title));
  const selectedMonth = months.has(month) ? month : 'all';
  const selectedObligation = available.some((o) => o.id === obligationId)
    ? obligationId
    : 'all';
  const visible = records.filter(
    (s) =>
      (selectedMonth === 'all' || monthKey(s) === selectedMonth) &&
      (selectedObligation === 'all' || s.obligationId === selectedObligation),
  );
  const groups = [...new Set(visible.map(monthKey))];

  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">YOUR COMPLETED OBLIGATIONS</p>
          <h1>History</h1>
          <p className="muted">
            Look back at what you recorded, month by month.
          </p>
        </div>
      </div>
      <p className="history-policy">
        Amount corrections are available for{' '}
        {format(previousMonth(today), 'MMMM yyyy')} only (the previous calendar
        month). Other months are read-only here.
      </p>
      {records.length > 0 ? (
        <>
          <div className="toolbar history-filters">
            <label>
              Month
              <select
                value={selectedMonth}
                onChange={(event) => setMonth(event.target.value)}
              >
                <option value="all">All months</option>
                {[...months].map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Obligation
              <select
                value={selectedObligation}
                onChange={(event) => setObligationId(event.target.value)}
              >
                <option value="all">All obligations</option>
                {available.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                    {!o.isActive ? ' (archived)' : ''}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {groups.map((key) => (
            <section
              className="history-month"
              key={key}
              aria-label={months.get(key)}
            >
              <h2>{months.get(key)}</h2>
              <div className="obligation-grid">
                {visible
                  .filter((s) => monthKey(s) === key)
                  .map((record) => {
                    const obligation = byId.get(record.obligationId);
                    const editable = canEditHistoryAmount(record, today);
                    const kind =
                      record.amount === undefined
                        ? 'No amount recorded'
                        : record.amount < 0
                          ? 'Expense'
                          : record.amount > 0
                            ? 'Income'
                            : 'No income or expense';
                    return (
                      <article className="panel history-card" key={record.id}>
                        <div className="history-card-heading">
                          <h3>{obligation?.title ?? 'Unknown obligation'}</h3>
                          {obligation && !obligation.isActive && (
                            <span className="badge">Archived</span>
                          )}
                        </div>
                        <p className="muted">{kind}</p>
                        {record.amount !== undefined && (
                          <strong className="history-amount">
                            {record.amount < 0
                              ? '−'
                              : record.amount > 0
                                ? '+'
                                : ''}
                            {formatAmount(
                              Math.abs(record.amount),
                              record.currency ?? 'Unspecified',
                            )}
                          </strong>
                        )}
                        <p className="field-note">
                          {record.completedAt
                            ? `Completed ${format(record.completedAt, 'MMM d, yyyy')}`
                            : 'Completed'}
                        </p>
                        {editable ? (
                          <Button
                            variant="outline"
                            onClick={() => setEditing(record)}
                            aria-label={`Edit amount for ${obligation?.title ?? 'unknown obligation'}, ${monthLabel(record)}`}
                          >
                            <Pencil size={16} /> Edit amount
                          </Button>
                        ) : (
                          <span className="field-note">Read-only</span>
                        )}
                      </article>
                    );
                  })}
              </div>
            </section>
          ))}
          {!visible.length && (
            <div className="panel empty">
              <h2>No matching history</h2>
              <p className="muted">Try another month or obligation.</p>
            </div>
          )}
        </>
      ) : (
        <div className="panel empty">
          <History size={28} />
          <h2>Your completed months, all in one place</h2>
          <p className="muted">
            Complete an obligation to start your history. Recorded amounts will
            appear here.
          </p>
        </div>
      )}
      {editing && (
        <HistoryAmountDialog
          record={editing}
          obligation={byId.get(editing.obligationId)}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
