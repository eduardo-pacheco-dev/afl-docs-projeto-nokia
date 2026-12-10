import { EMPTY_SERVICE } from '../constants';
import type {
  ChecklistItem,
  ChecklistItemConfig,
  ImportRow,
  Service,
  ServicePayload,
} from '../types';
import { formatDate } from '../utils/format';
import { dateOnlyToIso } from '../utils/date';
import { normalizeServiceChecklist } from './checklist';

interface ImportField {
  field: keyof ServicePayload;
  label: string;
  aliases: string[];
}

const IMPORT_FIELDS: ImportField[] = [
  {
    field: 'nome',
    label: 'Nome',
    aliases: ['nome', 'nome do servico', 'servico'],
  },
  {
    field: 'descricao',
    label: 'Descrição',
    aliases: ['descricao', 'descrição'],
  },
  { field: 'categoria', label: 'Categoria', aliases: ['categoria'] },
  {
    field: 'responsavel',
    label: 'Responsável',
    aliases: ['responsavel', 'responsável'],
  },
  { field: 'status', label: 'Status', aliases: ['status'] },
  { field: 'criticidade', label: 'Criticidade', aliases: ['criticidade'] },
  {
    field: 'aflCode',
    label: 'AFL Code',
    aliases: ['afl code', 'afl', 'aflcode'],
  },
  { field: 'oc', label: 'OC', aliases: ['oc', 'ordem complexa'] },
  { field: 'rom', label: 'ROM', aliases: ['rom'] },
  {
    field: 'osFamEntrega',
    label: 'OS FAM Entrega',
    aliases: ['os fam entrega', 'fam entrega', 'osfamentrega'],
  },
  {
    field: 'osFamInstalacao',
    label: 'OS FAM Instalação',
    aliases: ['os fam instalacao', 'fam instalacao', 'osfaminstalacao'],
  },
  {
    field: 'osFamPanoramica',
    label: 'OS FAM Panorâmica',
    aliases: ['os fam panoramica', 'fam panoramica', 'osfampanoramica'],
  },
  {
    field: 'responsavelTecnico',
    label: 'Responsável Técnico',
    aliases: ['responsavel tecnico'],
  },
  {
    field: 'responsavelAnalista',
    label: 'Responsável Analista',
    aliases: ['responsavel analista', 'responsavelanalista'],
  },
  { field: 'siteId', label: 'Site Id', aliases: ['site id', 'siteid'] },
  { field: 'endId', label: 'End Id', aliases: ['end id', 'endid'] },
  {
    field: 'idDetentora',
    label: 'ID Detentora',
    aliases: ['id detentora', 'iddetentora'],
  },
  { field: 'detentora', label: 'Detentora', aliases: ['detentora'] },
  { field: 'projeto', label: 'Projeto', aliases: ['projeto'] },
  {
    field: 'timeAvaliacao',
    label: 'Time de Avaliação',
    aliases: ['time de avaliacao', 'time avaliacao', 'timeavaliacao'],
  },
  {
    field: 'dataInicioPlanejada',
    label: 'Data de Planejamento',
    aliases: [
      'data planejada de inicio',
      'data de planejamento',
      'data planejamento',
      'planejamento',
      'data planejada',
      'data de inicio planejada',
      'data inicio',
      'datainicioplanejada',
    ],
  },
  { field: 'latitude', label: 'Latitude', aliases: ['latitude'] },
  { field: 'longitude', label: 'Longitude', aliases: ['longitude'] },
];

/** Colunas fixas do modelo de importação/exportação. */
export const FIXED_TEMPLATE_HEADERS = IMPORT_FIELDS.map((item) => item.label);

/** Campo de serviço correspondente a cada coluna fixa. */
const TEMPLATE_FIELD_BY_HEADER = new Map<string, keyof ServicePayload>(
  IMPORT_FIELDS.map((item) => [item.label, item.field])
);

/**
 * Cabeçalhos do modelo: colunas fixas + uma coluna por tarefa do checklist.
 */
export function getTemplateHeaders(
  checklist: ChecklistItemConfig[] = []
): string[] {
  return [
    ...FIXED_TEMPLATE_HEADERS,
    ...checklist.map((item) => item.label),
  ];
}

function normalizeHeader(value: unknown): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

const FIELD_BY_HEADER = new Map<string, keyof ServicePayload>();

IMPORT_FIELDS.forEach(({ field, aliases }) => {
  [String(field), ...aliases].forEach((alias) => {
    FIELD_BY_HEADER.set(normalizeHeader(alias), field);
  });
});

const FALSE_VALUES = new Set(['nao', 'n', 'false', '0', 'pendente']);

