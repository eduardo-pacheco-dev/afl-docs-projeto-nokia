import type { CSSProperties } from 'react';
import type { GanttMonth } from '../../domain/schedule';
import type { ScheduleTask } from '../../types';
import type { BusinessDay } from '../../utils';
import GanttHeader from '../molecules/GanttHeader';
import GanttTaskRow from '../molecules/GanttTaskRow';

const DAY_WIDTH = 36;
const LABEL_WIDTH = 240;

export interface GanttChartProps {
  schedule: ScheduleTask[];
  days: BusinessDay[];
  months: GanttMonth[];
  todayIndex: number;
  today: string;
}

/**
 * Gráfico de Gantt do checklist, com tarefas em cascata em dias úteis.
 */
export default function GanttChart({
  schedule,
  days,
  months,
  todayIndex,
  today,
}: GanttChartProps) {
  const indexByIso = new Map(days.map((day, index) => [day.iso, index]));
  const innerStyle = {
    '--day-width': `${DAY_WIDTH}px`,
    minInlineSize: `${LABEL_WIDTH + days.length * DAY_WIDTH}px`,
  } as CSSProperties;

  return (
    <div className="gantt" role="table" aria-label="Gráfico de Gantt">
      <div className="gantt__scroll">
        <div className="gantt__inner" style={innerStyle}>
          <GanttHeader
            days={days}
            months={months}
            todayIndex={todayIndex}
            dayWidth={DAY_WIDTH}
          />

          {schedule.map((task) => {
            const startIndex = indexByIso.get(task.start) || 0;
            const endIndex = indexByIso.get(task.end) || startIndex;

            return (
              <GanttTaskRow
                key={task.id}
                task={task}
                today={today}
                startIndex={startIndex}
                endIndex={endIndex}
                daysCount={days.length}
                dayWidth={DAY_WIDTH}
              />
            );
          })}

          {todayIndex >= 0 && (
            <div
              className="gantt__today"
              style={{
                insetInlineStart: LABEL_WIDTH + todayIndex * DAY_WIDTH,
              }}
              aria-hidden="true"
            />
          )}
        </div>
      </div>

      <div className="gantt__legend" aria-hidden="true">
        <span className="gantt__legend-item gantt__legend-item--done">
          Concluída
        </span>
        <span className="gantt__legend-item gantt__legend-item--active">
          Em andamento
        </span>
        <span className="gantt__legend-item gantt__legend-item--late">
          Atrasada
        </span>
        <span className="gantt__legend-item gantt__legend-item--planned">
          Planejada
        </span>
      </div>
    </div>
  );
}
