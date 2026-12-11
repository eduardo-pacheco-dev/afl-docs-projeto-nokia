import type { Service } from '../types';
import { normalizeChecklistItems } from './checklist';

export interface AcceptanceSummary {
  total: number;
  concluidas: number;
  aceito: boolean;
}

/**
 * Resumo de aceitação de um serviço: considera aceito quando todas as tarefas
 * do checklist estão concluídas.
 */
export function acceptanceSummary(service: Service): AcceptanceSummary {
  const itens = normalizeChecklistItems(service.checklist);
  const total = itens.length;
  const concluidas = itens.filter((item) => item.concluido).length;

  return {
    total,
    concluidas,
    aceito: total > 0 && concluidas === total,
  };
}


