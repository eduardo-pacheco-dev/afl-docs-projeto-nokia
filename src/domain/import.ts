import { EMPTY_SERVICE } from '../constants';
import type {
  ChecklistItemConfig,
  ImportRow,
  ServicePayload,
} from '../types';
import { dateOnlyToIso } from '../utils/date';

interface ImportField {
  field: keyof ServicePayload;
  aliases: string[];
}

const IMPORT_FIELDS: ImportField[] = [
  { field: 'nome', aliases: ['nome', 'nome do servico', 'servico'] },
  { field: 'descricao', aliases: ['descricao', 'descrição'] },
  { field: 'categoria', aliases: ['categoria'] },
  { field: 'responsavel', aliases: ['responsavel', 'responsável'] },
  { field: 'status', aliases: ['status'] },
  { field: 'criticidade', aliases: ['criticidade'] },
  { field: 'aflCode', aliases: ['afl code', 'afl', 'aflcode'] },
  { field: 'oc', aliases: ['oc', 'ordem complexa'] },
  { field: 'rom', aliases: ['rom'] },
  {
    field: 'osFamEntrega',
    aliases: ['os fam entrega', 'fam entrega', 'osfamentrega'],
  },
  {
    field: 'osFamInstalacao',
    aliases: ['os fam instalacao', 'fam instalacao', 'osfaminstalacao'],
  },
  {
    field: 'osFamPanoramica',
    aliases: ['os fam panoramica', 'fam panoramica', 'osfampanoramica'],
  },
  {
    field: 'responsavelTecnico',
    aliases: ['responsavel tecnico'],
  },
  {
    field: 'responsavelAnalista',
    aliases: ['responsavel analista', 'responsavelanalista'],
  },
  { field: 'siteId', aliases: ['site id', 'siteid'] },
  { field: 'endId', aliases: ['end id', 'endid'] },
  { field: 'idDetentora', aliases: ['id detentora', 'iddetentora'] },
  { field: 'detentora', aliases: ['detentora'] },
  { field: 'projeto', aliases: ['projeto'] },
  {
    field: 'timeAvaliacao',
    aliases: ['time de avaliacao', 'time avaliacao', 'timeavaliacao'],
  },
  {
    field: 'dataInicioPlanejada',
    aliases: [
      'data planejada de inicio',
      'data planejada',
      'data inicio',
      'datainicioplanejada',
    ],
  },
  { field: 'latitude', aliases: ['latitude'] },
  { field: 'longitude', aliases: ['longitude'] },
];

/** Colunas fixas do modelo de importação. */
export const FIXED_TEMPLATE_HEADERS = [
  'Nome',
  'Descrição',
  'Categoria',
  'Responsável',
  'Status',
  'Criticidade',
  'AFL Code',
  'OC',
  'ROM',
  'OS FAM Entrega',
  'OS FAM Instalação',
  'OS FAM Panorâmica',
  'Responsável Técnico',
  'Responsável Analista',
  'Site Id',
  'End Id',
  'ID Detentora',
  'Detentora',
  'Projeto',
  'Time de Avaliação',
  'Data Planejada de Início',
  'Latitude',
  'Longitude',
];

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

function parseImportDate(value: string): string {
  const texto = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  const br = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(texto);
  const data = iso
    ? `${iso[1]}-${iso[2]}-${iso[3]}`
    : br
      ? `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}`
      : '';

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

      const value = String(row[index] ?? '').trim();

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

        const raw = String(row[index] ?? '').trim();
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
