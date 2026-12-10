import type { BaselineTask } from '../../domain/baseline';
import { formatDateOnly } from '../../utils';

export interface BaselineListProps {
  tasks: BaselineTask[];
}

/**
 * Lista a baseline planejada de cada tarefa do checklist, com início, fim e
 * SLA em dias úteis.
 */
export default function BaselineList({ tasks }: BaselineListProps) {
  return (
    <ul className="baseline-list">
      {tasks.map((task) => (
        <li key={task.id} className="baseline-item">
          <span className="baseline-item__label">{task.label}</span>
          <span className="baseline-item__dates">
            {formatDateOnly(task.start)} → {formatDateOnly(task.end)}
          </span>
          <span className="baseline-item__sla">
            {task.slaDias} {task.slaDias === 1 ? 'dia útil' : 'dias úteis'}
          </span>
        </li>
      ))}
    </ul>
  );
}