function toCellText(value: unknown): string {
  if (value instanceof Date) {
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, '0');
    const day = String(value.getUTCDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  return String(value ?? '').trim();
}

function parseImportDate(value: string): string {
  const texto = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[ T].*)?$/.exec(texto);
  const br = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})(?:[ T].*)?$/.exec(texto);
  let data = '';

  if (iso) {
    data = `${iso[1]}-${iso[2]}-${iso[3]}`;
  } else if (br) {
    const ano = Number(br[3]) < 100 ? 2000 + Number(br[3]) : Number(br[3]);

    data = `${ano}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}`;
  } else if (/^\d{5}$/.test(texto)) {
    // Data serial do Excel (ex.: 46383) quando a célula não está formatada.
    const dataUtc = new Date(
      Math.round((Number(texto) - 25569) * 86400000)
    );

    data = `${dataUtc.getUTCFullYear()}-${String(
      dataUtc.getUTCMonth() + 1
    ).padStart(2, '0')}-${String(dataUtc.getUTCDate()).padStart(2, '0')}`;
  }

  if (!data) {
    return '';
  }

  return dateOnlyToIso(data) ? data : '';
}

export interface ImportPreview {
  rows: ImportRow[];
  ignoradas: number;
  colunas: (keyof ServicePayload)[];
  tarefas: string[];
}

/**
 * Converte o cabeçalho e as linhas da planilha em payloads de serviço. Aceita
 * tanto os nomes dos campos quanto rótulos em português, sem diferenciar
 * acentos, maiúsculas ou espaços. Colunas com o nome das tarefas do checklist
 * atualizam a conclusão de cada tarefa (aceita data, "Sim"/"Não").
 */
export function buildImportPreview(
  headerRow: unknown[],
  dataRows: unknown[][],
  checklist: ChecklistItemConfig[] = []
): ImportPreview {
  const tarefaPorHeader = new Map<string, string>();

  checklist.forEach((item) => {
    tarefaPorHeader.set(normalizeHeader(item.label), item.id);
    tarefaPorHeader.set(normalizeHeader(item.id), item.id);
  });

  const campos = headerRow.map(
    (header) => FIELD_BY_HEADER.get(normalizeHeader(header)) || null
  );
  const tarefasColuna = headerRow.map(
    (header) => tarefaPorHeader.get(normalizeHeader(header)) || null
  );
  const reconhecidas = Array.from(
    new Set(
      campos.filter((campo): campo is keyof ServicePayload => Boolean(campo))
    )
  );
  const tarefas = Array.from(
    new Set(tarefasColuna.filter((tarefa): tarefa is string => Boolean(tarefa)))
  );
  const temColunaTarefa = tarefasColuna.some(Boolean);
  const rows: ImportRow[] = [];
  let ignoradas = 0;

  dataRows.forEach((row) => {
    const payload: ImportRow = { ...EMPTY_SERVICE };
    let temValor = false;

    campos.forEach((campo, index) => {
      if (!campo) {
        return;
      }

      let value = toCellText(row[index]);

      if (campo === 'dataInicioPlanejada' && value) {
        // Aceita datas formatadas pelo Excel (dd/mm/aaaa, serial etc.).
        value = parseImportDate(value) || value;
      }

      if (value) {
        temValor = true;
      }
      (payload as unknown as Record<string, unknown>)[campo] = value;
    });

    if (temColunaTarefa) {
      payload.checklist = tarefasColuna.flatMap((tarefaId, index) => {
        if (!tarefaId) {
          return [];
        }

        const raw = toCellText(row[index]);
        const data = parseImportDate(raw);

        if (data) {
          temValor = true;
          return [
            { id: tarefaId, concluido: true, concluidoEm: dateOnlyToIso(data) },
          ];
        }

        const concluido = Boolean(raw) && !FALSE_VALUES.has(normalizeHeader(raw));

        if (concluido) {
          temValor = true;
        }

        return [{ id: tarefaId, concluido, concluidoEm: '' }];
      });
    }

    if (!temValor) {
      ignoradas += 1;
      return;
    }

    rows.push(payload);
  });

  return { rows, ignoradas, colunas: reconhecidas, tarefas };
}

function checklistCell(item?: ChecklistItem): string {
  if (!item || !item.concluido) {
    return 'Não';
  }
  if (!item.concluidoEm) {
    return 'Sim';
  }

  const data = formatDate(item.concluidoEm);

  return data === '—' ? 'Sim' : data;
}

/**
 * Converte um serviço em uma linha do modelo de exportação, no mesmo formato
 * aceito pela importação (inclusive as colunas do checklist).
 */
export function serviceToExportRow(
  service: Service,
  checklist: ChecklistItemConfig[] = []
): string[] {
  const fixos = FIXED_TEMPLATE_HEADERS.map((header) => {
    const field = TEMPLATE_FIELD_BY_HEADER.get(header);
    const value = field ? service[field] : '';
    return value === null || value === undefined ? '' : String(value);
  });
  const itens = normalizeServiceChecklist(service.checklist, { checklist });
  const tarefas = checklist.map((config) =>
    checklistCell(itens.find((item) => item.id === config.id))
  );

  return [...fixos, ...tarefas];
}
