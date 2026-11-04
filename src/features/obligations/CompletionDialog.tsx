import { useRef, useState, type SubmitEvent } from 'react';
import { format } from 'date-fns';
import type { Obligation } from '@/models/types';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/button';
import { parseCompletionAmount } from '@/services/completionAmount';
import { statusService } from '@/services/statusService';
import { errorMessage } from '@/lib/utils';

export function CompletionDialog({
  obligation,
  date,
  onClose,
}: {
  obligation: Obligation;
  date: Date;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState(() =>
    obligation.amount === undefined ? '' : String(-obligation.amount),
  );
  const [currency, setCurrency] = useState(obligation.currency ?? 'PKR');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const income = Boolean(amount.trim()) && !amount.trim().startsWith('-');
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const details = parseCompletionAmount(amount, currency);
      await statusService.setCompleted(
        obligation.id,
        date,
        true,
        new Date(),
        details,
      );
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  return (
    <Modal title="Complete obligation" onClose={onClose} dismissible={!busy}>
      <p>
        <strong>{obligation.title}</strong> · {format(date, 'MMMM yyyy')}
      </p>
      <p className="muted">
        Review the amount for this month. You can change it or clear it to
        complete without an amount.
      </p>
      <form className="form-stack" onSubmit={submit}>
        <label>
          Amount (optional)
          <input
            name="completionAmount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            maxLength={14}
            placeholder="e.g. 2500 or -5000"
            value={amount}
            disabled={busy}
            aria-describedby="amount-help"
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
        <p id="amount-help" className="field-note">
          Negative (−) = expense. Positive (+) = income. Zero records no income
          or expense. Use the buttons if your keyboard has no minus key.
        </p>
        <label>
          Currency
          <input
            name="completionCurrency"
            maxLength={3}
            value={currency}
            placeholder="PKR"
            disabled={busy || !amount.trim()}
            onChange={(event) => setCurrency(event.target.value.toUpperCase())}
          />
        </label>
        <p className="field-note">
          This amount goes into the {format(date, 'MMMM yyyy')} report. Your
          recurring obligation stays active.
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
          <Button disabled={busy}>
            {busy ? 'Saving…' : 'Save completion'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
