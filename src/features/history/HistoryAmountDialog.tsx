import { useRef, useState, type SubmitEvent } from 'react';
import { format } from 'date-fns';
import type { Obligation, ObligationStatus } from '@/models/types';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/button';
import { parseCompletionAmount } from '@/services/completionAmount';
import { historyCurrency } from '@/services/historyService';
import { statusService } from '@/services/statusService';
import { errorMessage } from '@/lib/utils';

export function HistoryAmountDialog({
  record,
  obligation,
  onClose,
}: {
  record: ObligationStatus;
  obligation?: Obligation;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState(
    record.amount === undefined ? '' : String(record.amount),
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const currency = historyCurrency(record, obligation);
  const month = format(new Date(record.year, record.month - 1, 1), 'MMMM yyyy');
  const income = Boolean(amount.trim()) && !amount.trim().startsWith('-');

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const details = parseCompletionAmount(amount, currency);
      await statusService.updatePreviousMonthAmount(record.id, details.amount);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Correct last month’s amount"
      onClose={onClose}
      dismissible={!busy}
    >
      <p>
        <strong>{obligation?.title ?? 'Unknown obligation'}</strong> · {month}
      </p>
      <p className="muted">
        This updates the recorded amount in your {month} report.
      </p>
      <form className="form-stack" onSubmit={submit}>
        <label>
          Amount (optional)
          <input
            name="historyAmount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            maxLength={14}
            value={amount}
            disabled={busy}
            aria-describedby="history-amount-help"
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
        <div className="tabs amount-direction" aria-label="Amount type">
          <button
            type="button"
            disabled={busy}
            aria-pressed={!income}
            className={!income ? 'selected' : ''}
            onClick={() => setAmount(`-${amount.trim().replace(/^[+-]/, '')}`)}
          >
            − Expense
          </button>
          <button
            type="button"
            disabled={busy}
            aria-pressed={income}
            className={income ? 'selected' : ''}
            onClick={() => setAmount(amount.trim().replace(/^[+-]/, ''))}
          >
            + Income
          </button>
        </div>
        <p id="history-amount-help" className="field-note">
          Negative (−) = expense. Positive (+) = income. Clear the field to
          remove the recorded amount, or enter zero for no income or expense.
        </p>
        <p className="field-note">
          Currency: <strong>{currency}</strong>
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button disabled={busy}>{busy ? 'Saving…' : 'Save amount'}</Button>
        </div>
      </form>
    </Modal>
  );
}
