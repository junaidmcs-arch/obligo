import type { ObligationStatus } from '@/models/types';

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
    // Sum integer minor units so decimals such as 0.1 + 0.2 remain exact.
    const cents = Math.round(status.amount * 100);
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
