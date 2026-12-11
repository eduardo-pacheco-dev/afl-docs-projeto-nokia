import { read, utils, writeFile } from 'xlsx-js-style';
import { ATTACHMENT_TYPES } from '../constants';
import { acceptanceSummary } from '../domain/acceptance';
import { normalizeServiceChecklist } from '../domain/checklist';
import type { ActivityRow } from '../domain/activities';
import {
  FIXED_TEMPLATE_HEADERS,
  getTemplateHeaders,
  serviceToExportRow,
} from '../domain/import';
import type { ChecklistItemConfig, Service } from '../types';
import { todayIso } from './date';
import {
  formatDate,
  formatDateOnly,
  formatDateTime,
  formatFileSize,
} from './format';

export interface SpreadsheetData {
  header: unknown[];
  rows: unknown[][];
}

const REQUIRED_HEADERS = new Set([
  'Nome',
  'Categoria',
  'Responsável',
  'Status',
  'Criticidade',
]);

const COLORS = {
  required: 'F1C21B',
  key: '24A148',
  optional: '0F62FE',
  checklist: '8A3FFC',
  attachment: '007D79',
  white: 'FFFFFF',
  dark: '161616',
  border: '8D8D8D',
};

function headerStyle(
  header: string,
  kind?: 'checklist' | 'attachment'
) {
  const required = REQUIRED_HEADERS.has(header);
  const key = header === 'OC';
  const fill =
    kind === 'checklist'
      ? COLORS.checklist
      : kind === 'attachment'
        ? COLORS.attachment
        : required
          ? COLORS.required
          : key
            ? COLORS.key
            : COLORS.optional;
  const border = { style: 'thin', color: { rgb: COLORS.border } };

  return {
    font: {
      bold: true,
      sz: 11,
      name: 'Calibri',
      color: { rgb: required ? COLORS.dark : COLORS.white },
    },
    fill: { patternType: 'solid', fgColor: { rgb: fill } },
    alignment: { vertical: 'center', horizontal: 'left', wrapText: true },
    border: { top: border, bottom: border, left: border, right: border },
  };
}

/**
 * Lê a primeira aba de uma planilha Excel/CSV, retornando o cabeçalho e as
 * linhas de dados como matriz.
 */
export async function readSpreadsheet(file: File): Promise<SpreadsheetData> {
  const buffer = await file.arrayBuffer();
  const workbook = read(buffer, { type: 'array', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const sheet = sheetName ? workbook.Sheets[sheetName] : null;

  if (!sheet) {
    throw new Error('A planilha está vazia.');
  }

  const matrix = utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: true,
    defval: '',
  });
  const [header, ...rows] = matrix;

  if (!header || header.length === 0) {
    throw new Error('A primeira linha deve conter os cabeçalhos.');
  }

  return { header, rows };
}

function buildServicesSheet(headers: string[], checklistCount = 0) {
  const sheet = utils.aoa_to_sheet([headers]);
  const fixedCount = FIXED_TEMPLATE_HEADERS.length;

  headers.forEach((header, column) => {
    const cell = sheet[utils.encode_cell({ r: 0, c: column })];
    const kind =
      column < fixedCount
        ? undefined
        : column < fixedCount + checklistCount
          ? 'checklist'
          : 'attachment';

    if (cell) {
      cell.s = headerStyle(header, kind);
    }
  });

  sheet['!cols'] = headers.map((header) => ({
    wch: Math.min(40, Math.max(12, header.length + 4)),
  }));
  sheet['!rows'] = [{ hpt: 30 }];
  sheet['!autofilter'] = {
    ref: `A1:${utils.encode_col(headers.length - 1)}1`,
  };

  return sheet;
}

