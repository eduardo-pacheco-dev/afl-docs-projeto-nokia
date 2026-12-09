/**
 * Backend do catálogo de serviços.
 *
 * Persistência: Google Sheets.
 * A planilha é criada automaticamente na primeira chamada e o ID fica salvo
 * nas propriedades do script. Se o script estiver vinculado a uma planilha,
 * ela é usada como armazenamento.
 */

const SHEET_NAME = 'Servicos';
const CONFIG_SHEET_NAME = 'Configuracoes';
const PROP_SPREADSHEET_ID = 'GESTAO_SERVICOS_SPREADSHEET_ID';
const PROP_TEST_SPREADSHEET_ID = 'GESTAO_SERVICOS_TEST_SPREADSHEET_ID';

const CONFIG_HEADERS = ['tipo', 'valor', 'ordem'];
const CONFIG_TIPOS = [
  'categorias',
  'status',
  'criticidades',
  'responsaveis',
  'responsaveisTecnicos',
  'responsaveisAnalistas',
];
const CONFIG_TIPOS_OBRIGATORIOS = ['categorias', 'status', 'criticidades'];

/**
 * Quando preenchido, faz as funções do backend operarem na planilha de teste.
 * Fica em memória apenas durante a execução atual do Apps Script.
 *
 * `var` é intencional: o Apps Script compartilha o escopo global entre os
 * arquivos do projeto, e Tests.js altera esta variável.
 */
var testSpreadsheetIdOverride_ = null;

const HEADERS = [
  'id',
  'nome',
  'descricao',
  'categoria',
  'responsavel',
  'status',
  'criticidade',
  'criadoEm',
  'atualizadoEm',
  'aflCode',
  'oc',
  'osFamEntrega',
  'osFamInstalacao',
  'osFamPanoramica',
  'responsavelTecnico',
  'responsavelAnalista',
  'siteId',
  'endId',
  'idDetentora',
  'detentora',
];

const CATEGORIAS = [
  'Aplicação',
  'Infraestrutura',
  'Dados',
  'Integração',
  'Segurança',
  'Outro',
];

const STATUS = ['Ativo', 'Em manutenção', 'Em desenvolvimento', 'Inativo'];
const CRITICIDADES = ['Alta', 'Média', 'Baixa'];

/**
 * Ponto de entrada do web app.
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Gestão de Serviços')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Lista todos os serviços cadastrados.
 *
 * @return {Object[]} Serviços ordenados por nome.
 */
function listarServicos() {
  const sheet = getSheet_();
  return readServices_(sheet).sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR')
  );
}

/**
 * Retorna as opções configuráveis do catálogo.
 *
 * @return {{ categorias: string[], status: string[], criticidades: string[] }}
 */
function obterConfiguracoes() {
  return lerConfiguracoesDaAba_(getConfigSheet_());
}

/**
 * Salva as opções configuráveis do catálogo.
 *
 * @param {{ categorias: string[], status: string[], criticidades: string[] }} config
 * @return {{ categorias: string[], status: string[], criticidades: string[] }}
 */
