import { format } from 'date-fns';
import { CircleCheck } from 'lucide-react';

export function MonthlyProgress({
  completed,
  total,
  date,
}: {
  completed: number;
  total: number;
  date: Date;
}) {
  return (
    <section
      className="panel monthly-progress"
      aria-label="Monthly completion progress"
    >
      <div className="monthly-progress-heading">
        <div>
          <p className="eyebrow">{format(date, 'MMMM yyyy')}</p>
          <h2>
            <CircleCheck size={21} /> Completed this month
          </h2>
        </div>
        <strong>
          {completed} <span className="muted">/ {total}</span>
        </strong>
      </div>
      <progress
        value={completed}
        max={total || 1}
        aria-label={`${completed} out of ${total} obligations completed this month`}
      />
      <p className="muted">
        {total
          ? `${total - completed} remaining this month.`
          : 'No obligations scheduled for this month.'}{' '}
        Future starts and archived pending obligations are excluded.
      </p>
    </section>
  );
}
