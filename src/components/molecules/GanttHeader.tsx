import type { GanttMonth } from '../../domain/schedule';
import type { BusinessDay } from '../../utils';
import { formatDateOnly } from '../../utils';

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export interface GanttHeaderProps {
  days: BusinessDay[];
  months: GanttMonth[];
  todayIndex: number;
  dayWidth: number;
}

/**
 * Cabeçalho do Gantt com meses e dias úteis.
 */
export default function GanttHeader({
  days,
  months,
  todayIndex,
  dayWidth,
}: GanttHeaderProps) {
  return (
    <div className="gantt__header" role="row">
      <div className="gantt__label gantt__label--header" role="columnheader">
        Atividade
      </div>
      <div
        className="gantt__timeline"
        style={{ inlineSize: days.length * dayWidth }}
      >
        <div className="gantt__months">
          {months.map((month) => (
            <span
              key={month.key}
              style={{ inlineSize: month.count * dayWidth }}
            >
              {month.label}
            </span>
          ))}
        </div>
        <div className="gantt__days">
          {days.map((day, index) => (
            <span
              key={day.iso}
              className={
                index === todayIndex
                  ? 'gantt__day gantt__day--today'
                  : 'gantt__day'
              }
              style={{ inlineSize: dayWidth }}
              title={formatDateOnly(day.iso)}
            >
              <small>{WEEKDAYS[day.date.getUTCDay()]}</small>
              <strong>{day.date.getUTCDate()}</strong>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
