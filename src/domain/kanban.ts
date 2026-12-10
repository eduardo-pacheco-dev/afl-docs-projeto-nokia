import type { ChecklistItemConfig, Service } from '../types';
import { normalizeServiceChecklist } from './checklist';

export const KANBAN_DONE_ID = '__concluido__';

export interface KanbanColumn {
  id: string;
  label: string;
  services: Service[];
}

/**
 * Agrupa os serviços por etapa do checklist. A etapa atual é a primeira
 * tarefa ainda não concluída; quem concluiu tudo vai para a coluna final.
 */
export function buildKanban(
  services: Service[],
  checklist: ChecklistItemConfig[]
): KanbanColumn[] {
  const columns: KanbanColumn[] = (checklist || []).map((item) => ({
    id: item.id,
    label: item.label,
    services: [],
  }));

  columns.push({ id: KANBAN_DONE_ID, label: 'Concluído', services: [] });

  const byId = new Map(columns.map((column) => [column.id, column]));

  services.forEach((service) => {
    const items = normalizeServiceChecklist(service.checklist, { checklist });
    const atual = items.find((item) => !item.concluido);
    const column = byId.get(atual ? atual.id : KANBAN_DONE_ID);

    if (column) {
      column.services.push(service);
    }
  });

  return columns;
}
