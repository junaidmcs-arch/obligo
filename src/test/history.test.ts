import { beforeEach, expect, it } from 'vitest';
import { db } from '@/db/db';
import type { ObligationStatus } from '@/models/types';
import { backupService } from '@/services/backupService';
import {
  canEditHistoryAmount,
  historyCurrency,
} from '@/services/historyService';
import { monthlyReports } from '@/services/reportService';
import { statusService } from '@/services/statusService';
import { backupFixture } from './fixtures/backup';

const now = new Date(2026, 11, 5, 12);
const completion: ObligationStatus = {
  id: 'paid',
  obligationId: 'internet',
  year: 2026,
  month: 11,
  status: 'completed',
  completedAt: new Date(2026, 10, 8, 10),
  notes: 'Receipt retained',
  amount: -125.5,
  currency: 'USD',
};

beforeEach(async () => {
  await backupService.restore(JSON.stringify(backupFixture()));
  await db.statuses.put(completion);
});

it('uses the previous calendar month, including December across the year boundary', () => {
  expect(canEditHistoryAmount(completion, now)).toBe(true);
  expect(canEditHistoryAmount(completion, new Date(2026, 11, 31, 23, 59))).toBe(
    true,
  );
  expect(canEditHistoryAmount(completion, new Date(2027, 0, 1))).toBe(false);
  expect(
    canEditHistoryAmount({ ...completion, month: 12 }, new Date(2027, 0, 1)),
  ).toBe(true);
  expect(
    canEditHistoryAmount(
      { ...completion, year: 2025, month: 12 },
      new Date(2027, 0, 1),
    ),
  ).toBe(false);
});

it.each([
  { month: 12 },
  { month: 10 },
  { year: 2027, month: 1 },
  { status: 'pending' as const },
  { status: 'overdue' as const },
])(
  'rejects a noneditable period or status without changing stored data: %j',
  async (change) => {
    const record = { ...completion, ...change };
    await db.statuses.put(record);
    expect(canEditHistoryAmount(record, now)).toBe(false);
    await expect(
      statusService.updatePreviousMonthAmount(record.id, -50, now),
    ).rejects.toThrow();
    expect(await db.statuses.get(record.id)).toEqual(record);
  },
);

it('rechecks the month at save time if a history dialog crosses into a new month', async () => {
  expect(canEditHistoryAmount(completion, new Date(2026, 11, 31, 23, 59))).toBe(
    true,
  );
  await expect(
    statusService.updatePreviousMonthAmount('paid', -50, new Date(2027, 0, 1)),
  ).rejects.toThrow();
  expect(await db.statuses.get('paid')).toEqual(completion);
});

it('rejects missing records and invalid clocks without creating records', async () => {
  await expect(
    statusService.updatePreviousMonthAmount('missing', 50, now),
  ).rejects.toThrow();
  await expect(
    statusService.updatePreviousMonthAmount('paid', 50, new Date(NaN)),
  ).rejects.toThrow();
  expect(await db.statuses.toArray()).toEqual([completion]);
});

it('corrects an archived completion without changing its currency, identity, completion date, notes, or recurring settings', async () => {
  const obligation = await db.obligations.get('internet');
  expect(obligation?.isActive).toBe(false);
  expect(obligation?.currency).toBe('PKR');
  await statusService.updatePreviousMonthAmount('paid', -432.5, now);
  db.close();
  await db.open();
  expect(await db.statuses.get('paid')).toEqual({
    ...completion,
    amount: -432.5,
  });
  expect(await db.obligations.get('internet')).toEqual(obligation);
  expect(await db.statuses.count()).toBe(1);
});

it('recalculates expenses and income after sign changes, zero, and clearing the optional amount', async () => {
  await statusService.updatePreviousMonthAmount('paid', -99.99, now);
  expect(monthlyReports(await db.statuses.toArray())[0].totals).toEqual([
    { currency: 'USD', expenseCents: 9999, incomeCents: 0 },
  ]);
  await statusService.updatePreviousMonthAmount('paid', 80.25, now);
  expect(monthlyReports(await db.statuses.toArray())[0].totals).toEqual([
    { currency: 'USD', expenseCents: 0, incomeCents: 8025 },
  ]);
  await statusService.updatePreviousMonthAmount('paid', 0, now);
  expect(monthlyReports(await db.statuses.toArray())[0].totals).toEqual([
    { currency: 'USD', expenseCents: 0, incomeCents: 0 },
  ]);
  await statusService.updatePreviousMonthAmount('paid', undefined, now);
  const cleared = await db.statuses.get('paid');
  expect(cleared).toMatchObject({
    status: 'completed',
    completedAt: completion.completedAt,
    notes: completion.notes,
  });
  expect(cleared?.amount).toBeUndefined();
  expect(cleared?.currency).toBeUndefined();
  expect(monthlyReports(await db.statuses.toArray())[0]).toMatchObject({
    completed: 1,
    withoutAmount: 1,
    totals: [],
  });
});

it.each([NaN, Infinity, -Infinity, 100000000, -100000000, 1.234])(
  'rejects invalid corrected amount %s without altering the original',
  async (amount) => {
    await expect(
      statusService.updatePreviousMonthAmount('paid', amount, now),
    ).rejects.toThrow();
    expect(await db.statuses.get('paid')).toEqual(completion);
  },
);

it('uses the obligation currency, then PKR, when adding an amount to a previously blank completion', async () => {
  await db.statuses.put({
    ...completion,
    amount: undefined,
    currency: undefined,
  });
  const record = (await db.statuses.get('paid'))!;
  const obligation = (await db.obligations.get('internet'))!;
  expect(historyCurrency(completion, obligation)).toBe('USD');
  expect(historyCurrency(record, obligation)).toBe('PKR');
  await db.obligations.update('internet', { currency: 'EUR' });
  await statusService.updatePreviousMonthAmount('paid', -10, now);
  expect(await db.statuses.get('paid')).toMatchObject({
    amount: -10,
    currency: 'EUR',
  });
  await statusService.updatePreviousMonthAmount('paid', undefined, now);
  await db.obligations.update('internet', {
    amount: undefined,
    currency: undefined,
  });
  expect(historyCurrency(record)).toBe('PKR');
  await statusService.updatePreviousMonthAmount('paid', 15, now);
  expect(await db.statuses.get('paid')).toMatchObject({
    amount: 15,
    currency: 'PKR',
  });
});

it('round trips corrected amounts and unchanged historical metadata through JSON backup', async () => {
  await statusService.updatePreviousMonthAmount('paid', -250.75, now);
  const backup = await backupService.create();
  await db.statuses.clear();
  await backupService.restore(backup.text);
  expect(await db.statuses.get('paid')).toEqual({
    ...completion,
    amount: -250.75,
  });
  expect(monthlyReports(await db.statuses.toArray())[0].totals).toEqual([
    { currency: 'USD', expenseCents: 25075, incomeCents: 0 },
  ]);
});
