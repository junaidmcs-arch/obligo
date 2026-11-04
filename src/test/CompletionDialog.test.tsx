import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { CompletionDialog } from '@/features/obligations/CompletionDialog';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { MonthlyProgress } from '@/features/dashboard/MonthlyProgress';
import { statusService } from '@/services/statusService';
import type { Obligation, ObligationStatus } from '@/models/types';

const date = new Date(2026, 10, 10);
const obligation: Obligation = {
  id: 'test',
  title: 'Internet',
  categoryId: 'home',
  dueDay: 10,
  priority: 'high',
  frequency: 'monthly',
  isActive: true,
  amount: 3000,
  currency: 'PKR',
  createdAt: date,
  updatedAt: date,
};
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
  };
});
afterEach(() => vi.restoreAllMocks());

it('prefills the saved amount and cancels without recording it', () => {
  const save = vi.spyOn(statusService, 'setCompleted').mockResolvedValue();
  const close = vi.fn();
  render(
    <CompletionDialog obligation={obligation} date={date} onClose={close} />,
  );
  expect(screen.getByLabelText('Amount (optional)')).toHaveValue('-3000');
  expect(screen.getByLabelText('Currency')).toHaveValue('PKR');
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(close).toHaveBeenCalledOnce();
  expect(save).not.toHaveBeenCalled();
});

it.each([3000, 0, undefined])(
  'saves the prefilled amount %s only on confirmation',
  async (amount) => {
    const save = vi.spyOn(statusService, 'setCompleted').mockResolvedValue();
    const close = vi.fn();
    render(
      <CompletionDialog
        obligation={{ ...obligation, amount }}
        date={date}
        onClose={close}
      />,
    );
    expect(screen.getByLabelText('Amount (optional)')).toHaveValue(
      amount === undefined ? '' : String(-amount),
    );
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Save completion' }));
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(save).toHaveBeenCalledWith(
      'test',
      date,
      true,
      expect.any(Date),
      amount === undefined
        ? {}
        : { amount: amount === 0 ? 0 : -amount, currency: 'PKR' },
    );
  },
);

it('allows clearing a prefilled amount without changing the recurring obligation', async () => {
  const save = vi.spyOn(statusService, 'setCompleted').mockResolvedValue();
  const close = vi.fn();
  render(
    <CompletionDialog obligation={obligation} date={date} onClose={close} />,
  );
  fireEvent.change(screen.getByLabelText('Amount (optional)'), {
    target: { value: '' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save completion' }));
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(save).toHaveBeenCalledWith('test', date, true, expect.any(Date), {});
  expect(obligation.amount).toBe(3000);
});

it.each([
  ['+2500.50', 2500.5],
  ['-7000', -7000],
  ['0', 0],
])('saves signed amount %s with its currency', async (text, amount) => {
  const save = vi.spyOn(statusService, 'setCompleted').mockResolvedValue();
  const close = vi.fn();
  render(
    <CompletionDialog obligation={obligation} date={date} onClose={close} />,
  );
  fireEvent.change(screen.getByLabelText('Amount (optional)'), {
    target: { value: text },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save completion' }));
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(save).toHaveBeenCalledWith('test', date, true, expect.any(Date), {
    amount,
    currency: 'PKR',
  });
});

it('allows income on mobile without typing a minus, preserves failed input, and retries', async () => {
  const save = vi
    .spyOn(statusService, 'setCompleted')
    .mockRejectedValueOnce(new Error('Storage is full.'))
    .mockResolvedValue();
  const close = vi.fn();
  render(
    <CompletionDialog obligation={obligation} date={date} onClose={close} />,
  );
  fireEvent.change(screen.getByLabelText('Amount (optional)'), {
    target: { value: '500' },
  });
  fireEvent.click(screen.getByRole('button', { name: '+ Income' }));
  expect(screen.getByLabelText('Amount (optional)')).toHaveValue('500');
  fireEvent.click(screen.getByRole('button', { name: 'Save completion' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Storage is full.',
  );
  expect(close).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Amount (optional)')).toHaveValue('500');
  fireEvent.click(screen.getByRole('button', { name: 'Save completion' }));
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(save).toHaveBeenCalledTimes(2);
});

it('rejects malformed values without saving and explains the error', async () => {
  const save = vi.spyOn(statusService, 'setCompleted').mockResolvedValue();
  render(
    <CompletionDialog obligation={obligation} date={date} onClose={vi.fn()} />,
  );
  fireEvent.change(screen.getByLabelText('Amount (optional)'), {
    target: { value: '12.345' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save completion' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'two decimal places',
  );
  expect(save).not.toHaveBeenCalled();
});

it('shows monthly totals, filters years, and refreshes when completion is undone', () => {
  const status: ObligationStatus = {
    id: 's',
    obligationId: 'test',
    year: 2026,
    month: 11,
    status: 'completed',
    amount: -125.5,
    currency: 'PKR',
  };
  const records = [status, { ...status, id: 'old', year: 2025, amount: 100 }];
  const view = render(<ReportsPage statuses={records} />);
  expect(screen.getByRole('heading', { name: 'November 2026' })).toBeVisible();
  expect(screen.getByText('PKR 125.50')).toBeVisible();
  fireEvent.change(screen.getByLabelText('Year'), {
    target: { value: '2025' },
  });
  expect(
    screen.queryByRole('heading', { name: 'November 2026' }),
  ).not.toBeInTheDocument();
  expect(screen.getByText('PKR 100.00')).toBeVisible();
  view.rerender(<ReportsPage statuses={[{ ...status, status: 'pending' }]} />);
  expect(screen.getByText('Your monthly picture starts here')).toBeVisible();
});

it('renders completion progress and handles the empty month', () => {
  const view = render(<MonthlyProgress completed={2} total={5} date={date} />);
  expect(
    screen.getByRole('progressbar', {
      name: '2 out of 5 obligations completed this month',
    }),
  ).toHaveAttribute('value', '2');
  expect(
    within(screen.getByRole('region')).getByText(/3 remaining/),
  ).toBeVisible();
  view.rerender(<MonthlyProgress completed={0} total={0} date={date} />);
  expect(screen.getByText(/No obligations scheduled/)).toBeVisible();
});
