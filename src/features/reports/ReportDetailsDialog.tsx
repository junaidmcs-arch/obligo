import { format } from 'date-fns';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/button';
import type { Obligation, ObligationStatus } from '@/models/types';
import { formatAmount } from '@/services/completionAmount';
import { reportDetails, type ReportSelection } from '@/services/reportService';

export function ReportDetailsDialog({
  selection,
  statuses,
  obligations,
  onClose,
}: {
  selection: ReportSelection;
  statuses: ObligationStatus[];
  obligations: Obligation[];
  onClose: () => void;
}) {
  const { entries, totalCents } = reportDetails(
    statuses,
    obligations,
    selection,
  );
  const period = format(
    new Date(selection.year, selection.month - 1, 1),
    'MMMM yyyy',
  );
  const title = selection.kind === 'expense' ? 'Expenses' : 'Income';
  const sign = selection.kind === 'expense' ? '-' : '+';
  return (
    <Modal title={`${title} · ${period}`} onClose={onClose}>
      <p className="muted">
        Recorded amounts in {selection.currency} for this obligation month.
      </p>
      {entries.length ? (
        <ul className="report-detail-list" aria-label={`${title} obligations`}>
          {entries.map((entry) => (
            <li className="report-detail-item" key={entry.id}>
              <div className="report-detail-title">
                <strong>{entry.title}</strong>
                {entry.archived && <span className="badge">Archived</span>}
              </div>
              <span>
                {sign}
                {formatAmount(
                  Math.abs(entry.amountCents) / 100,
                  selection.currency,
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">
          No {title.toLowerCase()} recorded in {selection.currency} for {period}
          .
        </p>
      )}
      <p className="report-detail-total">
        <strong>{title} total</strong>
        <strong>{formatAmount(totalCents / 100, selection.currency)}</strong>
      </p>
      <div className="form-actions">
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
}
