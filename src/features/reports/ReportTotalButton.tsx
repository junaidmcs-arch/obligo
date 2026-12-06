import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { formatAmount } from '@/services/completionAmount';
import type { ReportSelection } from '@/services/reportService';

export function ReportTotalButton({
  selection,
  cents,
  onSelect,
}: {
  selection: ReportSelection;
  cents: number;
  onSelect: (selection: ReportSelection) => void;
}) {
  const period = format(
    new Date(selection.year, selection.month - 1, 1),
    'MMMM yyyy',
  );
  const label = selection.kind === 'expense' ? 'expenses' : 'income';
  return (
    <Button
      variant="ghost"
      className="report-total-button"
      aria-label={`View ${label} for ${period} in ${selection.currency}`}
      aria-haspopup="dialog"
      onClick={() => onSelect(selection)}
    >
      {formatAmount(cents / 100, selection.currency)}
    </Button>
  );
}