function buildInstructionsSheet() {
  const linhas: string[][] = [
    ['Modelo de importação de serviços'],
    [],
    ['Como usar'],
    ['1. Preencha uma linha por serviço a partir da linha 2 da aba "Serviços".'],
    ['2. Não altere os cabeçalhos da planilha.'],
    ['3. Envie o arquivo em Serviços → Importar planilha.'],
    [],
    ['Regra de atualização (OC)'],
    ['Se a OC já existir em algum serviço, a linha atualiza esse serviço.'],
    ['Linhas sem OC sempre criam um serviço novo.'],
    [],
    ['Colunas do checklist'],
    ['As colunas roxas correspondem às tarefas do checklist.'],
    ['Preencha com Sim/Não ou com uma data (ex.: 10/12/2026) para marcar a conclusão.'],
    ['Deixar a célula em branco marca a tarefa como pendente.'],
    [],
    ['Colunas obrigatórias'],
    ['Nome, Categoria, Responsável, Status e Criticidade.'],
    ['Use valores já cadastrados na página de Configurações.'],
    [],
    ['Legenda do cabeçalho'],
    [
      'Azul: opcional · Verde: OC (chave de atualização) · Amarelo: obrigatório · Roxo: checklist',
    ],
    [],
    ['Exemplo de preenchimento'],
    [
      'Nome: Portal de Documentação | Categoria: Aplicação | Responsável: Time de Plataforma | Status: Ativo | Criticidade: Média | OC: OC-2026-001 | AFL Code: AFL-DOC-001',
    ],
  ];
  const sheet = utils.aoa_to_sheet(linhas);

  sheet['!cols'] = [{ wch: 110 }];

  const titulo = sheet['A1'];

  if (titulo) {
    titulo.s = {
      font: { bold: true, sz: 16, color: { rgb: COLORS.optional } },
      alignment: { vertical: 'center' },
    };
  }

  [3, 8, 12, 17, 21, 24].forEach((row) => {
    const cell = sheet[`A${row}`];

    if (cell) {
      cell.s = { font: { bold: true, sz: 12, color: { rgb: COLORS.dark } } };
    }
  });

  const exemplo = sheet.A25;

  if (exemplo) {
    exemplo.s = { font: { italic: true, color: { rgb: '525252' } } };
  }

  return sheet;
}

const ATTACHMENT_HEADERS = [
  'Serviço',
  'OC',
  'Tipo',
  'Arquivo',
  'Link',
  'Tamanho',
  'Data',
];

function buildAttachmentsSheet(services: Service[]) {
  const rows: string[][] = [];

  services.forEach((service) => {
    (service.anexos || []).forEach((anexo) => {
      rows.push([
        service.nome || '',
        service.oc || '',
        anexo.tipo || '',
        anexo.nome || '',
        anexo.url || '',
        formatFileSize(anexo.tamanho),
        formatDate(anexo.criadoEm),
      ]);
    });
  });

  if (rows.length === 0) {
    return null;
  }

  const sheet = utils.aoa_to_sheet([ATTACHMENT_HEADERS, ...rows]);

  ATTACHMENT_HEADERS.forEach((_header, column) => {
    const cell = sheet[utils.encode_cell({ r: 0, c: column })];

    if (cell) {
      cell.s = headerStyle(_header);
    }
  });

  sheet['!cols'] = [
    { wch: 32 },
    { wch: 16 },
    { wch: 14 },
    { wch: 34 },
    { wch: 50 },
    { wch: 12 },
    { wch: 12 },
  ];
  sheet['!rows'] = [{ hpt: 26 }];
  sheet['!autofilter'] = { ref: `A1:G${rows.length + 1}` };

  return sheet;
}

const SITE_HEADERS = [
  'AFL Code',
  'Site Id',
  'End Id',
  'Projeto',
  'ROM',
  'OS FAM Entrega',
  'OS FAM Instalação',
  'OS FAM Panorâmica',
  'Situação',
];
const SITE_STATUS_COLUMN = SITE_HEADERS.indexOf('Situação');

/**
 * Exporta a lista de sites com as OS FAM em uma planilha Excel formatada.
 */
export function exportSites(services: Service[]): void {
  const rows = services.map((service) => {
    const comOs = Boolean(
      service.osFamEntrega ||
        service.osFamInstalacao ||
        service.osFamPanoramica
    );

    return [
      service.aflCode || '',
      service.siteId || '',
      service.endId || '',
      service.projeto || '',
      service.rom || '',
      service.osFamEntrega || '',
      service.osFamInstalacao || '',
      service.osFamPanoramica || '',
      comOs ? 'Com OS' : 'Sem OS',
      comOs,
    ];
  });
  const sheet = utils.aoa_to_sheet([
    SITE_HEADERS,
    ...rows.map((row) => row.slice(0, SITE_HEADERS.length)),
  ]);

  SITE_HEADERS.forEach((header, column) => {
    const cell = sheet[utils.encode_cell({ r: 0, c: column })];

    if (cell) {
      cell.s = headerStyle(header);
    }
  });

  rows.forEach((row, index) => {
    const cell = sheet[
      utils.encode_cell({ r: index + 1, c: SITE_STATUS_COLUMN })
    ];
    const comOs = Boolean(row[SITE_HEADERS.length]);

    if (cell) {
      cell.s = {
        font: {
          bold: true,
          color: { rgb: comOs ? '0E6027' : 'A2191F' },
        },
        fill: {
          patternType: 'solid',
          fgColor: { rgb: comOs ? 'DEFBE6' : 'FFF1F1' },
        },
        alignment: { vertical: 'center', horizontal: 'center' },
      };
    }
  });

  sheet['!cols'] = [
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 24 },
    { wch: 16 },
    { wch: 20 },
    { wch: 22 },
    { wch: 22 },
    { wch: 14 },
  ];
  sheet['!rows'] = [{ hpt: 28 }];
  sheet['!autofilter'] = {
    ref: `A1:${utils.encode_col(SITE_HEADERS.length - 1)}${
      rows.length + 1
    }`,
  };

  const workbook = utils.book_new();

  workbook.Props = {
    Title: 'Sites e OS',
    Subject: 'Catálogo de serviços',
    Author: 'Gestão de Serviços',
  };

  utils.book_append_sheet(workbook, sheet, 'Sites');
  writeFile(workbook, `sites-os-${todayIso()}.xlsx`);
}

