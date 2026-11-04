import { beforeEach, expect, it } from 'vitest';
import { db } from '@/db/db';
import { backupService } from '@/services/backupService';
import { parseBackup } from '@/services/backupValidation';
import { monthlyReports } from '@/services/reportService';
import { statusService } from '@/services/statusService';
import { dashboardSummary } from '@/services/dashboardService';
import { parseCompletionAmount } from '@/services/completionAmount';
import type { Obligation, ObligationStatus } from '@/models/types';
import { backupFixture } from './fixtures/backup';

const now = new Date(2026, 10, 2, 12);
const obligation: Obligation = {
  id: 'internet',
  title: 'Internet',
  categoryId: 'home',
  dueDay: 10,
  priority: 'high',
  frequency: 'monthly',
  isActive: true,
  createdAt: new Date(2026, 0, 1),
  updatedAt: now,
};
const status: ObligationStatus = {
  id: 'paid',
  obligationId: obligation.id,
  year: 2026,
  month: 11,
  status: 'completed',
  amount: 125.5,
  currency: 'PKR',
  completedAt: now,
};
beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear();
  });
});

it('counts current eligible obligations, keeps archived completions, and resets across years', () => {
  const obligations = [
    obligation,
    { ...obligation, id: 'pending' },
    { ...obligation, id: 'future', startMonth: 2026 * 12 + 11 },
    { ...obligation, id: 'archived', isActive: false },
    { ...obligation, id: 'archive-done', isActive: false },
  ];
  const statuses = [
    status,
    { ...status, id: 'a', obligationId: 'archive-done' },
    { ...status, id: 'f', obligationId: 'future', month: 12 },
    { ...status, id: 'old', obligationId: 'pending', year: 2025 },
  ];
  expect(dashboardSummary(obligations, now, statuses)).toMatchObject({
    total: 5,
    monthlyTotal: 3,
    completedThisMonth: 2,
  });
  expect(
    dashboardSummary(obligations, new Date(2027, 0, 1), statuses),
  ).toMatchObject({ monthlyTotal: 3, completedThisMonth: 0 });
  expect(dashboardSummary([], now)).toMatchObject({
    monthlyTotal: 0,
    completedThisMonth: 0,
  });
});

it('groups by occurrence month, separates currencies and signs, and excludes incomplete records', () => {
  const reports = monthlyReports([
    { ...status, amount: 0.1 },
    { ...status, id: 'b', amount: 0.2 },
    { ...status, id: 'c', amount: -20.25 },
    { ...status, id: 'd', amount: 3, currency: 'USD' },
    { ...status, id: 'e', amount: undefined, currency: undefined },
    { ...status, id: 'f', amount: 0 },
    { ...status, id: 'g', status: 'pending' },
    { ...status, id: 'h', status: 'overdue' },
    { ...status, id: 'i', year: 2027, month: 1 },
  ]);
  expect(reports.map((r) => [r.year, r.month])).toEqual([
    [2027, 1],
    [2026, 11],
  ]);
  expect(reports[1]).toMatchObject({
    completed: 6,
    withoutAmount: 1,
    totals: [
      { currency: 'PKR', expenseCents: 2025, incomeCents: 30 },
      { currency: 'USD', expenseCents: 0, incomeCents: 300 },
    ],
  });
});

it('persists signed amounts, protects against duplicate completion, preserves history on edits/archive, and clears on undo', async () => {
  await db.categories.add({ id: 'home', name: 'Home', color: '#123456' });
  await db.obligations.add(obligation);
  await statusService.setCompleted(obligation.id, now, true, now, {
    amount: -500.25,
    currency: 'pkr',
  });
  await statusService.setCompleted(obligation.id, now, true, now, {
    amount: 100,
    currency: 'USD',
  });
  await db.obligations.update(obligation.id, {
    amount: 999,
    currency: 'USD',
    isActive: false,
  });
  db.close();
  await db.open();
  const records = await db.statuses.toArray();
  expect(records).toHaveLength(1);
  expect(records[0]).toMatchObject({ amount: -500.25, currency: 'PKR' });
  expect(monthlyReports(records)[0].totals[0].expenseCents).toBe(50025);
  await db.obligations.update(obligation.id, { isActive: true });
  await statusService.setCompleted(obligation.id, now, false, now);
  expect((await db.statuses.toArray())[0].amount).toBeUndefined();
  expect((await db.statuses.toArray())[0].currency).toBeUndefined();
  expect(monthlyReports(await db.statuses.toArray())).toEqual([]);
  await statusService.setCompleted(obligation.id, now, true, now);
  expect(monthlyReports(await db.statuses.toArray())[0]).toMatchObject({
    withoutAmount: 1,
    totals: [],
  });
});

it.each([
  'abc',
  '1e3',
  '1.234',
  '100,000',
  'Infinity',
  '100000000',
  '-100000000',
  '-',
])('rejects invalid amount %s', (value) => {
  expect(() => parseCompletionAmount(value, 'PKR')).toThrow();
});
it('supports blank, zero and explicit signs', () => {
  expect(parseCompletionAmount(' ', '')).toEqual({});
  expect(parseCompletionAmount('+20.25', 'usd')).toEqual({
    amount: 20.25,
    currency: 'USD',
  });
  expect(parseCompletionAmount('-20.25', 'PKR').amount).toBe(-20.25);
  expect(parseCompletionAmount('0', 'PKR').amount).toBe(0);
  expect(() => parseCompletionAmount('1', '')).toThrow('currency');
});

it('round trips recorded amounts in schema 3 and still imports schema 1 without guessing spending', async () => {
  await backupService.restore(JSON.stringify(backupFixture()));
  expect(monthlyReports(await db.statuses.toArray())[0]).toMatchObject({
    withoutAmount: 1,
    totals: [],
  });
  await db.statuses.update('paid', { amount: -700.25, currency: 'PKR' });
  const exported = await backupService.create();
  expect(JSON.parse(exported.text).schemaVersion).toBe(3);
  await db.statuses.clear();
  await backupService.restore(exported.text);
  expect(await db.statuses.get('paid')).toMatchObject({
    amount: -700.25,
    currency: 'PKR',
  });
});

it.each([
  { amount: '20' },
  { amount: 1.234, currency: 'PKR' },
  { amount: -20, currency: 'P' },
  { amount: 20 },
  { amount: 20, currency: 'PKR', status: 'pending' },
])('rejects invalid completion in backups %j', (fields) => {
  const fixture = backupFixture();
  expect(() =>
    parseBackup(
      JSON.stringify({
        ...fixture,
        data: {
          ...fixture.data,
          statuses: [{ ...fixture.data.statuses[0], ...fields }],
        },
      }),
    ),
  ).toThrow();
});

it('rejects invalid amount and stale month without writing a completion', async () => {
  await db.obligations.add(obligation);
  await expect(
    statusService.setCompleted(obligation.id, now, true, now, {
      amount: NaN,
      currency: 'PKR',
    }),
  ).rejects.toThrow('amount');
  await expect(
    statusService.setCompleted(
      obligation.id,
      now,
      true,
      new Date(2026, 11, 1),
      { amount: 20, currency: 'PKR' },
    ),
  ).rejects.toThrow('month');
  expect(await db.statuses.count()).toBe(0);
});
