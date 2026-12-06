import type { Obligation, ObligationStatus } from '@/models/types';

export interface CurrencyTotals {
  currency: string;
  expenseCents: number;
  incomeCents: number;
}
export interface MonthlyReport {
  year: number;
  month: number;
  completed: number;
  withoutAmount: number;
  totals: CurrencyTotals[];
}

export interface ReportSelection {
  year: number;
  month: number;
  currency: string;
  kind: 'expense' | 'income';
}

export interface ReportDetail {
  id: string;
  title: string;
  archived: boolean;
  amountCents: number;
}

function amountCents(status: ObligationStatus): number {
  // Both summaries and details use integer minor units to keep totals exact.
  return Math.round((status.amount ?? 0) * 100);
}

/** Select the recorded occurrences behind one total, including archived items. */
export function reportDetails(
  statuses: ObligationStatus[],
  obligations: Obligation[],
  selection: ReportSelection,
): { entries: ReportDetail[]; totalCents: number } {
  const byId = new Map(
    obligations.map((obligation) => [obligation.id, obligation]),
  );
  const entries: ReportDetail[] = [];
  let totalCents = 0;
  for (const status of statuses) {
    if (
      status.status !== 'completed' ||
      status.year !== selection.year ||
      status.month !== selection.month ||
      (status.currency ?? 'Unspecified') !== selection.currency
    )
      continue;
    const cents = amountCents(status);
    if (selection.kind === 'expense' ? cents >= 0 : cents <= 0) continue;
    const obligation = byId.get(status.obligationId);
    entries.push({
      id: status.id,
      title: obligation?.title ?? 'Unavailable obligation',
      archived: obligation?.isActive === false,
      amountCents: cents,
    });
    totalCents += Math.abs(cents);
  }
  entries.sort(
    (a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id),
  );
  return { entries, totalCents };
}

/** Reports follow the obligation period, including early completions and archives. */
export function monthlyReports(statuses: ObligationStatus[]): MonthlyReport[] {
  const months = new Map<number, MonthlyReport>();
  for (const status of statuses) {
    if (status.status !== 'completed') continue;
    const key = status.year * 12 + status.month - 1;
    let report = months.get(key);
    if (!report) {
      report = {
        year: status.year,
        month: status.month,
        completed: 0,
        withoutAmount: 0,
        totals: [],
      };
      months.set(key, report);
    }
    report.completed++;
    if (status.amount === undefined) {
      report.withoutAmount++;
      continue;
    }
    const currency = status.currency ?? 'Unspecified';
    let total = report.totals.find((item) => item.currency === currency);
    if (!total) {
      total = { currency, expenseCents: 0, incomeCents: 0 };
      report.totals.push(total);
    }
    const cents = amountCents(status);
    if (cents < 0) total.expenseCents -= cents;
    if (cents > 0) total.incomeCents += cents;
  }
  return [...months.entries()]
    .sort(([a], [b]) => b - a)
    .map(([, report]) => ({
      ...report,
      totals: report.totals.sort((a, b) =>
        a.currency.localeCompare(b.currency),
      ),
    }));
}