const ACTIVITY_HEADERS = [
  'Serviço',
  'Classificação',
  'Etapa',
  'Situação',
  'Data',
  'Início previsto',
  'Fim previsto',
];
const ACTIVITY_STATUS_COLUMN = ACTIVITY_HEADERS.indexOf('Situação');

function activitySituation(row: ActivityRow): string {
  if (row.kind === 'anexo') {
    return 'Anexo';
  }
  if (row.concluido) {
    return 'Concluída';
  }
  if (row.atrasada) {
    return 'Atrasada';
  }

  return 'Pendente';
}

/**
 * Exporta as movimentações do checklist e anexos em uma planilha Excel.
 */
export function exportActivities(rows: ActivityRow[]): void {
  const data = rows.map((row) => [
    row.servicoNome,
    `${row.categoria}${row.projeto ? ` · ${row.projeto}` : ''}`,
    row.tarefaLabel,
    activitySituation(row),
    row.concluido ? formatDateTime(row.concluidoEm) : '',
    formatDateOnly(row.planejadoInicio),
    formatDateOnly(row.planejadoFim),
  ]);
  const sheet = utils.aoa_to_sheet([ACTIVITY_HEADERS, ...data]);

  ACTIVITY_HEADERS.forEach((header, column) => {
    const cell = sheet[utils.encode_cell({ r: 0, c: column })];

    if (cell) {
      cell.s = headerStyle(header);
    }
  });

  const cores: Record<string, { texto: string; fundo: string }> = {
    'Concluída': { texto: '0E6027', fundo: 'DEFBE6' },
    'Atrasada': { texto: 'A2191F', fundo: 'FFF1F1' },
    'Pendente': { texto: '525252', fundo: 'F4F4F4' },
    'Anexo': { texto: '0043CE', fundo: 'EDF5FF' },
  };

  rows.forEach((row, index) => {
    const cell = sheet[
      utils.encode_cell({ r: index + 1, c: ACTIVITY_STATUS_COLUMN })
    ];
    const cor = cores[activitySituation(row)];

    if (cell && cor) {
      cell.s = {
        font: { bold: true, color: { rgb: cor.texto } },
        fill: { patternType: 'solid', fgColor: { rgb: cor.fundo } },
        alignment: { vertical: 'center', horizontal: 'center' },
      };
    }
  });

  sheet['!cols'] = [
    { wch: 32 },
    { wch: 28 },
    { wch: 28 },
    { wch: 14 },
    { wch: 20 },
    { wch: 16 },
    { wch: 16 },
  ];
  sheet['!rows'] = [{ hpt: 28 }];
  sheet['!autofilter'] = {
    ref: `A1:${utils.encode_col(ACTIVITY_HEADERS.length - 1)}${
      data.length + 1
    }`,
  };

  const workbook = utils.book_new();

  workbook.Props = {
    Title: 'Atividades',
    Subject: 'Movimentações do checklist',
    Author: 'Gestão de Serviços',
  };

  utils.book_append_sheet(workbook, sheet, 'Atividades');
  writeFile(workbook, `atividades-${todayIso()}.xlsx`);
}

/**
 * Exporta a lista de aceitação (checklist totalmente concluído) em Excel,
 * com uma coluna por tarefa do checklist.
 */
