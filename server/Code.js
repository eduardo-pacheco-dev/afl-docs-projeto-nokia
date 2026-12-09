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
  'projetos',
  'responsaveis',
  'responsaveisTecnicos',
  'responsaveisAnalistas',
];
const CONFIG_TIPOS_OBRIGATORIOS = ['categorias', 'status', 'criticidades'];
const CONFIG_TIPOS_EM_USO = [
  'categorias',
  'status',
  'criticidades',
  'projetos',
];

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
  'projeto',
  'anexos',
  'latitude',
  'longitude',
  'checklist',
  'rejeicoes',
];

const CHECKLIST_ITENS = [
  { id: 'MOS', label: 'MOS' },
  { id: 'INSTALACAO', label: 'Instalação' },
  { id: 'RFA', label: 'RFA' },
];

const ANEXO_TIPOS = ['TSSR', 'DOC-D', 'DWG'];
const ANEXO_FOLDER_NAME = 'Gestão de Serviços - Anexos';
const ANEXO_MAX_BYTES = 10 * 1024 * 1024;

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
      projetos: 'projeto',
    };
    const emUso = [];

    CONFIG_TIPOS_EM_USO.forEach((tipo) => {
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
      anexos: [],
      checklist: checklistPadrao_(),
      rejeicoes: [],
      criadoEm: now,
      atualizadoEm: now,
    };

    sheet.appendRow(serviceToRow_(service));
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
      anexos: Array.isArray(existing.anexos) ? existing.anexos : [],
      checklist: normalizarChecklist_(existing.checklist),
      rejeicoes: Array.isArray(existing.rejeicoes) ? existing.rejeicoes : [],
      criadoEm: existing.criadoEm || new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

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

    const existing = rowToService_(
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );
    sheet.deleteRow(rowIndex);
    descartarAnexos_(existing);
    return { id: serviceId };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Anexa um arquivo a um serviço, salvando-o no Google Drive.
 *
 * @param {string} servicoId ID do serviço.
 * @param {string} tipo Tipo do anexo: TSSR, DOC-D ou DWG.
 * @param {{ nome: string, mimeType: string, base64: string }} arquivo
 * @return {Object} Serviço atualizado.
 */
function anexarArquivo(servicoId, tipo, arquivo) {
  const serviceId = String(servicoId || '').trim();
  const tipoAnexo = String(tipo || '').trim().toUpperCase();

  if (!serviceId) {
    throw new Error('Serviço não informado.');
  }
  if (!ANEXO_TIPOS.includes(tipoAnexo)) {
    throw new Error('Tipo de anexo inválido. Use TSSR, DOC-D ou DWG.');
  }
  if (!arquivo || typeof arquivo !== 'object') {
    throw new Error('Arquivo não informado.');
  }

  const nome = normalizeText_(arquivo.nome).slice(0, 200);
  const base64 = String(arquivo.base64 || '');
  const mimeType = normalizeText_(arquivo.mimeType) || 'application/octet-stream';

  if (!nome) {
    throw new Error('Informe o nome do arquivo.');
  }
  if (!base64) {
    throw new Error('O conteúdo do arquivo está vazio.');
  }

  let bytes;
  try {
    bytes = Utilities.base64Decode(base64);
  } catch (error) {
    throw new Error('Não foi possível ler o arquivo enviado.');
  }

  if (bytes.length > ANEXO_MAX_BYTES) {
    throw new Error('O arquivo excede o limite de 10 MB por anexo.');
  }

  const lock = LockService.getScriptLock();

  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const rowIndex = findRowIndex_(sheet, serviceId);
    if (rowIndex === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const existing = rowToService_(
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );
    const anexos = Array.isArray(existing.anexos) ? existing.anexos.slice() : [];
    const folder = getAnexosFolder_(existing);
    const blob = Utilities.newBlob(bytes, mimeType, `${tipoAnexo} - ${nome}`);
    const file = folder.createFile(blob);

    try {
      file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (error) {
      // Alguns domínios bloqueiam o compartilhamento por link. Nesse caso o
      // arquivo continua acessível para quem já tem permissão no Drive.
    }

    const anexo = {
      id: file.getId(),
      tipo: tipoAnexo,
      nome,
      url: file.getUrl(),
      tamanho: bytes.length,
      mimeType,
      criadoEm: new Date().toISOString(),
    };
    const atualizados = anexos.concat(anexo);
    const updated = {
      ...existing,
      anexos: atualizados,
      atualizadoEm: new Date().toISOString(),
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return updated;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Remove um anexo de um serviço e envia o arquivo do Drive para a lixeira.
 *
 * @param {string} servicoId ID do serviço.
 * @param {string} anexoId ID do arquivo no Drive.
 * @return {Object} Serviço atualizado.
 */
function removerAnexo(servicoId, anexoId) {
  const serviceId = String(servicoId || '').trim();
  const fileId = String(anexoId || '').trim();

  if (!serviceId) {
    throw new Error('Serviço não informado.');
  }
  if (!fileId) {
    throw new Error('Anexo não informado.');
  }

  const lock = LockService.getScriptLock();

  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const rowIndex = findRowIndex_(sheet, serviceId);
    if (rowIndex === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const existing = rowToService_(
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );
    const anexos = Array.isArray(existing.anexos) ? existing.anexos : [];
    const restantes = anexos.filter((anexo) => anexo.id !== fileId);

    if (restantes.length === anexos.length) {
      throw new Error('Anexo não encontrado. Atualize a página e tente novamente.');
    }

    try {
      DriveApp.getFileById(fileId).setTrashed(true);
    } catch (error) {
      // O arquivo pode já ter sido removido do Drive; o vínculo é limpo mesmo assim.
    }

    const updated = {
      ...existing,
      anexos: restantes,
      atualizadoEm: new Date().toISOString(),
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return updated;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Marca ou desmarca uma tarefa do checklist de um serviço.
 *
 * @param {string} servicoId ID do serviço.
 * @param {string} itemId ID da tarefa (MOS, INSTALACAO ou RFA).
 * @param {boolean} concluido Novo estado da tarefa.
 * @return {Object} Serviço atualizado.
 */
function atualizarChecklist(servicoId, itemId, concluido) {
  const serviceId = String(servicoId || '').trim();
  const tarefaId = String(itemId || '').trim().toUpperCase();
  const marcado = concluido === true || concluido === 'true';

  if (!serviceId) {
    throw new Error('Serviço não informado.');
  }
  if (!CHECKLIST_ITENS.some((item) => item.id === tarefaId)) {
    throw new Error('Tarefa de checklist inválida.');
  }

  const lock = LockService.getScriptLock();

  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const rowIndex = findRowIndex_(sheet, serviceId);
    if (rowIndex === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const existing = rowToService_(
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );
    const agora = new Date().toISOString();
    const checklist = normalizarChecklist_(existing.checklist).map((item) =>
      item.id === tarefaId
        ? {
            ...item,
            concluido: marcado,
            concluidoEm: marcado ? agora : '',
          }
        : item
    );
    const updated = {
      ...existing,
      checklist,
      atualizadoEm: agora,
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return updated;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Adiciona uma rejeição a um serviço.
 *
 * @param {string} servicoId ID do serviço.
 * @param {{ motivo: string, prazo: string }} payload
 * @return {Object} Serviço atualizado.
 */
function adicionarRejeicao(servicoId, payload) {
  const serviceId = String(servicoId || '').trim();

  if (!serviceId) {
    throw new Error('Serviço não informado.');
  }
  if (!payload || typeof payload !== 'object') {
    throw new Error('Dados da rejeição inválidos.');
  }

  const motivo = normalizeText_(payload.motivo).slice(0, 500);
  if (!motivo) {
    throw new Error('Informe o motivo da rejeição.');
  }
  const prazo = normalizarPrazo_(payload.prazo);
  const retornoCampo =
    payload.retornoCampo === true || payload.retornoCampo === 'true';

  const lock = LockService.getScriptLock();

  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const rowIndex = findRowIndex_(sheet, serviceId);
    if (rowIndex === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const existing = rowToService_(
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );
    const agora = new Date().toISOString();
    const rejeicoes = Array.isArray(existing.rejeicoes)
      ? existing.rejeicoes.slice()
      : [];
    const rejeicao = {
      id: Utilities.getUuid(),
      motivo,
      prazo,
      retornoCampo,
      status: 'Pendente',
      criadoEm: agora,
      resolvidoEm: '',
    };
    const updated = {
      ...existing,
      rejeicoes: rejeicoes.concat(rejeicao),
      atualizadoEm: agora,
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return updated;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Marca uma rejeição como resolvida.
 *
 * @param {string} servicoId ID do serviço.
 * @param {string} rejeicaoId ID da rejeição.
 * @return {Object} Serviço atualizado.
 */
function resolverRejeicao(servicoId, rejeicaoId) {
  return alterarRejeicao_(servicoId, rejeicaoId, (rejeicao) => ({
    ...rejeicao,
    status: 'Resolvida',
    resolvidoEm: new Date().toISOString(),
  }));
}

/**
 * Remove uma rejeição de um serviço.
 *
 * @param {string} servicoId ID do serviço.
 * @param {string} rejeicaoId ID da rejeição.
 * @return {Object} Serviço atualizado.
 */
function removerRejeicao(servicoId, rejeicaoId) {
  return alterarRejeicao_(servicoId, rejeicaoId, null);
}

/**
 * Aplica uma alteração a uma rejeição e grava o serviço.
 *
 * @param {string} servicoId
 * @param {string} rejeicaoId
 * @param {Function|null} transformar null para remover.
 * @return {Object}
 */
function alterarRejeicao_(servicoId, rejeicaoId, transformar) {
  const serviceId = String(servicoId || '').trim();
  const itemId = String(rejeicaoId || '').trim();

  if (!serviceId) {
    throw new Error('Serviço não informado.');
  }
  if (!itemId) {
    throw new Error('Rejeição não informada.');
  }

  const lock = LockService.getScriptLock();

  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const rowIndex = findRowIndex_(sheet, serviceId);
    if (rowIndex === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const existing = rowToService_(
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );
    const rejeicoes = Array.isArray(existing.rejeicoes)
      ? existing.rejeicoes
      : [];
    const encontrada = rejeicoes.find((item) => item.id === itemId);

    if (!encontrada) {
      throw new Error('Rejeição não encontrada. Atualize a página e tente novamente.');
    }

    const atualizadas =
      transformar === null
        ? rejeicoes.filter((item) => item.id !== itemId)
        : rejeicoes.map((item) =>
            item.id === itemId ? transformar(item) : item
          );
    const updated = {
      ...existing,
      rejeicoes: atualizadas,
      atualizadoEm: new Date().toISOString(),
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return updated;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Valida um prazo no formato AAAA-MM-DD.
 *
 * @param {*} value
 * @return {string}
 */
function normalizarPrazo_(value) {
  const texto = normalizeText_(value);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    throw new Error('Informe um prazo de resolução válido.');
  }

  const [ano, mes, dia] = texto.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));

  if (
    data.getUTCFullYear() !== ano ||
    data.getUTCMonth() !== mes - 1 ||
    data.getUTCDate() !== dia
  ) {
    throw new Error('Informe um prazo de resolução válido.');
  }

  return texto;
}

/**
 * Retorna o checklist padrão de um serviço.
 *
 * @return {Object[]}
 */
function checklistPadrao_() {
  return CHECKLIST_ITENS.map((item) => ({
    id: item.id,
    label: item.label,
    concluido: false,
    concluidoEm: '',
  }));
}

/**
 * Garante que o checklist tenha todas as tarefas conhecidas e no formato
 * esperado, preservando o estado das tarefas já existentes.
 *
 * @param {*} value
 * @return {Object[]}
 */
function normalizarChecklist_(value) {
  const existentes = Array.isArray(value) ? value : [];

  return CHECKLIST_ITENS.map((item) => {
    const encontrado = existentes.find(
      (atual) => atual && atual.id === item.id
    );

    return {
      id: item.id,
      label: item.label,
      concluido: Boolean(encontrado && encontrado.concluido),
      concluidoEm:
        encontrado && encontrado.concluido
          ? String(encontrado.concluidoEm || '')
          : '',
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Anexos no Drive                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Retorna (ou cria) a pasta raiz dos anexos no Drive.
 *
 * @return {GoogleAppsScript.Drive.Folder}
 */
function getAnexosRootFolder_() {
  const folders = DriveApp.getFoldersByName(ANEXO_FOLDER_NAME);

  if (folders.hasNext()) {
    return folders.next();
  }

  return DriveApp.createFolder(ANEXO_FOLDER_NAME);
}

/**
 * Retorna (ou cria) a subpasta de anexos de um serviço. O ID do serviço é
 * mantido no nome para que a pasta continue sendo encontrada após renomear.
 *
 * @param {Object} service
 * @return {GoogleAppsScript.Drive.Folder}
 */
function getAnexosFolder_(service) {
  const root = getAnexosRootFolder_();
  const sufixo = `[${service.id}]`;
  const folders = root.getFolders();

  while (folders.hasNext()) {
    const folder = folders.next();

    if (folder.getName().slice(-sufixo.length) === sufixo) {
      return folder;
    }
  }

  const nome = (service.nome || 'Serviço')
    .replace(/[\\/:*?"<>|]/g, '-')
    .slice(0, 80)
    .trim();

  return root.createFolder(`${nome || 'Serviço'} ${sufixo}`);
}

/**
 * Envia para a lixeira os anexos e a pasta de um serviço excluído.
 *
 * @param {Object} service
 */
function descartarAnexos_(service) {
  const anexos = Array.isArray(service.anexos) ? service.anexos : [];

  anexos.forEach((anexo) => {
    try {
      DriveApp.getFileById(anexo.id).setTrashed(true);
    } catch (error) {
      // O arquivo pode já ter sido removido manualmente do Drive.
    }
  });

  try {
    const folders = DriveApp.getFoldersByName(ANEXO_FOLDER_NAME);

    if (!folders.hasNext()) {
      return;
    }

    const sufixo = `[${service.id}]`;
    const subpastas = folders.next().getFolders();

    while (subpastas.hasNext()) {
      const folder = subpastas.next();

      if (folder.getName().slice(-sufixo.length) === sufixo) {
        folder.setTrashed(true);
        return;
      }
    }
  } catch (error) {
    // A pasta é opcional; a exclusão do serviço não deve falhar por isso.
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
  const totalColunas = Math.max(HEADERS.length, 1);
  const colunasAtuais = sheet.getMaxColumns();

  if (colunasAtuais < totalColunas) {
    sheet.insertColumnsAfter(colunasAtuais, totalColunas - colunasAtuais);
  }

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
  const colunasAtuais = sheet.getMaxColumns();

  if (colunasAtuais < insertAfter) {
    sheet.insertColumnsAfter(colunasAtuais, insertAfter - colunasAtuais);
  }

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
    'latitude',
    'longitude',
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
    projetos: [],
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
    projetos: 'Projetos',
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
    if (header === 'anexos') {
      service.anexos = parseAnexos_(row[index]);
      return;
    }
    if (header === 'checklist') {
      service.checklist = parseChecklist_(row[index]);
      return;
    }
    if (header === 'rejeicoes') {
      service.rejeicoes = parseRejeicoes_(row[index]);
      return;
    }

    service[header] = stringifyCell_(row[index]);
  });

  return service;
}

/**
 * Serializa um serviço para uma linha da planilha. Anexos são gravados como
 * JSON na coluna correspondente.
 *
 * @param {Object} service
 * @return {Array}
 */
function serviceToRow_(service) {
  return HEADERS.map((header) => {
    if (header === 'anexos') {
      return JSON.stringify(Array.isArray(service.anexos) ? service.anexos : []);
    }
    if (header === 'checklist') {
      return JSON.stringify(normalizarChecklist_(service.checklist));
    }
    if (header === 'rejeicoes') {
      return JSON.stringify(
        Array.isArray(service.rejeicoes) ? service.rejeicoes : []
      );
    }

    const value = service[header];
    return value === null || value === undefined ? '' : value;
  });
}

/**
 * Converte o JSON guardado na coluna de anexos em uma lista.
 *
 * @param {*} value
 * @return {Object[]}
 */
function parseAnexos_(value) {
  if (value === null || value === undefined || value === '') {
    return [];
  }

  try {
    const parsed = JSON.parse(String(value));

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((anexo) => anexo && anexo.id && anexo.nome);
  } catch (error) {
    return [];
  }
}

/**
 * Converte o JSON guardado na coluna de checklist em uma lista normalizada.
 *
 * @param {*} value
 * @return {Object[]}
 */
function parseChecklist_(value) {
  if (value === null || value === undefined || value === '') {
    return checklistPadrao_();
  }

  try {
    return normalizarChecklist_(JSON.parse(String(value)));
  } catch (error) {
    return checklistPadrao_();
  }
}

/**
 * Converte o JSON guardado na coluna de rejeições em uma lista.
 *
 * @param {*} value
 * @return {Object[]}
 */
function parseRejeicoes_(value) {
  if (value === null || value === undefined || value === '') {
    return [];
  }

  try {
    const parsed = JSON.parse(String(value));

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((item) => item && item.id && item.motivo)
      .map((item) => ({
        id: String(item.id),
        motivo: String(item.motivo),
        prazo: String(item.prazo || ''),
        retornoCampo: Boolean(item.retornoCampo),
        status: item.status === 'Resolvida' ? 'Resolvida' : 'Pendente',
        criadoEm: String(item.criadoEm || ''),
        resolvidoEm: String(item.resolvidoEm || ''),
      }));
  } catch (error) {
    return [];
  }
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
  const projeto = normalizeText_(payload.projeto).slice(0, 120);
  const latitude = normalizarCoordenada_(payload.latitude, 90, 'latitude', 'lat');
  const longitude = normalizarCoordenada_(
    payload.longitude,
    180,
    'longitude',
    'lng'
  );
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
  if (projeto && !config.projetos.includes(projeto)) {
    throw new Error('Selecione um projeto válido.');
  }
  if (Boolean(latitude) !== Boolean(longitude)) {
    throw new Error('Informe a latitude e a longitude juntas.');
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
    projeto,
    latitude,
    longitude,
  };
}

/**
 * Valida e normaliza uma coordenada geográfica em decimal ou graus.
 * Aceita vírgula como separador decimal e devolve o valor decimal com ponto,
 * ou string vazia quando não informada.
 *
 * @param {*} value
 * @param {number} limite Valor absoluto máximo (90 para latitude, 180 para longitude).
 * @param {string} nome Nome do campo para a mensagem de erro.
 * @param {'lat'|'lng'} eixo Eixo da coordenada, para validar o hemisfério.
 * @return {string}
 */
function normalizarCoordenada_(value, limite, nome, eixo) {
  const texto = normalizeText_(value);

  if (!texto) {
    return '';
  }

  const numero = interpretarCoordenada_(texto, eixo);

  if (!Number.isFinite(numero) || numero < -limite || numero > limite) {
    throw new Error(
      `Informe uma ${nome} válida em decimal (-23.5505) ou graus (23°33'01.8"S).`
    );
  }

  return String(Number(numero.toFixed(8)));
}

/**
 * Converte uma coordenada em decimal ou graus para decimal.
 *
 * @param {string} texto
 * @param {'lat'|'lng'} eixo
 * @return {number}
 */
function interpretarCoordenada_(texto, eixo) {
  const normalizado = texto.replace(/[\u2212\u2013\u2014]/g, '-');
  const letras = normalizado.match(/[A-Za-z]/g) || [];
  const permitidas = eixo === 'lng' ? 'EW' : 'NS';
  const hemisferio =
    letras.find((letra) => 'NSEW'.indexOf(letra.toUpperCase()) !== -1) || '';

  if (
    letras.some((letra) => 'NSEW'.indexOf(letra.toUpperCase()) === -1) ||
    (hemisferio && permitidas.indexOf(hemisferio.toUpperCase()) === -1)
  ) {
    return NaN;
  }

  const negativo =
    /[SW]/i.test(hemisferio) || normalizado.indexOf('-') !== -1;
  const sinal = negativo ? -1 : 1;
  const temSimbolo = /[°º'"′″]/.test(normalizado);
  const limpo = normalizado
    .replace(/[NSEWnsew]/g, ' ')
    .replace(/[°º'"′″]/g, ' ')
    .replace(/,/g, '.')
    .trim();
  const partes = limpo
    .replace(/-/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (!temSimbolo && partes.length <= 1) {
    const numero = Number(limpo.replace(/\s+/g, ''));
    return Number.isFinite(numero) ? numero : NaN;
  }

  if (partes.length === 0 || partes.length > 3) {
    return NaN;
  }

  const numeros = partes.map(Number);

  if (numeros.some((numero) => !Number.isFinite(numero))) {
    return NaN;
  }

  const graus = Math.abs(numeros[0]);
  const minutos = numeros[1] || 0;
  const segundos = numeros[2] || 0;

  if (minutos < 0 || minutos >= 60 || segundos < 0 || segundos >= 60) {
    return NaN;
  }

  return sinal * (graus + minutos / 60 + segundos / 3600);
}

/**
 * @param {*} value
 * @return {string}
 */
function normalizeText_(value) {
  return value === null || value === undefined ? '' : String(value).trim();
}
