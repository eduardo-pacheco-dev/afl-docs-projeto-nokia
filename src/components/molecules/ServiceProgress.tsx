import type { Service } from '../../types';
import { normalizeChecklistItems } from '../../domain/checklist';

export interface ServiceProgressProps {
  service?: Service | null;
}

/**
 * Progresso do checklist de um serviço na tabela do catálogo.
 */
export default function ServiceProgress({ service }: ServiceProgressProps) {
  const items = normalizeChecklistItems(service?.checklist);
  const total = items.length;
  const concluidos = items.filter((item) => item.concluido).length;
  const percentual = total > 0 ? Math.round((concluidos / total) * 100) : 0;

  return (
    <div
      className="service-progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={concluidos}
      aria-label={`${concluidos} de ${total} tarefas concluídas`}
    >
      <span className="service-progress__count">
        {concluidos}/{total}
      </span>
      <span className="service-progress__track">
        <span
          className="service-progress__fill"
          style={{ inlineSize: `${percentual}%` }}
        />
      </span>
    </div>
  );
}
