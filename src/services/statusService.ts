import { db } from '@/db/db';
import { currentOccurrence } from './scheduleService';
import type { CompletionAmount } from '@/models/types';
import { validateCompletionAmount } from './completionAmount';
import { canEditHistoryAmount, historyCurrency } from './historyService';
export const statusService = {
  async updatePreviousMonthAmount(
    statusId: string,
    amount: number | undefined,
    now = new Date(),
  ) {
    if (!Number.isFinite(now.getTime())) throw new Error('Invalid date.');
    await db.transaction('rw', db.obligations, db.statuses, async () => {
      const existing = await db.statuses.get(statusId);
      if (!existing) throw new Error('This completion no longer exists.');
      // Recheck at save time: a dialog may have stayed open across a month boundary.
      if (!canEditHistoryAmount(existing, now))
        throw new Error(
          'Only completed obligations from the previous calendar month can be corrected.',
        );
      const obligation = await db.obligations.get(existing.obligationId);
      const payment = validateCompletionAmount(
        amount === undefined
          ? {}
          : { amount, currency: historyCurrency(existing, obligation) },
      );
      await db.statuses.put({
        ...existing,
        amount: payment.amount,
        currency: payment.currency,
      });
    });
  },
  async setCompleted(
    obligationId: string,
    date: Date,
    completed: boolean,
    now = new Date(),
    details: CompletionAmount = {},
  ) {
    if (!Number.isFinite(date.getTime()))
      throw new Error('Invalid completion date.');
    const payment = completed ? validateCompletionAmount(details) : {};
    await db.transaction('rw', db.obligations, db.statuses, async () => {
      const obligation = await db.obligations.get(obligationId);
      if (!obligation?.isActive)
        throw new Error('Only active obligations can be completed.');
      const expected = currentOccurrence(obligation, now);
      if (
        date.getFullYear() !== expected.getFullYear() ||
        date.getMonth() !== expected.getMonth()
      )
        throw new Error('The month has changed. Refresh and try again.');
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const existing = await db.statuses
        .where('[obligationId+year+month]')
        .equals([obligationId, year, month])
        .first();
      // A second tap/tab must not overwrite a completion already saved.
      if (completed && existing?.status === 'completed') return;
      await db.statuses.put({
        ...existing,
        id: existing?.id ?? crypto.randomUUID(),
        obligationId,
        year,
        month,
        status: completed ? 'completed' : 'pending',
        completedAt: completed ? (existing?.completedAt ?? now) : undefined,
        amount: payment.amount,
        currency: payment.currency,
      });
    });
  },
};
