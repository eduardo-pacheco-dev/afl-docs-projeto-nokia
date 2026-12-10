import type {
  AppConfig,
  ConfigInputs,
  ConfigListKey,
} from '../types';
import { normalizeChecklistConfig } from './checklist';

export const CONFIG_LABELS: Record<keyof AppConfig, string> = {
  categorias: 'Categorias',
  status: 'Status',
  criticidades: 'Criticidades',
  projetos: 'Projetos',
  responsaveis: 'Responsáveis',
  responsaveisTecnicos: 'Responsáveis técnicos',
  responsaveisAnalistas: 'Responsáveis analistas',
  checklist: 'Checklist',
};

export const CONFIG_REQUIRED: ConfigListKey[] = [
  'categorias',
  'status',
  'criticidades',
];

export const CONFIG_IN_USE: ConfigListKey[] = [
  'categorias',
  'status',
  'criticidades',
  'projetos',
];

export const CONFIG_LIST_KEYS: ConfigListKey[] = [
  'categorias',
  'status',
  'criticidades',
  'projetos',
  'responsaveis',
  'responsaveisTecnicos',
  'responsaveisAnalistas',
];

export function cloneConfig(config: AppConfig): AppConfig {
  return {
    categorias: [...(config.categorias || [])],
    status: [...(config.status || [])],
    criticidades: [...(config.criticidades || [])],
    projetos: [...(config.projetos || [])],
    responsaveis: [...(config.responsaveis || [])],
    responsaveisTecnicos: [...(config.responsaveisTecnicos || [])],
    responsaveisAnalistas: [...(config.responsaveisAnalistas || [])],
    checklist: (config.checklist || []).map((item) => ({ ...item })),
  };
}

export function emptyConfigInputs(): ConfigInputs {
  return {
    categorias: '',
    status: '',
    criticidades: '',
    projetos: '',
    responsaveis: '',
    responsaveisTecnicos: '',
    responsaveisAnalistas: '',
  };
}

export function hasDuplicateOption(
  values: string[],
  value: string,
  ignore?: string
): boolean {
  const key = value.toLocaleLowerCase('pt-BR');

  return values.some(
    (item) =>
      item !== ignore && item.toLocaleLowerCase('pt-BR') === key
  );
}

/**
 * Valida e normaliza a configuração recebida pelo backend/mock.
 */
export function normalizeConfig(config: unknown): AppConfig {
  const source = (config || {}) as Partial<AppConfig>;
  const normalized = {} as AppConfig;

  CONFIG_LIST_KEYS.forEach((key) => {
    const values = Array.isArray(source[key]) ? source[key] : [];
    const seen = new Set<string>();
    const result: string[] = [];

    values.forEach((item) => {
      const value = String(item || '').trim();

      if (!value) {
        return;
      }
      if (value.length > 80) {
        throw new Error(
          `As opções de ${CONFIG_LABELS[key]} devem ter no máximo 80 caracteres.`
        );
      }

      const optionKey = value.toLocaleLowerCase('pt-BR');

      if (seen.has(optionKey)) {
        throw new Error(
          `A opção "${value}" está duplicada em ${CONFIG_LABELS[key]}.`
        );
      }

      seen.add(optionKey);
      result.push(value);
    });

    if (result.length === 0 && CONFIG_REQUIRED.includes(key)) {
      throw new Error(
        `Inclua pelo menos uma opção em ${CONFIG_LABELS[key]}.`
      );
    }

    normalized[key] = result;
  });

  normalized.checklist = normalizeChecklistConfig(source.checklist);

  return normalized;
}
