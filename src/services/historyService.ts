import type { Obligation, ObligationStatus } from '@/models/types';

/** Calendar months, not the last 30 days. Also handles January → December. */
export function previousMonth(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth() - 1, 1);
}

export function canEditHistoryAmount(
  status: ObligationStatus,
  now: Date,
): boolean {
  const previous = previousMonth(now);
  return (
    status.status === 'completed' &&
    status.year === previous.getFullYear() &&
    status.month === previous.getMonth() + 1
  );
}

export function historyCurrency(
  status: ObligationStatus,
  obligation?: Obligation,
): string {
  return status.currency ?? obligation?.currency ?? 'PKR';
}
