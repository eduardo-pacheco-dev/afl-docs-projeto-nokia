import { read, utils, writeFile } from 'xlsx-js-style';
import {
  FIXED_TEMPLATE_HEADERS,
  getTemplateHeaders,
} from '../domain/import';
import type { ChecklistItemConfig } from '../types';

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
  white: 'FFFFFF',
  dark: '161616',
  border: '8D8D8D',
};

function headerStyle(header: string, isChecklistTask: boolean) {
  const required = REQUIRED_HEADERS.has(header);
  const key = header === 'OC';
  const fill = isChecklistTask
    ? COLORS.checklist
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
  const workbook = read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const sheet = sheetName ? workbook.Sheets[sheetName] : null;

  if (!sheet) {
    throw new Error('A planilha está vazia.');
  }

  const matrix = utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: false,
    defval: '',
  });
  const [header, ...rows] = matrix;

  if (!header || header.length === 0) {
    throw new Error('A primeira linha deve conter os cabeçalhos.');
  }

  return { header, rows };
}

function buildServicesSheet(headers: string[]) {
  const sheet = utils.aoa_to_sheet([headers]);

  headers.forEach((header, column) => {
    const cell = sheet[utils.encode_cell({ r: 0, c: column })];
    const isChecklistTask = column >= FIXED_TEMPLATE_HEADERS.length;

    if (cell) {
      cell.s = headerStyle(header, isChecklistTask);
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
    buildServicesSheet(getTemplateHeaders(checklist)),
    'Serviços'
  );
  utils.book_append_sheet(
    workbook,
    buildInstructionsSheet(),
    'Instruções'
  );

  writeFile(workbook, 'modelo-importacao-servicos.xlsx');
}
