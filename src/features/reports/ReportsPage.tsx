import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { ChartNoAxesCombined, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import type { Obligation, ObligationStatus } from '@/models/types';
import { monthlyReports, type ReportSelection } from '@/services/reportService';
import { ReportTotalButton } from './ReportTotalButton';
import { ReportDetailsDialog } from './ReportDetailsDialog';

export function ReportsPage({
  statuses,
  obligations = [],
}: {
  statuses: ObligationStatus[];
  obligations?: Obligation[];
}) {
  const reports = useMemo(() => monthlyReports(statuses), [statuses]);
  const [selection, setSelection] = useState<ReportSelection | null>(null);
  const years = [...new Set(reports.map((report) => report.year))];
  const [selectedYear, setSelectedYear] = useState('all');
  const year =
    selectedYear === 'all' || years.includes(Number(selectedYear))
      ? selectedYear
      : 'all';
  const visible = reports.filter(
    (report) => year === 'all' || report.year === Number(year),
  );
  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">YOUR MONTHLY RECORD</p>
          <h1>Reports</h1>
          <p className="muted">
            Income and expenses from completed obligations.
          </p>
        </div>
      </div>
      <div className="panel report-intro">
        <ChartNoAxesCombined size={24} aria-hidden="true" />
        <p>
          Amounts are grouped by the obligation’s month, even when completed
          early. Negative amounts are expenses; positive amounts are income.
          Currencies are shown separately, without conversion. Select a total to
          see the obligations behind it.
        </p>
      </div>
      {reports.length ? (
        <>
          <div className="toolbar">
            <label className="report-year">
              Year
              <select
                value={year}
                onChange={(event) => setSelectedYear(event.target.value)}
              >
                <option value="all">All years</option>
                {years.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <p className="muted">
              {visible.length} {visible.length === 1 ? 'month' : 'months'} with
              completions
            </p>
          </div>
          <div className="reports-grid">
            {visible.map((report) => (
              <article
                className="panel report-card"
                key={`${report.year}-${report.month}`}
              >
                <div className="section-heading">
                  <h2>
                    {format(
                      new Date(report.year, report.month - 1, 1),
                      'MMMM yyyy',
                    )}
                  </h2>
                  <span className="badge">{report.completed} completed</span>
                </div>
                {report.totals.map((total) => (
                  <section
                    className="currency-totals"
                    key={total.currency}
                    aria-label={`${total.currency} totals`}
                  >
                    <p className="eyebrow">{total.currency}</p>
                    <dl className="report-amounts">
                      <div>
                        <dt>
                          <ArrowUpRight size={16} /> Expense
                        </dt>
                        <dd>
                          <ReportTotalButton
                            selection={{
                              year: report.year,
                              month: report.month,
                              currency: total.currency,
                              kind: 'expense',
                            }}
                            cents={total.expenseCents}
                            onSelect={setSelection}
                          />
                        </dd>
                      </div>
                      <div>
                        <dt>
                          <ArrowDownLeft size={16} /> Income
                        </dt>
                        <dd>
                          <ReportTotalButton
                            selection={{
                              year: report.year,
                              month: report.month,
                              currency: total.currency,
                              kind: 'income',
                            }}
                            cents={total.incomeCents}
                            onSelect={setSelection}
                          />
                        </dd>
                      </div>
                    </dl>
                  </section>
                ))}
                {!report.totals.length && (
                  <p className="muted">No amounts recorded for this month.</p>
                )}
                {report.withoutAmount > 0 && (
                  <p className="field-note">
                    {report.withoutAmount} completed{' '}
                    {report.withoutAmount === 1
                      ? 'obligation has'
                      : 'obligations have'}{' '}
                    no recorded amount and{' '}
                    {report.withoutAmount === 1 ? 'is' : 'are'} excluded from
                    totals.
                  </p>
                )}
              </article>
            ))}
          </div>
          <p className="scope-note">
            Archived completions remain in reports. Undoing a completion removes
            its recorded amount. Older completions without amounts are never
            estimated.
          </p>
        </>
      ) : (
        <section className="panel empty">
          <ChartNoAxesCombined size={32} />
          <h2>Your monthly picture starts here</h2>
          <p className="muted">
            Complete an obligation and optionally enter an amount to see your
            monthly income and expenses.
          </p>
        </section>
      )}
      {selection && (
        <ReportDetailsDialog
          selection={selection}
          statuses={statuses}
          obligations={obligations}
          onClose={() => setSelection(null)}
        />
      )}
    </>
  );
}
