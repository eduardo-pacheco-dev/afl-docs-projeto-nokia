import type { ChecklistItemConfig, Service } from '../types';
import { todayIso } from '../utils/date';
import { buildBaseline } from './baseline';
import { normalizeServiceChecklist } from './checklist';

export type ActivityKind = 'checklist' | 'anexo';

export interface ActivityRow {
  key: string;
  kind: ActivityKind;
  servicoId: string;
  servicoNome: string;
  categoria: string;
  projeto: string;
  tarefa: string;
  tarefaLabel: string;
  url: string;
  concluido: boolean;
  concluidoEm: string;
  atrasada: boolean;
  slaDias: number;
  planejadoInicio: string;
  planejadoFim: string;
}

/**
 * Monta a lista de movimentações de todos os serviços: conclusões do checklist
 * (com a baseline) e anexos adicionados.
 */
export function buildActivities(
  services: Service[],
  checklist: ChecklistItemConfig[],
  today: string = todayIso()
): ActivityRow[] {
  return services.flatMap((service) => {
    const itens = normalizeServiceChecklist(service.checklist, { checklist });
    const baseline = buildBaseline(itens, service.dataInicioPlanejada || '');
    const porId = new Map(baseline.map((tarefa) => [tarefa.id, tarefa]));
    const comuns = {
      servicoId: service.id,
      servicoNome: service.nome,
      categoria: service.categoria || '',
      projeto: service.projeto || '',
      url: '',
    };
    const checklistRows: ActivityRow[] = itens.map((item) => {
      const planejado = porId.get(item.id);
      const atrasada =
        planejado && !item.concluido ? today > planejado.end : false;

      return {
        ...comuns,
        key: `${service.id}:checklist:${item.id}`,
        kind: 'checklist',
        tarefa: item.id,
        tarefaLabel: item.label,
        concluido: item.concluido,
        concluidoEm: item.concluidoEm,
        atrasada,
        slaDias: item.slaDias,
        planejadoInicio: planejado ? planejado.start : '',
        planejadoFim: planejado ? planejado.end : '',
      };
    });
    const anexoRows: ActivityRow[] = (service.anexos || []).map((anexo) => ({
      ...comuns,
      key: `${service.id}:anexo:${anexo.id}`,
      kind: 'anexo',
      tarefa: `anexo:${anexo.id}`,
      tarefaLabel: `${anexo.tipo} · ${anexo.nome}`,
      url: anexo.url || '',
      concluido: true,
      concluidoEm: anexo.criadoEm || '',
      atrasada: false,
      slaDias: 0,
      planejadoInicio: '',
      planejadoFim: '',
    }));

    return [...checklistRows, ...anexoRows];
  });
}

/**
 * Ordena as movimentações: concluídas das mais recentes para as mais antigas;
 * pendentes com prazo planejado antes das demais.
 */
export function sortActivities(rows: ActivityRow[]): ActivityRow[] {
  return [...rows].sort((a, b) => {
    if (a.concluido !== b.concluido) {
      return a.concluido ? -1 : 1;
    }

    if (a.concluido) {
      return String(b.concluidoEm).localeCompare(String(a.concluidoEm));
    }

    const prazo = String(a.planejadoFim).localeCompare(String(b.planejadoFim));

    if (prazo !== 0) {
      return prazo;
    }

    return a.servicoNome.localeCompare(b.servicoNome, 'pt-BR');
  });
}
