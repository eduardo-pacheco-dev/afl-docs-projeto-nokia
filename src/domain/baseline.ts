import type { ChecklistItem } from '../types';
import {
  addBusinessDays,
  nextBusinessDay,
  parseIsoDate,
  toIsoDate,
} from '../utils';

export interface BaselineTask extends ChecklistItem {
  start: string;
  end: string;
}

/**
 * Calcula a baseline do checklist a partir da data planejada de início. As
 * tarefas entram em cascata: cada uma começa no primeiro dia útil após o fim
 * da anterior e dura o seu SLA em dias úteis.
 */
export function buildBaseline(
  checklist: ChecklistItem[],
  dataInicioPlanejada: string
): BaselineTask[] {
  const inicio = parseIsoDate(dataInicioPlanejada);

  if (!inicio) {
    return [];
  }

  let cursor = nextBusinessDay(inicio);

  return checklist.map((item) => {
    const slaDias = Math.min(
      365,
      Math.max(1, Math.round(Number(item.slaDias) || 1))
    );
    const start = new Date(cursor.getTime());
    const end = addBusinessDays(start, slaDias - 1);

    cursor = addBusinessDays(end, 1);

    return {
      ...item,
      slaDias,
      start: toIsoDate(start),
      end: toIsoDate(end),
    };
  });
}