function salvarConfiguracoes(config) {
  const normalizada = normalizarConfiguracoes_(config);
  const lock = LockService.getScriptLock();

  lock.waitLock(10000);
  try {
    const servicos = readServices_(getSheet_());
    const campos = {
      categorias: 'categoria',
      status: 'status',
      criticidades: 'criticidade',
    };
    const emUso = [];

    CONFIG_TIPOS_OBRIGATORIOS.forEach((tipo) => {
      const permitidos = new Set(normalizada[tipo]);
      const usados = new Set(
        servicos
          .map((servico) => servico[campos[tipo]])
          .filter((valor) => valor && !permitidos.has(valor))
      );

      if (usados.size > 0) {
        emUso.push(`${rotuloConfiguracao_(tipo)}: ${Array.from(usados).join(', ')}`);
      }
    });

    if (emUso.length > 0) {
      throw new Error(
        `Não é possível remover opções em uso por serviços cadastrados. ${emUso.join('; ')}`
      );
    }

    escreverConfiguracoes_(getConfigSheet_(), normalizada);
    return normalizada;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Cria um serviço.
 *
 * @param {Object} payload Dados do serviço.
 * @return {Object} Serviço criado.
 */
function criarServico(payload) {
  const data = normalizePayload_(payload);
  const lock = LockService.getScriptLock();

  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const now = new Date().toISOString();
    const service = {
      id: Utilities.getUuid(),
      ...data,
      criadoEm: now,
      atualizadoEm: now,
    };

    sheet.appendRow(HEADERS.map((header) => service[header]));
    return service;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Atualiza um serviço existente.
 *
 * @param {string} id ID do serviço.
 * @param {Object} payload Dados do serviço.
 * @return {Object} Serviço atualizado.
 */
function atualizarServico(id, payload) {
  const serviceId = String(id || '').trim();
  if (!serviceId) {
    throw new Error('Serviço não informado.');
  }

  const data = normalizePayload_(payload);
  const lock = LockService.getScriptLock();

  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const rowIndex = findRowIndex_(sheet, serviceId);
    if (rowIndex === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const existing = rowToService_(sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]);
    const updated = {
      id: serviceId,
      ...data,
      criadoEm: existing.criadoEm || new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([HEADERS.map((header) => updated[header])]);

    return updated;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Exclui um serviço.
 *
 * @param {string} id ID do serviço.
 * @return {{ id: string }} Confirmação da exclusão.
 */
function excluirServico(id) {
  const serviceId = String(id || '').trim();
  if (!serviceId) {
    throw new Error('Serviço não informado.');
  }

  const lock = LockService.getScriptLock();

  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const rowIndex = findRowIndex_(sheet, serviceId);
    if (rowIndex === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    sheet.deleteRow(rowIndex);
    return { id: serviceId };
  } finally {
    lock.releaseLock();
  }
}

/* -------------------------------------------------------------------------- */
/* Planilha                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Retorna a planilha configurada, criando uma nova quando necessário.
 *
 * @return {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function getSpreadsheet_() {
  if (testSpreadsheetIdOverride_) {
    return SpreadsheetApp.openById(testSpreadsheetIdOverride_);
  }

  const properties = PropertiesService.getScriptProperties();
  const storedId = properties.getProperty(PROP_SPREADSHEET_ID);

  if (storedId) {
    try {
      return SpreadsheetApp.openById(storedId);
    } catch (error) {
      properties.deleteProperty(PROP_SPREADSHEET_ID);
    }
  }

  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    properties.setProperty(PROP_SPREADSHEET_ID, active.getId());
    return active;
  }

  const spreadsheet = SpreadsheetApp.create('Gestão de Serviços');
  const defaultSheet = spreadsheet.getSheets()[0];
  if (defaultSheet) {
    defaultSheet.setName(SHEET_NAME);
  }
  properties.setProperty(PROP_SPREADSHEET_ID, spreadsheet.getId());
  return spreadsheet;
}

/**
 * Retorna a aba de serviços, criando e formatando quando necessário.
 *
 * @return {GoogleAppsScript.Spreadsheet.Sheet}
 */
function getSheet_() {
  const spreadsheet = getSpreadsheet_();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }

  garantirCabecalho_(sheet);
  return sheet;
}

/**
 * Garante que o cabeçalho esteja alinhado com HEADERS, migrando a antiga
 * coluna "url" quando necessário.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 */
function garantirCabecalho_(sheet) {
  let allHeaders = lerCabecalhos_(sheet);
  let precisaFormatar = false;

  // Migração: a URL foi removida do modelo. Move os valores para uma coluna
  // oculta no fim da planilha para não perder dados.
  const urlIndex = allHeaders.indexOf('url');
  if (urlIndex !== -1 && HEADERS.indexOf('url') === -1) {
    moverColunaParaFim_(sheet, urlIndex + 1, 'urlAntiga');
    allHeaders = lerCabecalhos_(sheet);
    precisaFormatar = true;
  }

  // Se o modelo cresceu, garante que a coluna legada continue fora da área
  // gerenciada por HEADERS.
  const legacyIndex = allHeaders.indexOf('urlAntiga');
  if (legacyIndex !== -1 && legacyIndex < HEADERS.length) {
    moverColunaParaFim_(sheet, legacyIndex + 1, 'urlAntiga');
    allHeaders = lerCabecalhos_(sheet);
    precisaFormatar = true;
  }

  const currentHeaders = allHeaders.slice(0, HEADERS.length);
  const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);

  if (currentHeaders.join('|') !== HEADERS.join('|')) {
    headerRange.setValues([HEADERS]);
    headerRange.setFontWeight('bold');
    sheet.setFrozenRows(1);
    precisaFormatar = true;
  }

  if (precisaFormatar) {
    formatarColunasTexto_(sheet);
  }
}

/**
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @return {string[]}
 */
function lerCabecalhos_(sheet) {
  const lastColumn = Math.max(sheet.getLastColumn(), HEADERS.length);

  return sheet
    .getRange(1, 1, 1, lastColumn)
    .getValues()[0]
    .map((value) => String(value).trim());
}

/**
 * Move uma coluna para o fim da planilha, preservando seus valores e
 * ocultando-a. Usado para manter dados legados fora da área gerenciada.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {number} columnNumber Posição da coluna (base 1).
 * @param {string} headerName Cabeçalho da coluna legada.
 */
function moverColunaParaFim_(sheet, columnNumber, headerName) {
  const lastRow = sheet.getLastRow();

  if (lastRow < 1) {
    sheet.deleteColumn(columnNumber);
    return;
  }

  const values = sheet.getRange(1, columnNumber, lastRow, 1).getValues();
  const insertAfter = Math.max(sheet.getLastColumn(), HEADERS.length + 1);

  sheet.insertColumnAfter(insertAfter);

  const legacyValues = values.map((row, index) => [
    index === 0 ? headerName : row[0],
  ]);
  const legacyRange = sheet.getRange(1, insertAfter + 1, lastRow, 1);

  legacyRange.setValues(legacyValues);
  legacyRange.setNumberFormat('@');
  sheet.deleteColumn(columnNumber);
  sheet.hideColumns(insertAfter, 1);
}

/**
 * Mantém datas e códigos como texto para preservar ISO 8601 e zeros à
 * esquerda (por exemplo, "00123").
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 */
function formatarColunasTexto_(sheet) {
  const textHeaders = [
    'criadoEm',
    'atualizadoEm',
    'aflCode',
    'oc',
    'osFamEntrega',
    'osFamInstalacao',
    'osFamPanoramica',
    'siteId',
    'endId',
    'idDetentora',
  ];

  textHeaders.forEach((header) => {
    const index = HEADERS.indexOf(header);

    if (index !== -1) {
      sheet.getRange(1, index + 1, sheet.getMaxRows(), 1).setNumberFormat('@');
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Configurações                                                              */
/* -------------------------------------------------------------------------- */

/**
 * @return {GoogleAppsScript.Spreadsheet.Sheet}
 */
function getConfigSheet_() {
  const spreadsheet = getSpreadsheet_();
  let sheet = spreadsheet.getSheetByName(CONFIG_SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(CONFIG_SHEET_NAME);
  }

  const headerRange = sheet.getRange(1, 1, 1, CONFIG_HEADERS.length);
  const headers = headerRange
    .getValues()[0]
    .map((value) => String(value).trim());

  if (headers.join('|') !== CONFIG_HEADERS.join('|')) {
    headerRange.setValues([CONFIG_HEADERS]);
    headerRange.setFontWeight('bold');
    sheet.setFrozenRows(1);
  }

  if (sheet.getLastRow() < 2) {
    escreverConfiguracoes_(sheet, configuracaoPadrao_());
  }

  return sheet;
}

/**
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @return {{ categorias: string[], status: string[], criticidades: string[] }}
 */
function lerConfiguracoesDaAba_(sheet) {
  const config = {
    categorias: [],
    status: [],
    criticidades: [],
  };
  const lastRow = sheet.getLastRow();

  if (lastRow >= 2) {
    const rows = sheet.getRange(2, 1, lastRow - 1, CONFIG_HEADERS.length).getValues();
    const agrupado = {};

    CONFIG_TIPOS.forEach((tipo) => {
      agrupado[tipo] = [];
    });

    rows.forEach((row) => {
      const tipo = String(row[0]).trim();
      const valor = String(row[1]).trim();
      const ordem = Number(row[2]) || 0;

      if (agrupado[tipo] && valor) {
        agrupado[tipo].push({ valor, ordem });
      }
    });

    CONFIG_TIPOS.forEach((tipo) => {
      config[tipo] = agrupado[tipo]
        .sort((a, b) => a.ordem - b.ordem)
        .map((item) => item.valor);
    });
  }

  const padrao = configuracaoPadrao_();
  CONFIG_TIPOS.forEach((tipo) => {
    if (config[tipo].length === 0) {
      config[tipo] = padrao[tipo];
    }
  });

  return config;
}

/**
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {{ categorias: string[], status: string[], criticidades: string[] }} config
 */
function escreverConfiguracoes_(sheet, config) {
  const rows = [];

  CONFIG_TIPOS.forEach((tipo) => {
    config[tipo].forEach((valor, index) => {
      rows.push([tipo, valor, index + 1]);
    });
  });

  const lastRow = sheet.getLastRow();

  if (lastRow > 1) {
    sheet
      .getRange(2, 1, lastRow - 1, CONFIG_HEADERS.length)
      .clearContent();
  }

  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, CONFIG_HEADERS.length).setValues(rows);
  }

  sheet.getRange(1, 1, sheet.getMaxRows(), CONFIG_HEADERS.length).setNumberFormat('@');
}

/**
 * @return {{ categorias: string[], status: string[], criticidades: string[] }}
 */
function configuracaoPadrao_() {
  return {
    categorias: CATEGORIAS.slice(),
    status: STATUS.slice(),
    criticidades: CRITICIDADES.slice(),
    responsaveis: [],
    responsaveisTecnicos: [],
    responsaveisAnalistas: [],
  };
}

/**
 * @param {{ categorias: string[], status: string[], criticidades: string[] }} config
 * @return {{ categorias: string[], status: string[], criticidades: string[] }}
 */
function normalizarConfiguracoes_(config) {
  const normalizada = {};

  CONFIG_TIPOS.forEach((tipo) => {
    const valores = Array.isArray(config && config[tipo]) ? config[tipo] : [];
    const vistos = new Set();
    const resultado = [];

    valores.forEach((item) => {
      const valor = String(item || '').trim();

      if (!valor) {
        return;
      }
      if (valor.length > 80) {
        throw new Error(
          `As opções de ${rotuloConfiguracao_(tipo)} devem ter no máximo 80 caracteres.`
        );
      }

      const chave = valor.toLocaleLowerCase('pt-BR');

      if (vistos.has(chave)) {
        throw new Error(
          `A opção "${valor}" está duplicada em ${rotuloConfiguracao_(tipo)}.`
        );
      }

      vistos.add(chave);
      resultado.push(valor);
    });

    if (resultado.length === 0 && CONFIG_TIPOS_OBRIGATORIOS.includes(tipo)) {
      throw new Error(
        `Inclua pelo menos uma opção em ${rotuloConfiguracao_(tipo)}.`
      );
    }

    normalizada[tipo] = resultado;
  });

  return normalizada;
}

/**
 * @param {string} tipo
 * @return {string}
 */
function rotuloConfiguracao_(tipo) {
  const labels = {
    categorias: 'Categorias',
    status: 'Status',
    criticidades: 'Criticidades',
    responsaveis: 'Responsáveis',
    responsaveisTecnicos: 'Responsáveis técnicos',
    responsaveisAnalistas: 'Responsáveis analistas',
  };

  return labels[tipo] || tipo;
}

/**
 * Lê as linhas da planilha e converte em objetos.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @return {Object[]}
 */
function readServices_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return [];
  }

  return sheet
    .getRange(2, 1, lastRow - 1, HEADERS.length)
    .getValues()
    .map(rowToService_)
    .filter((service) => service.id);
}

/**
 * Encontra o índice (base 1) da linha de um serviço.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {string} id
 * @return {number}
 */
function findRowIndex_(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return -1;
  }

  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  const index = ids.findIndex((row) => String(row[0]).trim() === id);
  return index === -1 ? -1 : index + 2;
}

/**
 * Converte uma linha da planilha em um serviço.
 *
 * @param {Array} row
 * @return {Object}
 */
function rowToService_(row) {
  const service = {};

  HEADERS.forEach((header, index) => {
    service[header] = stringifyCell_(row[index]);
  });

  return service;
}

/**
 * Normaliza valores de célula. Datas são convertidas para ISO 8601.
 *
 * @param {*} value
 * @return {string}
 */
function stringifyCell_(value) {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value === null || value === undefined ? '' : String(value).trim();
}

/* -------------------------------------------------------------------------- */
/* Validação                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Valida e normaliza os dados recebidos do cliente.
 *
 * @param {Object} payload
 * @return {Object}
 */
function normalizePayload_(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Dados do serviço inválidos.');
  }

  const nome = normalizeText_(payload.nome).slice(0, 120);
  const descricao = normalizeText_(payload.descricao).slice(0, 500);
  const categoria = normalizeText_(payload.categoria);
  const responsavel = normalizeText_(payload.responsavel).slice(0, 120);
  const status = normalizeText_(payload.status);
  const criticidade = normalizeText_(payload.criticidade);
  const aflCode = normalizeText_(payload.aflCode).slice(0, 80);
  const oc = normalizeText_(payload.oc).slice(0, 80);
  const osFamEntrega = normalizeText_(payload.osFamEntrega).slice(0, 80);
  const osFamInstalacao = normalizeText_(payload.osFamInstalacao).slice(0, 80);
  const osFamPanoramica = normalizeText_(payload.osFamPanoramica).slice(0, 80);
  const responsavelTecnico = normalizeText_(payload.responsavelTecnico).slice(0, 120);
  const responsavelAnalista = normalizeText_(payload.responsavelAnalista).slice(0, 120);
  const siteId = normalizeText_(payload.siteId).slice(0, 80);
  const endId = normalizeText_(payload.endId).slice(0, 80);
  const idDetentora = normalizeText_(payload.idDetentora).slice(0, 80);
  const detentora = normalizeText_(payload.detentora).slice(0, 120);
  const config = obterConfiguracoes();

  if (!nome) {
    throw new Error('Informe o nome do serviço.');
  }
  if (!config.categorias.includes(categoria)) {
    throw new Error('Selecione uma categoria válida.');
  }
  if (!responsavel) {
    throw new Error('Informe o responsável pelo serviço.');
  }
  if (!config.status.includes(status)) {
    throw new Error('Selecione um status válido.');
  }
  if (!config.criticidades.includes(criticidade)) {
    throw new Error('Selecione uma criticidade válida.');
  }

  return {
    nome,
    descricao,
    categoria,
    responsavel,
    status,
    criticidade,
    aflCode,
    oc,
    osFamEntrega,
    osFamInstalacao,
    osFamPanoramica,
    responsavelTecnico,
    responsavelAnalista,
    siteId,
    endId,
    idDetentora,
    detentora,
  };
}

/**
 * @param {*} value
 * @return {string}
 */
function normalizeText_(value) {
  return value === null || value === undefined ? '' : String(value).trim();
}
