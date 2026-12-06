import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, expect, it } from 'vitest';
import { ReportsPage } from '@/features/reports/ReportsPage';
import type { Obligation, ObligationStatus } from '@/models/types';
import {
  monthlyReports,
  reportDetails,
  type ReportSelection,
} from '@/services/reportService';

const selection: ReportSelection = {
  year: 2026,
  month: 11,
  currency: 'PKR',
  kind: 'expense',
};
function obligation(id: string, title: string, isActive = true): Obligation {
  return {
    id,
    title,
    isActive,
    categoryId: 'home',
    dueDay: 10,
    priority: 'medium',
    frequency: 'monthly',
    amount: 99999,
    currency: 'PKR',
    createdAt: new Date(2026, 0, 1),
    updatedAt: new Date(2026, 0, 1),
  };
}
function status(
  id: string,
  changes: Partial<ObligationStatus> = {},
): ObligationStatus {
  return {
    id,
    obligationId: id,
    year: 2026,
    month: 11,
    status: 'completed',
    amount: -100,
    currency: 'PKR',
    // Completion date must not determine the report month.
    completedAt: new Date(2026, 9, 30),
    ...changes,
  };
}

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
  };
});

it('selects only contributions for the chosen month, currency and direction, including archives', () => {
  const obligations = [
    obligation('bill', 'Internet'),
    obligation('old', 'Archived bill', false),
  ];
  const records = [
    status('bill', { amount: -0.1 }),
    status('old', { amount: -0.2 }),
    status('income', { amount: 10 }),
    status('pending', { status: 'pending' }),
    status('overdue', { status: 'overdue' }),
    status('zero', { amount: 0 }),
    status('blank', { amount: undefined, currency: undefined }),
    status('other-currency', { currency: 'USD' }),
    status('other-year', { year: 2025 }),
    status('other-month', { month: 10 }),
  ];
  const details = reportDetails(records, obligations, selection);
  expect(details.entries).toEqual([
    { id: 'old', title: 'Archived bill', archived: true, amountCents: -20 },
    { id: 'bill', title: 'Internet', archived: false, amountCents: -10 },
  ]);
  expect(details.totalCents).toBe(30);
  const summary = monthlyReports(records).find(
    (report) => report.year === 2026 && report.month === 11,
  );
  expect(
    summary?.totals.find((total) => total.currency === 'PKR')?.expenseCents,
  ).toBe(details.totalCents);
  expect(
    reportDetails(records, obligations, { ...selection, kind: 'income' }),
  ).toEqual({
    entries: [
      {
        id: 'income',
        title: 'Unavailable obligation',
        archived: false,
        amountCents: 1000,
      },
    ],
    totalCents: 1000,
  });
});

it('opens expense and income lists with actual signed amounts and reconciling totals', () => {
  const obligations = [
    obligation('internet', 'Internet'),
    obligation('bill', 'Electricity', false),
    obligation('rent', 'Rent collected'),
  ];
  render(
    <ReportsPage
      obligations={obligations}
      statuses={[
        status('internet', { amount: -125.5 }),
        status('bill', { amount: -50 }),
        status('rent', { amount: 300 }),
        status('dollars', { currency: 'USD', amount: -60 }),
      ]}
    />,
  );
  fireEvent.click(
    screen.getByRole('button', {
      name: 'View expenses for November 2026 in PKR',
    }),
  );
  let dialog = within(
    screen.getByRole('dialog', { name: 'Expenses · November 2026' }),
  );
  expect(dialog.getByText('Internet')).toBeVisible();
  expect(dialog.getByText('Electricity')).toBeVisible();
  expect(dialog.getByText('Archived')).toBeVisible();
  expect(dialog.getByText('-PKR 125.50')).toBeVisible();
  expect(dialog.getByText('-PKR 50.00')).toBeVisible();
  expect(dialog.getByText('PKR 175.50')).toBeVisible();
  expect(dialog.queryByText('Rent collected')).not.toBeInTheDocument();
  expect(dialog.queryByText(/USD/)).not.toBeInTheDocument();
  fireEvent.click(dialog.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole('button', {
      name: 'View income for November 2026 in PKR',
    }),
  );
  dialog = within(
    screen.getByRole('dialog', { name: 'Income · November 2026' }),
  );
  expect(dialog.getByText('Rent collected')).toBeVisible();
  expect(dialog.getByText('+PKR 300.00')).toBeVisible();
  expect(dialog.getByText('PKR 300.00')).toBeVisible();
  expect(dialog.queryByText('Internet')).not.toBeInTheDocument();
});

it('updates an open detail list when amounts change and explains a zero total', () => {
  const obligations = [obligation('bill', 'Internet')];
  const view = render(
    <ReportsPage obligations={obligations} statuses={[status('bill')]} />,
  );
  fireEvent.click(
    screen.getByRole('button', {
      name: 'View expenses for November 2026 in PKR',
    }),
  );
  view.rerender(
    <ReportsPage
      obligations={obligations}
      statuses={[status('bill', { amount: -80 })]}
    />,
  );
  expect(
    within(screen.getByRole('dialog')).getByText('-PKR 80.00'),
  ).toBeVisible();
  view.rerender(
    <ReportsPage
      obligations={obligations}
      statuses={[status('bill', { amount: 80 })]}
    />,
  );
  const dialog = within(screen.getByRole('dialog'));
  expect(
    dialog.getByText('No expenses recorded in PKR for November 2026.'),
  ).toBeVisible();
  expect(dialog.getByText('PKR 0.00')).toBeVisible();
  expect(dialog.queryByRole('list')).not.toBeInTheDocument();
  fireEvent.click(dialog.getByRole('button', { name: 'Close' }));
  fireEvent.click(
    screen.getByRole('button', {
      name: 'View expenses for November 2026 in PKR',
    }),
  );
  expect(
    screen.getByText('No expenses recorded in PKR for November 2026.'),
  ).toBeVisible();
});
