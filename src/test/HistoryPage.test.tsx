import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { HistoryPage } from '@/features/history/HistoryPage';
import { HistoryAmountDialog } from '@/features/history/HistoryAmountDialog';
import type { Obligation, ObligationStatus } from '@/models/types';
import { statusService } from '@/services/statusService';

vi.mock('@/hooks/useObligo', () => ({
  useToday: () => new Date(2026, 11, 5, 12),
}));

const obligation: Obligation = {
  id: 'internet',
  title: 'Internet',
  categoryId: 'home',
  dueDay: 10,
  priority: 'high',
  frequency: 'monthly',
  isActive: false,
  amount: 3000,
  currency: 'PKR',
  createdAt: new Date(2026, 0, 1),
  updatedAt: new Date(2026, 10, 1),
};
const record: ObligationStatus = {
  id: 'internet-nov',
  obligationId: obligation.id,
  year: 2026,
  month: 11,
  status: 'completed',
  amount: -4325.5,
  currency: 'USD',
  completedAt: new Date(2026, 10, 8),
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

it('shows archived completed history newest first and permits editing only the previous month', () => {
  render(
    <HistoryPage
      obligations={[obligation]}
      statuses={[
        { ...record, id: 'old', month: 10 },
        record,
        { ...record, id: 'current', month: 12 },
        { ...record, id: 'pending', month: 9, status: 'pending' },
      ]}
    />,
  );
  expect(
    screen
      .getAllByRole('region')
      .map((section) => section.getAttribute('aria-label')),
  ).toEqual(['December 2026', 'November 2026', 'October 2026']);
  const november = within(
    screen.getByRole('region', { name: 'November 2026' }),
  );
  expect(november.getByText('Archived')).toBeVisible();
  expect(november.getByText('−USD 4,325.50')).toBeVisible();
  expect(
    screen.getAllByRole('button', { name: /Edit amount for/ }),
  ).toHaveLength(1);
  expect(
    november.getByRole('button', {
      name: 'Edit amount for Internet, November 2026',
    }),
  ).toBeVisible();
  expect(screen.getAllByText('Read-only')).toHaveLength(2);
  expect(
    screen.queryByRole('region', { name: 'September 2026' }),
  ).not.toBeInTheDocument();
});

it('combines month and obligation filters, including archived obligations and no matching results', () => {
  render(
    <HistoryPage
      obligations={[
        obligation,
        { ...obligation, id: 'rent', title: 'Rent collection', isActive: true },
      ]}
      statuses={[
        record,
        { ...record, id: 'old', month: 10 },
        { ...record, id: 'rent-nov', obligationId: 'rent', amount: 15000 },
      ]}
    />,
  );
  expect(
    screen.getByRole('option', { name: 'Internet (archived)' }),
  ).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Month'), {
    target: { value: '2026-11' },
  });
  fireEvent.change(screen.getByLabelText('Obligation'), {
    target: { value: 'rent' },
  });
  expect(
    screen.getByRole('heading', { name: 'Rent collection' }),
  ).toBeVisible();
  expect(
    screen.queryByRole('heading', { name: 'Internet' }),
  ).not.toBeInTheDocument();
  expect(screen.getByText('+USD 15,000.00')).toBeVisible();
  fireEvent.change(screen.getByLabelText('Month'), {
    target: { value: '2026-10' },
  });
  expect(
    screen.getByRole('heading', { name: 'No matching history' }),
  ).toBeVisible();
  fireEvent.change(screen.getByLabelText('Obligation'), {
    target: { value: 'internet' },
  });
  expect(screen.getByRole('heading', { name: 'Internet' })).toBeVisible();
  expect(screen.getByText('Read-only')).toBeVisible();
});

