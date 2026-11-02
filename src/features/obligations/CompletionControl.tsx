import { useRef, useState } from 'react';
import { CircleCheck, RotateCcw } from 'lucide-react';
import { format } from 'date-fns';
import type { Obligation, ObligationStatus } from '@/models/types';
import { isCompleted } from '@/services/scheduleService';
import { statusService } from '@/services/statusService';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/utils';
import { CompletionDialog } from './CompletionDialog';
import { formatAmount } from '@/services/completionAmount';
export function CompletionControl({
  obligation,
  date,
  statuses,
}: {
  obligation: Obligation;
  date: Date;
  statuses: ObligationStatus[];
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dialogDate, setDialogDate] = useState<Date | null>(null);
  const saving = useRef(false);
  const completed = isCompleted(obligation.id, date, statuses);
  const record = statuses.find(
    (s) =>
      s.obligationId === obligation.id &&
      s.year === date.getFullYear() &&
      s.month === date.getMonth() + 1 &&
      s.status === 'completed',
  );
  async function toggle() {
    if (!completed) {
      setDialogDate(date);
      return;
    }
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      await statusService.setCompleted(obligation.id, date, !completed);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      saving.current = false;
    }
  }
  return (
    <div className="completion-control">
      {completed && (
        <span className="completion-label">
          <CircleCheck size={16} /> Completed · {format(date, 'MMM yyyy')}
        </span>
      )}
      {record?.amount !== undefined && (
        <span className="field-note">
          {record.amount < 0
            ? 'Income'
            : record.amount > 0
              ? 'Expense'
              : 'No income or expense'}{' '}
          · {formatAmount(Math.abs(record.amount), record.currency ?? '')}
        </span>
      )}
      <Button
        variant={completed ? 'outline' : 'default'}
        disabled={busy}
        onClick={() => void toggle()}
        aria-label={`${completed ? 'Undo completion' : 'Mark completed'} for ${obligation.title}, ${format(date, 'MMMM yyyy')}`}
      >
        {completed ? <RotateCcw size={15} /> : <CircleCheck size={15} />}
        {busy
          ? 'Saving…'
          : completed
            ? 'Undo completion'
            : `Complete · ${format(date, 'MMM yyyy')}`}
      </Button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {dialogDate && (
        <CompletionDialog
          obligation={obligation}
          date={dialogDate}
          onClose={() => setDialogDate(null)}
        />
      )}
    </div>
  );
}