export function exportAcceptance(
  services: Service[],
  checklist: ChecklistItemConfig[] = []
): void {
  const headers = [
    'AFL Code',
    'Site Id',
    'End Id',
    'Projeto',
    'ROM',
    ...checklist.map((item) => item.label),
    'Tarefas concluídas',
    'Total de tarefas',
    'Aceitação',
  ];
  const statusColumn = headers.indexOf('Aceitação');

  const rows = services.map((service) => {
    const resumo = acceptanceSummary(service);
    const itens = normalizeServiceChecklist(service.checklist, { checklist });
    const porId = new Map(itens.map((item) => [item.id, item]));

    return [
      service.aflCode || '',
      service.siteId || '',
      service.endId || '',
      service.projeto || '',
      service.rom || '',
      ...checklist.map((item) => {
        const tarefa = porId.get(item.id);

        if (!tarefa || !tarefa.concluido) {
          return 'Pendente';
        }

        return tarefa.concluidoEm
          ? `Concluída em ${formatDate(tarefa.concluidoEm)}`
          : 'Concluída';
      }),
      resumo.concluidas,
      resumo.total,
      resumo.aceito ? 'Concluída' : 'Pendente',
      resumo.aceito,
    ];
  });
  const sheet = utils.aoa_to_sheet([
    headers,
    ...rows.map((row) => row.slice(0, headers.length)),
  ]);

  headers.forEach((header, column) => {
    const cell = sheet[utils.encode_cell({ r: 0, c: column })];

    if (cell) {
      cell.s = headerStyle(header);
    }
  });

  rows.forEach((row, index) => {
    const cell = sheet[
      utils.encode_cell({ r: index + 1, c: statusColumn })
    ];
    const aceito = Boolean(row[row.length - 1]);

    if (cell) {
      cell.s = {
        font: {
          bold: true,
          color: { rgb: aceito ? '0E6027' : '525252' },
        },
        fill: {
          patternType: 'solid',
          fgColor: { rgb: aceito ? 'DEFBE6' : 'F4F4F4' },
        },
        alignment: { vertical: 'center', horizontal: 'center' },
      };
    }
  });

  sheet['!cols'] = [
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 24 },
    { wch: 16 },
    ...checklist.map(() => ({ wch: 24 })),
    { wch: 18 },
    { wch: 16 },
    { wch: 14 },
  ];
  sheet['!rows'] = [{ hpt: 28 }];
  sheet['!autofilter'] = {
    ref: `A1:${utils.encode_col(headers.length - 1)}${rows.length + 1}`,
  };

  const workbook = utils.book_new();

  workbook.Props = {
    Title: 'Aceitação',
    Subject: 'Catálogo de serviços',
    Author: 'Gestão de Serviços',
  };

  utils.book_append_sheet(workbook, sheet, 'Aceitação');
  writeFile(workbook, `aceitacao-${todayIso()}.xlsx`);
}

/**
 * Exporta os serviços para uma planilha Excel no mesmo formato do modelo de
 * importação, permitindo reimportar o arquivo. Inclui as colunas do checklist
 * e uma aba com os anexos de cada serviço.
 */
export function exportServices(
  services: Service[],
  checklist: ChecklistItemConfig[] = []
): void {
  const attachmentHeaders = ATTACHMENT_TYPES.map((tipo) => tipo.label);
  const headers = [
    ...getTemplateHeaders(checklist),
    ...attachmentHeaders,
  ];
  const sheet = buildServicesSheet(headers, checklist.length);
  const rows = services.map((service) => {
    const base = serviceToExportRow(service, checklist);
    const anexos = ATTACHMENT_TYPES.map((tipo) =>
      (service.anexos || [])
        .filter((anexo) => anexo.tipo === tipo.id)
        .map((anexo) => anexo.nome)
        .join('; ')
    );

    return [...base, ...anexos];
  });

  if (rows.length > 0) {
    utils.sheet_add_aoa(sheet, rows, { origin: -1 });
  }

  const workbook = utils.book_new();

  workbook.Props = {
    Title: 'Serviços',
    Subject: 'Catálogo de serviços',
    Author: 'Gestão de Serviços',
  };

  utils.book_append_sheet(workbook, sheet, 'Serviços');

  const anexos = buildAttachmentsSheet(services);

  if (anexos) {
    utils.book_append_sheet(workbook, anexos, 'Anexos');
  }

  writeFile(workbook, `servicos-${todayIso()}.xlsx`);
}

/**
 * Gera e baixa o modelo de planilha com as colunas aceitas na importação,
 * cabeçalho formatado e uma aba de instruções.
 */
export function downloadImportTemplate(
  checklist: ChecklistItemConfig[] = []
): void {
  const workbook = utils.book_new();

  workbook.Props = {
    Title: 'Modelo de importação de serviços',
    Subject: 'Catálogo de serviços',
    Author: 'Gestão de Serviços',
  };

  utils.book_append_sheet(
    workbook,
    buildServicesSheet(getTemplateHeaders(checklist), checklist.length),
    'Serviços'
  );
  utils.book_append_sheet(
    workbook,
    buildInstructionsSheet(),
    'Instruções'
  );

  writeFile(workbook, 'modelo-importacao-servicos.xlsx');
}