it('opens the recorded actual amount instead of the recurring default, then cancels without saving', () => {
  const save = vi
    .spyOn(statusService, 'updatePreviousMonthAmount')
    .mockResolvedValue();
  render(<HistoryPage obligations={[obligation]} statuses={[record]} />);
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Edit amount for Internet, November 2026',
    }),
  );
  const dialog = within(screen.getByRole('dialog'));
  expect(dialog.getByLabelText('Amount (optional)')).toHaveValue('-4325.5');
  expect(dialog.getByText('USD')).toBeVisible();
  expect(
    dialog.queryByRole('textbox', { name: 'Currency' }),
  ).not.toBeInTheDocument();
  fireEvent.change(dialog.getByLabelText('Amount (optional)'), {
    target: { value: '-5000' },
  });
  fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(save).not.toHaveBeenCalled();
});

it.each([
  ['-43250.25', -43250.25],
  ['+500', 500],
  ['0', 0],
  ['', undefined],
])(
  'saves corrected amount %s with the recorded sign or clears an optional amount',
  async (text, amount) => {
    const save = vi
      .spyOn(statusService, 'updatePreviousMonthAmount')
      .mockResolvedValue();
    const close = vi.fn();
    render(
      <HistoryAmountDialog
        record={record}
        obligation={obligation}
        onClose={close}
      />,
    );
    fireEvent.change(screen.getByLabelText('Amount (optional)'), {
      target: { value: text },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save amount' }));
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(save).toHaveBeenCalledExactlyOnceWith(record.id, amount);
    expect(obligation.amount).toBe(3000);
  },
);

it('leaves a previously unrecorded amount blank and distinguishes zero in history', () => {
  const view = render(
    <HistoryAmountDialog
      record={{ ...record, amount: undefined, currency: undefined }}
      obligation={obligation}
      onClose={vi.fn()}
    />,
  );
  expect(screen.getByLabelText('Amount (optional)')).toHaveValue('');
  view.unmount();
  render(
    <HistoryPage
      obligations={[obligation]}
      statuses={[
        { ...record, amount: undefined, currency: undefined },
        { ...record, id: 'old-zero', month: 10, amount: 0 },
      ]}
    />,
  );
  expect(screen.getByText('No amount recorded')).toBeVisible();
  expect(screen.getByText('No income or expense')).toBeVisible();
  expect(screen.getByText('USD 0.00')).toBeVisible();
});

it('rejects malformed amounts before saving and keeps input available for correction', async () => {
  const save = vi
    .spyOn(statusService, 'updatePreviousMonthAmount')
    .mockResolvedValue();
  const close = vi.fn();
  render(
    <HistoryAmountDialog
      record={record}
      obligation={obligation}
      onClose={close}
    />,
  );
  fireEvent.change(screen.getByLabelText('Amount (optional)'), {
    target: { value: '-12.345' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save amount' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'two decimal places',
  );
  expect(screen.getByLabelText('Amount (optional)')).toHaveValue('-12.345');
  expect(save).not.toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();
});

it('supports mobile sign buttons and preserves input after a failed save for retry', async () => {
  const save = vi
    .spyOn(statusService, 'updatePreviousMonthAmount')
    .mockRejectedValueOnce(new Error('Storage is full.'))
    .mockResolvedValue();
  const close = vi.fn();
  render(
    <HistoryAmountDialog
      record={record}
      obligation={obligation}
      onClose={close}
    />,
  );
  fireEvent.change(screen.getByLabelText('Amount (optional)'), {
    target: { value: '800' },
  });
  fireEvent.click(screen.getByRole('button', { name: '− Expense' }));
  expect(screen.getByLabelText('Amount (optional)')).toHaveValue('-800');
  fireEvent.click(screen.getByRole('button', { name: '+ Income' }));
  expect(screen.getByLabelText('Amount (optional)')).toHaveValue('800');
  fireEvent.click(screen.getByRole('button', { name: 'Save amount' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Storage is full.',
  );
  expect(screen.getByLabelText('Amount (optional)')).toHaveValue('800');
  expect(close).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Save amount' }));
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(save).toHaveBeenCalledTimes(2);
  expect(save).toHaveBeenLastCalledWith(record.id, 800);
});
