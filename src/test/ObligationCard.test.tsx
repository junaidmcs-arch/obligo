import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ObligationCard } from '@/features/obligations/ObligationCard';
import type { Obligation, ObligationStatus } from '@/models/types';

const date = new Date(2026, 10, 5);
const obligation: Obligation = {
  id: 'card',
  title: 'Credit card',
  categoryId: 'utilities',
  dueDay: 5,
  priority: 'medium',
  frequency: 'monthly',
  isActive: true,
  createdAt: date,
  updatedAt: date,
  amount: 40000,
  currency: 'PKR',
};
const completion: ObligationStatus = {
  id: 'done',
  obligationId: 'card',
  year: 2026,
  month: 11,
  status: 'completed',
  amount: 43250,
  currency: 'PKR',
};

it('replaces the default with this month’s actual amount, and restores the default for undo or a new month', () => {
  const props = {
    obligation,
    date,
    statuses: [completion],
    onEdit: vi.fn(),
    onArchive: vi.fn(),
  };
  const view = render(<ObligationCard {...props} />);
  expect(screen.getByText('Expense · PKR 43,250.00').tagName).toBe('STRONG');
  expect(screen.queryByText('PKR 40,000')).not.toBeInTheDocument();
  view.rerender(
    <ObligationCard
      {...props}
      statuses={[{ ...completion, status: 'pending' }]}
    />,
  );
  expect(screen.getByText('PKR 40,000')).toBeVisible();
  expect(screen.queryByText(/43,250/)).not.toBeInTheDocument();
  view.rerender(<ObligationCard {...props} date={new Date(2026, 11, 5)} />);
  expect(screen.getByText('PKR 40,000')).toBeVisible();
  expect(screen.queryByText(/43,250/)).not.toBeInTheDocument();
  expect(obligation.amount).toBe(40000);
});

it.each([
  [-500, 'Income · PKR 500.00'],
  [0, 'No income or expense · PKR 0.00'],
  [undefined, 'No amount recorded for this month'],
] as const)(
  'shows recorded amount %s even after archiving, without substituting the default',
  (amount, label) => {
    render(
      <ObligationCard
        obligation={{ ...obligation, isActive: false }}
        date={date}
        statuses={[{ ...completion, amount }]}
        onEdit={vi.fn()}
        onArchive={vi.fn()}
      />,
    );
    expect(screen.getByText(label)).toBeVisible();
    expect(screen.queryByText('PKR 40,000')).not.toBeInTheDocument();
  },
);
