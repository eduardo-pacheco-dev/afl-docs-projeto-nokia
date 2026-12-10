import { Checkmark } from '@carbon/icons-react';
import type { ScheduleTask } from '../../types';
import {
  slaLabel,
  statusLabel,
  taskStatus,
} from '../../domain/schedule';
import { formatDateOnly } from '../../utils';

export interface GanttTaskRowProps {
  task: ScheduleTask;
  today: string;
  startIndex: number;
  endIndex: number;
  daysCount: number;
  dayWidth: number;
}

/**
 * Linha de uma tarefa no gráfico de Gantt.
 */
export default function GanttTaskRow({
  task,
  today,
  startIndex,
  endIndex,
  daysCount,
  dayWidth,
}: GanttTaskRowProps) {
  const span = endIndex - startIndex + 1;
  const status = taskStatus(task, today);
  const barWidth = Math.max(span * dayWidth - 6, 18);

  return (
    <div className="gantt__row" role="row">
      <div className="gantt__label" role="cell">
        <span className="gantt__label-title">{task.label}</span>
        <span className="gantt__label-meta">
          SLA {slaLabel(task.slaDias)} · {formatDateOnly(task.start)} a{' '}
          {formatDateOnly(task.end)}
        </span>
      </div>
      <div
        className="gantt__timeline gantt__timeline--track"
        style={{ inlineSize: daysCount * dayWidth }}
        role="cell"
      >
        <div
          className={`gantt__bar gantt__bar--${status}`}
          style={{
            insetInlineStart: startIndex * dayWidth + 3,
            inlineSize: barWidth,
          }}
          title={`${task.label}: ${statusLabel(status)} · ${formatDateOnly(
            task.start
          )} a ${formatDateOnly(task.end)}`}
        >
          {task.concluido && <Checkmark size={16} />}
          {barWidth >= 92 && (
            <span className="gantt__bar-label">{statusLabel(status)}</span>
          )}
        </div>
      </div>
    </div>
  );
}
