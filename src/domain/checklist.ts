import {
  CHECKLIST_SLA_MAX,
  CHECKLIST_SLA_MIN,
} from '../constants';
import type {
  AppConfig,
  ChecklistItem,
  ChecklistItemConfig,
} from '../types';

/**
 * Gera um identificador estável a partir do rótulo da tarefa.
 */
export function generateChecklistId(
  label: string,
  usedIds: readonly string[]
): string {
  const base =
    String(label || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'TAREFA';
  let id = base;
  let counter = 1;

  while (usedIds.includes(id)) {
    counter += 1;
    id = `${base}_${counter}`;
  }

  return id;
}

/**
 * Mantém o SLA dentro do intervalo permitido.
 */
export function clampSlaDias(value: number): number {
  return Math.min(CHECKLIST_SLA_MAX, Math.max(CHECKLIST_SLA_MIN, value));
}

/**
 * Valida e normaliza o SLA de uma tarefa do checklist.
 */
export function normalizeSlaDias(value: unknown): number {
  if (value === '' || value === null || value === undefined) {
    return CHECKLIST_SLA_MIN;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(
      'O SLA da tarefa deve ser um número inteiro de dias úteis.'
    );
  }

  const integer = Math.round(number);

  if (integer < CHECKLIST_SLA_MIN || integer > CHECKLIST_SLA_MAX) {
    throw new Error(
      `O SLA da tarefa deve ficar entre ${CHECKLIST_SLA_MIN} e ${CHECKLIST_SLA_MAX} dias úteis.`
    );
  }

  return integer;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

/**
 * Normaliza um item vindo da configuração persistida ou do formulário.
 */
export function normalizeChecklistConfigItem(
  item: unknown,
  usedIds: string[]
): ChecklistItemConfig | null {
  const record = asRecord(item);
  const label = String(
    typeof item === 'string' ? item : record.label || record.valor || ''
  ).trim();

  if (!label) {
    return null;
  }

  let id = String(record.id || '')
    .trim()
    .toUpperCase();

  if (!id || usedIds.includes(id)) {
    id = generateChecklistId(label, usedIds);
  }

  usedIds.push(id);

  return {
    id,
    label,
    requerAnexo: Boolean(record.requerAnexo),
    slaDias: normalizeSlaDias(record.slaDias),
  };
}

export function normalizeChecklistConfig(value: unknown): ChecklistItemConfig[] {
  const items = Array.isArray(value) ? value : [];
  const usedIds: string[] = [];
  const seenLabels = new Set<string>();
  const result: ChecklistItemConfig[] = [];

  items.forEach((item) => {
    const normalized = normalizeChecklistConfigItem(item, usedIds);

    if (!normalized) {
      return;
    }
    if (normalized.label.length > 80) {
      throw new Error(
        'As tarefas do checklist devem ter no máximo 80 caracteres.'
      );
    }

    const key = normalized.label.toLocaleLowerCase('pt-BR');

    if (seenLabels.has(key)) {
      throw new Error(
        `A tarefa "${normalized.label}" está duplicada em Checklist.`
      );
    }

    seenLabels.add(key);
    result.push(normalized);
  });

  return result;
}

/**
 * Normaliza a lista de tarefas já vinculada a um serviço, sem consultar a
 * configuração. Usado na timeline quando os dados vêm do backend.
 */
export function normalizeChecklistItems(value: unknown): ChecklistItem[] {
  const items = Array.isArray(value) ? value : [];

  return items.map((item) => {
    const record = asRecord(item);
    const slaDias = Math.round(Number(record.slaDias) || CHECKLIST_SLA_MIN);

    return {
      id: String(record.id || ''),
      label: String(record.label || ''),
      requerAnexo: Boolean(record.requerAnexo),
      slaDias: clampSlaDias(slaDias),
      concluido: Boolean(record.concluido),
      concluidoEm: record.concluido ? String(record.concluidoEm || '') : '',
    };
  });
}

/**
 * Cria o checklist inicial de um novo serviço a partir da configuração.
 */
export function defaultChecklist(config: AppConfig): ChecklistItem[] {
  return (config.checklist || []).map((item) => ({
    id: item.id,
    label: item.label,
    requerAnexo: Boolean(item.requerAnexo),
    slaDias: normalizeSlaDias(item.slaDias),
    concluido: false,
    concluidoEm: '',
  }));
}

/**
 * Reconstrói o checklist de um serviço preservando as conclusões e
 * sincronizando rótulo, exigência de anexo e SLA com a configuração atual.
 */
export function normalizeServiceChecklist(
  value: unknown,
  config: Pick<AppConfig, 'checklist'>
): ChecklistItem[] {
  const existing = Array.isArray(value) ? value : [];

  return (config.checklist || []).map((item) => {
    const found = existing.find(
      (current) => asRecord(current).id === item.id
    ) as Record<string, unknown> | undefined;

    return {
      id: item.id,
      label: item.label,
      requerAnexo: Boolean(item.requerAnexo),
      slaDias: normalizeSlaDias(item.slaDias),
      concluido: Boolean(found?.concluido),
      concluidoEm:
        found && found.concluido ? String(found.concluidoEm || '') : '',
    };
  });
}
