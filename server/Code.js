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
const CHECKLIST_SHEET_NAME = 'Checklist';
const REJEICOES_SHEET_NAME = 'Rejeicoes';
const ANEXOS_SHEET_NAME = 'Anexos';
const COMENTARIOS_SHEET_NAME = 'Comentarios';
const PROP_SPREADSHEET_ID = 'GESTAO_SERVICOS_SPREADSHEET_ID';
const PROP_TEST_SPREADSHEET_ID = 'GESTAO_SERVICOS_TEST_SPREADSHEET_ID';

const CHECKLIST_HEADERS = ['servicoId', 'tarefa', 'concluido', 'concluidoEm'];
const REJEICOES_HEADERS = [
  'id',
  'servicoId',
  'motivo',
  'prazo',
  'retornoCampo',
  'status',
  'criadoEm',
  'resolvidoEm',
];
const ANEXOS_HEADERS = [
  'id',
  'servicoId',
  'tipo',
  'nome',
  'url',
  'tamanho',
  'mimeType',
  'criadoEm',
];
const COMENTARIOS_HEADERS = [
  'id',
  'servicoId',
  'texto',
  'criadoEm',
  'autorEmail',
];
const CONFIG_HEADERS = [
  'tipo',
  'valor',
  'ordem',
  'requerAnexo',
  'itemId',
  'slaDias',
];

const CONFIG_TIPOS = [
  'categorias',
  'status',
  'criticidades',
  'projetos',
  'responsaveis',
  'responsaveisTecnicos',
  'responsaveisAnalistas',
  'checklist',
];
const CONFIG_TIPOS_OBRIGATORIOS = ['categorias', 'status', 'criticidades'];
const CONFIG_TIPOS_EM_USO = [
  'categorias',
  'status',
  'criticidades',
  'projetos',
];
const CONFIG_CAMPOS_EM_USO = {
  categorias: 'categoria',
  status: 'status',
  criticidades: 'criticidade',
  projetos: 'projeto',
};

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
  'latitude',
  'longitude',
  // Novas colunas entram sempre no fim para não deslocar dados existentes.
  'rom',
  'timeAvaliacao',
  'dataInicioPlanejada',
];

const CHECKLIST_ITENS = [
  { id: 'MOS', label: 'MOS', requerAnexo: false, slaDias: 1 },
  { id: 'INSTALACAO', label: 'Instalação', requerAnexo: false, slaDias: 1 },
  { id: 'RFA', label: 'RFA', requerAnexo: false, slaDias: 1 },
];

const ANEXO_TIPOS = [
  'TSSR',
  'DOC-D',
  'DWG',
  'NOTA-FISCAL',
  'FAM-ENTREGA',
  'FAM-INSTALACAO',
  'FAM-PANORAMICA',
];
const ANEXO_FOLDER_NAME = 'Rollout - Anexos';
const ANEXO_FOLDER_NAME_LEGADO = 'Gestão de Serviços - Anexos';
const ANEXO_MAX_BYTES = 40 * 1024 * 1024;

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
const TIMES_AVALIACAO = ['DEC', 'AFL'];

/**
 * Ponto de entrada do web app.
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Rollout')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Lista todos os serviços cadastrados com apenas o resumo necessário para a
 * tabela (inclui o checklist para o progresso). Anexos, rejeições e
 * comentários são lidos sob demanda por `obterServico`, evitando carregar
 * todas as abas relacionadas ao abrir a listagem.
 *
 * @return {Object[]} Serviços ordenados por nome.
 */
function listarServicos() {
  const sheet = getSheet_();
  const servicos = readServices_(sheet).sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR')
  );

  return anexarChecklist_(servicos);
}

/**
 * Retorna todos os serviços com checklist e anexos, usado na exportação em
 * planilha. Não lê rejeições nem comentários, que não fazem parte do arquivo.
 *
 * @return {Object[]} Serviços ordenados por nome.
 */
function exportarServicos() {
  const servicos = readServices_(getSheet_()).sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR')
  );
  const checklists = lerChecklistPorServico_();
  const anexos = lerAnexosPorServico_();
  const itens = checklistItensConfig_();

  return servicos.map((servico) => ({
    ...servico,
    checklist: normalizarChecklistComItens_(
      itens,
      checklists[servico.id] || []
    ),
    anexos: anexos[servico.id] || [],
  }));
}

/**
 * Retorna um serviço com todos os dados relacionados (anexos, checklist,
 * rejeições e comentários).
 *
 * @param {string} id
 * @return {Object}
 */
function obterServico(id) {
  const serviceId = String(id || '').trim();

  if (!serviceId) {
    throw new Error('Serviço não informado.');
  }

  const sheet = getSheet_();
  const rowIndex = findRowIndex_(sheet, serviceId);

  if (rowIndex === -1) {
    throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
  }

  const servico = rowToService_(
    sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
  );

  return obterServicoComRelacionados_(servico);
}

/**
 * Retorna o usuário que está usando o aplicativo.
 *
 * @return {{ email: string }}
 */
function obterUsuarioAtual() {
  return { email: obterEmailUsuario_() };
}

/**
 * Retorna as opções configuráveis do catálogo.
 *
 * @return {{ categorias: string[], status: string[], criticidades: string[] }}
 */
function obterConfiguracoes() {
  const config = lerConfiguracoesDaAba_(getConfigSheet_());
  const sheet = getSpreadsheet_().getSheetByName(SHEET_NAME);

  return completarConfigComValoresEmUso_(
    config,
    lerServicosDaAba_(sheet)
  );
}

/**
 * Lê os serviços direto da aba, sem executar a garantia de cabeçalho. É usada
 * na leitura da configuração para evitar recursão: a garantia de cabeçalho
 * migra o checklist legado, e essa migração consulta a própria configuração.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet|null} sheet
 * @return {Object[]}
 */
function lerServicosDaAba_(sheet) {
  if (!sheet) {
    return [];
  }

  const lastRow = sheet.getLastRow();
  const maxColumns = sheet.getMaxColumns();

  if (lastRow < 2 || maxColumns < 1) {
    return [];
  }

  const colunas = Math.min(HEADERS.length, maxColumns);

  return sheet
    .getRange(2, 1, lastRow - 1, colunas)
    .getValues()
    .map(rowToService_)
    .filter((servico) => servico.id);
}

/**
 * Garante que toda opção usada por algum serviço exista na configuração. Sem
 * isso, uma base em que o serviço aponta para um valor ausente da aba
 * Configuracoes ficaria travada: qualquer salvamento seria bloqueado por
 * "opção em uso" que o próprio formulário não conhece.
 *
 * @param {Object} config
 * @param {Object[]} servicos
 * @return {Object}
 */
function completarConfigComValoresEmUso_(config, servicos) {
  CONFIG_TIPOS_EM_USO.forEach((tipo) => {
    const campo = CONFIG_CAMPOS_EM_USO[tipo];
    const valores = Array.isArray(config[tipo]) ? config[tipo].slice() : [];
    const existentes = new Set(valores);
    const extras = [];

    servicos.forEach((servico) => {
      const valor = String(servico[campo] || '').trim();

      if (valor && !existentes.has(valor)) {
        existentes.add(valor);
        extras.push(valor);
      }
    });

    if (extras.length > 0) {
      config[tipo] = valores.concat(extras);
    }
  });

  return config;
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
    const emUso = [];

    CONFIG_TIPOS_EM_USO.forEach((tipo) => {
      const permitidos = new Set(normalizada[tipo]);
      const usados = new Set(
        servicos
          .map((servico) => servico[CONFIG_CAMPOS_EM_USO[tipo]])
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
    limparChecklistRemovida_(
      normalizada.checklist.map((item) => item.id)
    );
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
    validarOcUnica_(sheet, data.oc);

    const now = new Date().toISOString();
    const service = {
      id: Utilities.getUuid(),
      ...data,
      criadoEm: now,
      atualizadoEm: now,
    };
    const checklist = checklistPadrao_();

    sheet.appendRow(serviceToRow_(service));
    appendChecklistRows_(service.id, checklist);

    return {
      ...service,
      anexos: [],
      checklist,
      rejeicoes: [],
      comentarios: [],
    };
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

    validarOcUnica_(sheet, data.oc, serviceId);

    const existing = rowToService_(sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]);
    const updated = {
      id: serviceId,
      ...data,
      criadoEm: existing.criadoEm || new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return obterServicoComRelacionados_(updated);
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
    const relacionados = obterServicoComRelacionados_(existing);
    sheet.deleteRow(rowIndex);
    descartarAnexos_(relacionados);
    removerRelacionados_(serviceId);
    return { id: serviceId };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Importa serviços em massa. Quando a OC informada já existe, atualiza o
 * serviço correspondente; caso contrário, cria um novo. Linhas sem OC sempre
 * criam um novo serviço.
 *
 * @param {Object[]} linhas Dados dos serviços, uma linha por objeto.
 * @return {{ criados: number, atualizados: number, erros: Object[] }}
 */
function importarServicos(linhas) {
  if (!Array.isArray(linhas) || linhas.length === 0) {
    throw new Error('Nenhuma linha para importar.');
  }
  if (linhas.length > 1000) {
    throw new Error('Importe no máximo 1000 linhas por vez.');
  }

  const resultado = { criados: 0, atualizados: 0, erros: [] };
  const porOc = {};

  readServices_(getSheet_()).forEach((servico) => {
    const chave = normalizarChaveOc_(servico.oc);

    if (chave && !porOc[chave]) {
      porOc[chave] = servico.id;
    }
  });

  linhas.forEach((linha, index) => {
    const numeroLinha = index + 2;

    try {
      const original = linha && typeof linha === 'object' ? linha : {};
      const payload = Object.assign({}, original);
      const checklistImportado = normalizarChecklistImportado_(
        payload.checklist
      );
      const chave = normalizarChaveOc_(payload.oc);
      const alvoId = chave ? porOc[chave] : '';
      let servicoId = alvoId;

      delete payload.checklist;

      if (alvoId) {
        atualizarServico(alvoId, payload);
        resultado.atualizados += 1;
      } else {
        const criado = criarServico(payload);

        servicoId = criado.id;

        if (chave) {
          porOc[chave] = criado.id;
        }
        resultado.criados += 1;
      }

      aplicarChecklistImportado_(servicoId, checklistImportado);
    } catch (error) {
      resultado.erros.push({
        linha: numeroLinha,
        mensagem:
          error && error.message ? String(error.message) : String(error),
      });
    }
  });

  return resultado;
}

/**
 * Normaliza a OC para comparação (sem espaços nas pontas e maiúsculas).
 *
 * @param {*} value
 * @return {string}
 */
function normalizarChaveOc_(value) {
  return normalizeText_(value).toUpperCase();
}

/**
 * Normaliza a lista de conclusões do checklist vinda de uma importação.
 *
 * @param {*} itens
 * @return {Object[]}
 */
function normalizarChecklistImportado_(itens) {
  if (!Array.isArray(itens) || itens.length === 0) {
    return [];
  }

  return itens
    .map((item) => {
      const id = String((item && item.id) || '').trim().toUpperCase();
      const concluido = Boolean(item && item.concluido);

      return {
        id,
        concluido,
        concluidoEm: concluido
          ? normalizarConcluidoEm_(item.concluidoEm, '')
          : '',
      };
    })
    .filter((item) => item.id);
}

/**
 * Aplica as conclusões importadas diretamente na aba Checklist. A importação
 * representa dados já existentes, então não exige anexo nas tarefas que o
 * exigiriam pela interface.
 *
 * @param {string} servicoId
 * @param {Object[]} itens
 */
function aplicarChecklistImportado_(servicoId, itens) {
  if (!itens || itens.length === 0) {
    return;
  }

  appendChecklistRows_(servicoId, checklistPadrao_());

  const sheet = getAuxSheet_(CHECKLIST_SHEET_NAME, CHECKLIST_HEADERS);
  const tarefaColuna = CHECKLIST_HEADERS.indexOf('tarefa');
  const servicoColuna = CHECKLIST_HEADERS.indexOf('servicoId');

  itens.forEach((item) => {
    updateAuxRowWhere_(
      sheet,
      CHECKLIST_HEADERS,
      (row) =>
        String(row[servicoColuna] || '').trim() === servicoId &&
        String(row[tarefaColuna] || '').trim().toUpperCase() === item.id,
      { concluido: item.concluido, concluidoEm: item.concluidoEm }
    );
  });
}

/**
 * Anexa um arquivo a um serviço, salvando-o no Google Drive.
 *
 * @param {string} servicoId ID do serviço.
 * @param {string} tipo Tipo do anexo (TSSR, DOC-D, DWG, Nota Fiscal ou FAM).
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
    throw new Error(
      `Tipo de anexo inválido. Use ${ANEXO_TIPOS.join(', ')}.`
    );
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
    throw new Error('O arquivo excede o limite de 40 MB por anexo.');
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
      servicoId: serviceId,
      tipo: tipoAnexo,
      nome,
      url: file.getUrl(),
      tamanho: bytes.length,
      mimeType,
      criadoEm: new Date().toISOString(),
    };
    const anexosSheet = getAuxSheet_(ANEXOS_SHEET_NAME, ANEXOS_HEADERS);

    appendAuxRows_(
      anexosSheet,
      [ANEXOS_HEADERS.map((header) => anexo[header])]
    );

    const updated = {
      ...existing,
      atualizadoEm: new Date().toISOString(),
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return obterServicoComRelacionados_(updated);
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
    const anexosSheet = getAuxSheet_(ANEXOS_SHEET_NAME, ANEXOS_HEADERS);
    const idColuna = ANEXOS_HEADERS.indexOf('id');
    const servicoColuna = ANEXOS_HEADERS.indexOf('servicoId');
    const removido = deleteAuxRowsWhere_(
      anexosSheet,
      ANEXOS_HEADERS,
      (row) =>
        String(row[idColuna] || '').trim() === fileId &&
        String(row[servicoColuna] || '').trim() === serviceId
    );

    if (!removido) {
      throw new Error('Anexo não encontrado. Atualize a página e tente novamente.');
    }

    try {
      DriveApp.getFileById(fileId).setTrashed(true);
    } catch (error) {
      // O arquivo pode já ter sido removido do Drive; o vínculo é limpo mesmo assim.
    }

    const updated = {
      ...existing,
      atualizadoEm: new Date().toISOString(),
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return obterServicoComRelacionados_(updated);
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
 * @param {string} [concluidoEm] Data/hora ISO da conclusão (padrão: agora).
 * @return {Object} Serviço atualizado.
 */
function atualizarChecklist(servicoId, itemId, concluido, concluidoEm) {
  const serviceId = String(servicoId || '').trim();
  const tarefaId = String(itemId || '').trim().toUpperCase();
  const marcado = concluido === true || concluido === 'true';

  if (!serviceId) {
    throw new Error('Serviço não informado.');
  }

  const itemConfig = checklistItensConfig_().find(
    (item) => item.id === tarefaId
  );

  if (!itemConfig) {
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

    if (marcado && itemConfig.requerAnexo) {
      const anexos = lerAnexosPorServico_()[serviceId] || [];

      if (anexos.length === 0) {
        throw new Error(
          'Anexe um documento ao serviço antes de concluir esta tarefa do checklist.'
        );
      }
    }

    const agora = new Date().toISOString();
    const dataConclusao = marcado
      ? normalizarConcluidoEm_(concluidoEm, agora)
      : '';
    const checklistSheet = getAuxSheet_(
      CHECKLIST_SHEET_NAME,
      CHECKLIST_HEADERS
    );

    appendChecklistRows_(serviceId, checklistPadrao_());

    const tarefaColuna = CHECKLIST_HEADERS.indexOf('tarefa');
    const servicoColuna = CHECKLIST_HEADERS.indexOf('servicoId');
    const atualizado = updateAuxRowWhere_(
      checklistSheet,
      CHECKLIST_HEADERS,
      (row) =>
        String(row[servicoColuna] || '').trim() === serviceId &&
        String(row[tarefaColuna] || '').trim().toUpperCase() === tarefaId,
      {
        concluido: marcado,
        concluidoEm: dataConclusao,
      }
    );

    if (!atualizado) {
      throw new Error(
        'Tarefa de checklist não encontrada. Atualize a página e tente novamente.'
      );
    }

    const updated = {
      ...existing,
      atualizadoEm: agora,
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return obterServicoComRelacionados_(updated);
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
    const rejeicao = {
      id: Utilities.getUuid(),
      servicoId: serviceId,
      motivo,
      prazo,
      retornoCampo,
      status: 'Pendente',
      criadoEm: agora,
      resolvidoEm: '',
    };
    const rejeicoesSheet = getAuxSheet_(
      REJEICOES_SHEET_NAME,
      REJEICOES_HEADERS
    );

    appendAuxRows_(
      rejeicoesSheet,
      [REJEICOES_HEADERS.map((header) => rejeicao[header])]
    );

    const updated = {
      ...existing,
      atualizadoEm: agora,
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return obterServicoComRelacionados_(updated);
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
  return alterarRejeicao_(servicoId, rejeicaoId, {
    status: 'Resolvida',
    resolvidoEm: new Date().toISOString(),
  });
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
 * @param {Object|null} changes null para remover.
 * @return {Object}
 */
function alterarRejeicao_(servicoId, rejeicaoId, changes) {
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
    const rejeicoesSheet = getAuxSheet_(
      REJEICOES_SHEET_NAME,
      REJEICOES_HEADERS
    );
    const idColuna = REJEICOES_HEADERS.indexOf('id');
    const servicoColuna = REJEICOES_HEADERS.indexOf('servicoId');
    const corresponde = (row) =>
      String(row[idColuna] || '').trim() === itemId &&
      String(row[servicoColuna] || '').trim() === serviceId;
    let alterado = false;

    if (changes === null) {
      alterado = deleteAuxRowsWhere_(
        rejeicoesSheet,
        REJEICOES_HEADERS,
        corresponde
      );
    } else {
      alterado = updateAuxRowWhere_(
        rejeicoesSheet,
        REJEICOES_HEADERS,
        corresponde,
        changes
      );
    }

    if (!alterado) {
      throw new Error('Rejeição não encontrada. Atualize a página e tente novamente.');
    }

    const updated = {
      ...existing,
      atualizadoEm: new Date().toISOString(),
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return obterServicoComRelacionados_(updated);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Adiciona um comentário a um serviço.
 *
 * @param {string} servicoId
 * @param {{ texto: string }} payload
 * @return {Object} Serviço atualizado.
 */
function adicionarComentario(servicoId, payload) {
  const serviceId = String(servicoId || '').trim();

  if (!serviceId) {
    throw new Error('Serviço não informado.');
  }
  if (!payload || typeof payload !== 'object') {
    throw new Error('Comentário inválido.');
  }

  const texto = normalizeText_(payload.texto).slice(0, 1000);

  if (!texto) {
    throw new Error('Informe o comentário.');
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
    const comentario = {
      id: Utilities.getUuid(),
      servicoId: serviceId,
      texto,
      autorEmail: obterEmailUsuario_(),
      criadoEm: agora,
    };
    const comentariosSheet = getAuxSheet_(
      COMENTARIOS_SHEET_NAME,
      COMENTARIOS_HEADERS
    );

    appendAuxRows_(
      comentariosSheet,
      [COMENTARIOS_HEADERS.map((header) => comentario[header])]
    );

    const updated = {
      ...existing,
      atualizadoEm: agora,
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return obterServicoComRelacionados_(updated);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Remove um comentário de um serviço.
 *
 * @param {string} servicoId
 * @param {string} comentarioId
 * @return {Object} Serviço atualizado.
 */
function removerComentario(servicoId, comentarioId) {
  const serviceId = String(servicoId || '').trim();
  const itemId = String(comentarioId || '').trim();

  if (!serviceId) {
    throw new Error('Serviço não informado.');
  }
  if (!itemId) {
    throw new Error('Comentário não informado.');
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
    const comentariosSheet = getAuxSheet_(
      COMENTARIOS_SHEET_NAME,
      COMENTARIOS_HEADERS
    );
    const idColuna = COMENTARIOS_HEADERS.indexOf('id');
    const servicoColuna = COMENTARIOS_HEADERS.indexOf('servicoId');
    const removido = deleteAuxRowsWhere_(
      comentariosSheet,
      COMENTARIOS_HEADERS,
      (row) =>
        String(row[idColuna] || '').trim() === itemId &&
        String(row[servicoColuna] || '').trim() === serviceId
    );

    if (!removido) {
      throw new Error('Comentário não encontrado. Atualize a página e tente novamente.');
    }

    const updated = {
      ...existing,
      atualizadoEm: new Date().toISOString(),
    };

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setValues([serviceToRow_(updated)]);

    return obterServicoComRelacionados_(updated);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Retorna o e-mail do usuário que está executando o script.
 *
 * @return {string}
 */
function obterEmailUsuario_() {
  try {
    const email = Session.getActiveUser().getEmail();

    return String(email || '').trim();
  } catch (error) {
    return '';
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
 * Valida a data planejada de início no formato AAAA-MM-DD. Retorna string
 * vazia quando não informada.
 *
 * @param {*} value
 * @return {string}
 */
function normalizarDataPlanejada_(value) {
  const texto = normalizeText_(value);

  if (!texto) {
    return '';
  }

  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[ T].*)?$/.exec(texto);
  const br = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})(?:[ T].*)?$/.exec(texto);
  let dataTexto = '';

  if (iso) {
    dataTexto = `${iso[1]}-${iso[2]}-${iso[3]}`;
  } else if (br) {
    const ano = Number(br[3]) < 100 ? 2000 + Number(br[3]) : Number(br[3]);

    dataTexto = `${ano}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}`;
  }

  if (!dataTexto) {
    throw new Error(
      `Informe uma data planejada de início válida (recebido: "${texto}").`
    );
  }

  const [ano, mes, dia] = dataTexto.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));

  if (
    data.getUTCFullYear() !== ano ||
    data.getUTCMonth() !== mes - 1 ||
    data.getUTCDate() !== dia
  ) {
    throw new Error(
      `Informe uma data planejada de início válida (recebido: "${texto}").`
    );
  }

  return dataTexto;
}

/**
 * Normaliza a data de conclusão de uma tarefa do checklist. Aceita uma data
 * ISO completa ou AAAA-MM-DD; quando vazia usa o instante informado como padrão.
 *
 * @param {*} value
 * @param {string} padrao
 * @return {string}
 */
function normalizarConcluidoEm_(value, padrao) {
  const texto = normalizeText_(value);

  if (!texto) {
    return padrao;
  }

  const data = new Date(texto);

  if (Number.isNaN(data.getTime())) {
    throw new Error('Informe uma data de conclusão válida.');
  }

  return data.toISOString();
}

/**
 * Retorna o checklist padrão de um serviço.
 *
 * @return {Object[]}
 */
/**
 * @return {Object[]}
 */
function checklistItensConfig_() {
  const config = obterConfiguracoes();

  return Array.isArray(config.checklist) ? config.checklist : [];
}

function checklistPadrao_() {
  return checklistItensConfig_().map((item) => ({
    id: item.id,
    label: item.label,
    requerAnexo: Boolean(item.requerAnexo),
    slaDias: item.slaDias,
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
  return normalizarChecklistComItens_(checklistItensConfig_(), value);
}

/**
 * Versão que recebe a configuração das tarefas já carregada, evitando reler a
 * configuração para cada serviço ao listar o catálogo.
 *
 * @param {Object[]} itens
 * @param {*} value
 * @return {Object[]}
 */
function normalizarChecklistComItens_(itens, value) {
  const existentes = Array.isArray(value) ? value : [];
  const configurados = Array.isArray(itens) ? itens : [];

  return configurados.map((item) => {
    const encontrado = existentes.find(
      (atual) => atual && atual.id === item.id
    );

    return {
      id: item.id,
      label: item.label,
      requerAnexo: Boolean(item.requerAnexo),
      slaDias: item.slaDias,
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
  const pasta = buscarPastaAnexos_();

  if (pasta) {
    return pasta;
  }

  return DriveApp.createFolder(ANEXO_FOLDER_NAME);
}

/**
 * Localiza a pasta raiz de anexos, aceitando o nome antigo e renomeando-o
 * para o nome atual quando necessário.
 *
 * @return {GoogleAppsScript.Drive.Folder|null}
 */
function buscarPastaAnexos_() {
  const folders = DriveApp.getFoldersByName(ANEXO_FOLDER_NAME);

  if (folders.hasNext()) {
    return folders.next();
  }

  const legadas = DriveApp.getFoldersByName(ANEXO_FOLDER_NAME_LEGADO);

  if (legadas.hasNext()) {
    const pasta = legadas.next();

    pasta.setName(ANEXO_FOLDER_NAME);
    return pasta;
  }

  return null;
}

/**
 * Limpa um trecho usado no nome da pasta, removendo caracteres inválidos no
 * Drive e limitando o tamanho.
 *
 * @param {*} value
 * @param {number} maxLength
 * @return {string}
 */
function sanitizeFolderNamePart_(value, maxLength) {
  return String(value || '')
    .replace(/[\\/:*?"<>|]/g, '-')
    .trim()
    .slice(0, maxLength);
}

/**
 * Monta o nome da subpasta de anexos do serviço. O id fica no final, entre
 * colchetes, para que a pasta continue sendo encontrada após renomear. Quando
 * existem, o AFL Code e a OC também entram no nome para facilitar a
 * identificação no Drive.
 *
 * @param {Object} service
 * @return {string}
 */
function nomePastaAnexos_(service) {
  const nome = sanitizeFolderNamePart_(service.nome, 80) || 'Serviço';
  const identificadores = [
    sanitizeFolderNamePart_(service.aflCode, 60),
    sanitizeFolderNamePart_(service.oc, 60),
  ].filter(Boolean);

  return `${[nome, ...identificadores].join(' - ')} [${service.id}]`;
}

/**
 * Retorna (ou cria) a subpasta de anexos de um serviço. O ID do serviço é
 * mantido no nome para que a pasta continue sendo encontrada após renomear.
 * Pastas criadas antes do AFL Code e da OC entrarem no nome são renomeadas.
 *
 * @param {Object} service
 * @return {GoogleAppsScript.Drive.Folder}
 */
function getAnexosFolder_(service) {
  const root = getAnexosRootFolder_();
  const sufixo = `[${service.id}]`;
  const nome = nomePastaAnexos_(service);
  const folders = root.getFolders();

  while (folders.hasNext()) {
    const folder = folders.next();

    if (folder.getName().slice(-sufixo.length) === sufixo) {
      if (folder.getName() !== nome) {
        folder.setName(nome);
      }

      return folder;
    }
  }

  return root.createFolder(nome);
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
    const raiz = buscarPastaAnexos_();

    if (!raiz) {
      return;
    }

    const sufixo = `[${service.id}]`;
    const subpastas = raiz.getFolders();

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

  const spreadsheet = SpreadsheetApp.create('Rollout');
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
  migrarColunasJson_(sheet);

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
    'rom',
    'osFamEntrega',
    'osFamInstalacao',
    'osFamPanoramica',
    'siteId',
    'endId',
    'idDetentora',
    'timeAvaliacao',
    'dataInicioPlanejada',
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

  if (sheet.getMaxColumns() < CONFIG_HEADERS.length) {
    sheet.insertColumnsAfter(
      sheet.getMaxColumns(),
      CONFIG_HEADERS.length - sheet.getMaxColumns()
    );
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
  const config = {};
  const lastRow = sheet.getLastRow();
  let checklistInicializada = false;

  CONFIG_TIPOS.forEach((tipo) => {
    config[tipo] = [];
  });

  if (lastRow >= 2) {
    const rows = sheet
      .getRange(2, 1, lastRow - 1, CONFIG_HEADERS.length)
      .getValues();
    const agrupado = {};

    CONFIG_TIPOS.forEach((tipo) => {
      agrupado[tipo] = [];
    });

    rows.forEach((row) => {
      const tipo = String(row[0]).trim();
      const valor = String(row[1]).trim();
      const ordem = Number(row[2]) || 0;
      const requerAnexo = parseBoolean_(row[3]);
      const itemId = String(row[4] || '').trim();
      const slaDias = lerSlaDias_(row[5]);

      if (tipo === 'checklist') {
        checklistInicializada = true;
      }
      if (agrupado[tipo] && valor) {
        agrupado[tipo].push({ valor, ordem, requerAnexo, itemId, slaDias });
      }
    });

    CONFIG_TIPOS.forEach((tipo) => {
      const itens = agrupado[tipo].sort((a, b) => a.ordem - b.ordem);

      if (tipo === 'checklist') {
        const usados = [];

        config[tipo] = itens.map((item) => {
          const id = String(
            item.itemId || gerarIdChecklist_(item.valor, usados)
          ).toUpperCase();

          usados.push(id);
          return {
            id,
            label: item.valor,
            requerAnexo: item.requerAnexo,
            slaDias: item.slaDias,
          };
        });
      } else {
        config[tipo] = itens.map((item) => item.valor);
      }
    });
  }

  const padrao = configuracaoPadrao_();
  CONFIG_TIPOS.forEach((tipo) => {
    if (tipo === 'checklist') {
      if (!checklistInicializada) {
        config[tipo] = padrao[tipo];
      }
      return;
    }

    if (config[tipo].length === 0) {
      config[tipo] = padrao[tipo];
    }
  });

  return config;
}

/**
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {Object} config
 */
function escreverConfiguracoes_(sheet, config) {
  const rows = [];

  CONFIG_TIPOS.forEach((tipo) => {
    if (tipo === 'checklist') {
      if (config.checklist.length === 0) {
        rows.push([tipo, '', 0, '', '', '']);
      } else {
        config.checklist.forEach((item, index) => {
          rows.push([
            tipo,
            item.label,
            index + 1,
            Boolean(item.requerAnexo),
            item.id,
            item.slaDias,
          ]);
        });
      }
      return;
    }

    config[tipo].forEach((valor, index) => {
      rows.push([tipo, valor, index + 1, '', '', '']);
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
 * @return {Object}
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
    checklist: CHECKLIST_ITENS.map((item) => ({ ...item })),
  };
}

/**
 * @param {Object} config
 * @return {Object}
 */
function normalizarConfiguracoes_(config) {
  const normalizada = {};

  CONFIG_TIPOS.forEach((tipo) => {
    if (tipo === 'checklist') {
      normalizada[tipo] = normalizarChecklistConfig_(config && config[tipo]);
      return;
    }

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
 * Normaliza a configuração de tarefas do checklist.
 *
 * @param {*} value
 * @return {Object[]}
 */
function normalizarChecklistConfig_(value) {
  const itens = Array.isArray(value) ? value : [];
  const vistos = new Set();
  const usados = [];
  const resultado = [];

  itens.forEach((item) => {
    const objeto = item && typeof item === 'object';
    const label = String(
      objeto ? item.label || item.valor || '' : item || ''
    ).trim();

    if (!label) {
      return;
    }
    if (label.length > 80) {
      throw new Error(
        'As tarefas do checklist devem ter no máximo 80 caracteres.'
      );
    }

    const chave = label.toLocaleLowerCase('pt-BR');

    if (vistos.has(chave)) {
      throw new Error(
        `A tarefa "${label}" está duplicada em Checklist.`
      );
    }

    vistos.add(chave);

    let id = String(objeto && item.id ? item.id : '')
      .trim()
      .toUpperCase();

    if (!id) {
      id = gerarIdChecklist_(label, usados);
    }
    if (usados.indexOf(id) !== -1) {
      id = gerarIdChecklist_(label, usados);
    }

    usados.push(id);
    resultado.push({
      id,
      label,
      requerAnexo: Boolean(objeto && item.requerAnexo),
      slaDias: normalizarSlaDias_(objeto ? item.slaDias : 1),
    });
  });

  return resultado;
}

/**
 * Normaliza o SLA de uma tarefa do checklist em dias úteis.
 *
 * @param {*} value
 * @return {number}
 */
function normalizarSlaDias_(value) {
  if (value === '' || value === null || value === undefined) {
    return 1;
  }

  const numero = Number(value);

  if (!Number.isFinite(numero)) {
    throw new Error(
      'O SLA da tarefa deve ser um número inteiro de dias úteis.'
    );
  }

  const inteiro = Math.round(numero);

  if (inteiro < 1 || inteiro > 365) {
    throw new Error(
      'O SLA da tarefa deve ficar entre 1 e 365 dias úteis.'
    );
  }

  return inteiro;
}

/**
 * Lê o SLA da planilha sem interromper o carregamento em caso de valor
 * inválido. Valores ausentes ou incorretos assumem 1 dia útil.
 *
 * @param {*} value
 * @return {number}
 */
function lerSlaDias_(value) {
  try {
    return normalizarSlaDias_(value);
  } catch (error) {
    return 1;
  }
}

/**
 * Gera um identificador estável para uma tarefa do checklist.
 *
 * @param {string} label
 * @param {string[]} usados
 * @return {string}
 */
function gerarIdChecklist_(label, usados) {
  const base =
    String(label || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'TAREFA';
  let id = base;
  let contador = 1;

  while (usados.indexOf(id) !== -1) {
    contador += 1;
    id = `${base}_${contador}`;
  }

  return id;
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
    checklist: 'Checklist',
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
 * Garante que a OC informada não esteja em uso por outro serviço. A comparação
 * ignora maiúsculas/minúsculas e espaços nas pontas; OC vazia é permitida em
 * mais de um serviço.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {string} oc
 * @param {string} [ignorarId] Serviço que pode manter a própria OC.
 */
function validarOcUnica_(sheet, oc, ignorarId) {
  const chave = normalizeText_(oc).toUpperCase();

  if (!chave) {
    return;
  }

  const lastRow = sheet.getLastRow();

  if (lastRow < 2) {
    return;
  }

  const ocIndex = HEADERS.indexOf('oc');
  const idIndex = HEADERS.indexOf('id');
  const rows = sheet
    .getRange(2, 1, lastRow - 1, HEADERS.length)
    .getValues();
  const conflito = rows.find((row) => {
    const id = String(row[idIndex] || '').trim();

    if (ignorarId && id === ignorarId) {
      return false;
    }

    return String(row[ocIndex] || '').trim().toUpperCase() === chave;
  });

  if (conflito) {
    throw new Error('Já existe um serviço com esta OC.');
  }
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
 * Serializa um serviço para uma linha da planilha. Anexos são gravados como
 * JSON na coluna correspondente.
 *
 * @param {Object} service
 * @return {Array}
 */
function serviceToRow_(service) {
  return HEADERS.map((header) => {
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
/* Abas relacionadas                                                          */
/* -------------------------------------------------------------------------- */

/**
 * Retorna (ou cria) uma aba auxiliar com o cabeçalho informado.
 *
 * @param {string} name
 * @param {string[]} headers
 * @return {GoogleAppsScript.Spreadsheet.Sheet}
 */
function getAuxSheet_(name, headers) {
  const spreadsheet = getSpreadsheet_();
  let sheet = spreadsheet.getSheetByName(name);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(name);
  }

  if (sheet.getMaxColumns() < headers.length) {
    sheet.insertColumnsAfter(
      sheet.getMaxColumns(),
      headers.length - sheet.getMaxColumns()
    );
  }

  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  const atuais = headerRange
    .getValues()[0]
    .map((value) => String(value).trim());

  if (atuais.join('|') !== headers.join('|')) {
    headerRange.setValues([headers]);
    headerRange.setFontWeight('bold');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

/**
 * Lê as linhas de uma aba auxiliar como objetos.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {string[]} headers
 * @return {Object[]}
 */
function lerAuxRows_(sheet, headers) {
  const lastRow = sheet.getLastRow();

  if (lastRow < 2) {
    return [];
  }

  return sheet
    .getRange(2, 1, lastRow - 1, headers.length)
    .getValues()
    .map((row) => {
      const item = {};

      headers.forEach((header, index) => {
        item[header] = stringifyCell_(row[index]);
      });

      return item;
    });
}

/**
 * Acrescenta linhas a uma aba auxiliar.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {Array[]} rows
 */
function appendAuxRows_(sheet, rows) {
  if (!rows || rows.length === 0) {
    return;
  }

  sheet
    .getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length)
    .setValues(rows);
}

/**
 * Atualiza a primeira linha de uma aba auxiliar que satisfaça o predicado.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {string[]} headers
 * @param {Function} predicate
 * @param {Object} changes
 * @return {boolean}
 */
function updateAuxRowWhere_(sheet, headers, predicate, changes) {
  const lastRow = sheet.getLastRow();

  if (lastRow < 2) {
    return false;
  }

  const values = sheet
    .getRange(2, 1, lastRow - 1, headers.length)
    .getValues();
  const index = values.findIndex(predicate);

  if (index === -1) {
    return false;
  }

  const row = values[index].slice();

  Object.keys(changes).forEach((header) => {
    const coluna = headers.indexOf(header);

    if (coluna !== -1) {
      row[coluna] = changes[header];
    }
  });

  sheet
    .getRange(index + 2, 1, 1, headers.length)
    .setValues([row]);

  return true;
}

/**
 * Remove as linhas de uma aba auxiliar que satisfaçam o predicado.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {string[]} headers
 * @param {Function} predicate
 * @return {boolean}
 */
function deleteAuxRowsWhere_(sheet, headers, predicate) {
  const lastRow = sheet.getLastRow();

  if (lastRow < 2) {
    return false;
  }

  const values = sheet
    .getRange(2, 1, lastRow - 1, headers.length)
    .getValues();
  const restantes = values.filter((row) => !predicate(row));

  if (restantes.length === values.length) {
    return false;
  }

  sheet.getRange(2, 1, lastRow - 1, headers.length).clearContent();

  if (restantes.length > 0) {
    sheet
      .getRange(2, 1, restantes.length, headers.length)
      .setValues(restantes);
  }

  return true;
}

/**
 * @param {*} value
 * @return {boolean}
 */
function parseBoolean_(value) {
  return (
    value === true ||
    value === 'true' ||
    value === 'TRUE' ||
    value === 1 ||
    value === '1'
  );
}

/**
 * Grava as tarefas padrão do checklist de um serviço.
 *
 * @param {string} servicoId
 * @param {Object[]} checklist
 */
function appendChecklistRows_(servicoId, checklist) {
  const sheet = getAuxSheet_(CHECKLIST_SHEET_NAME, CHECKLIST_HEADERS);
  const servico = String(servicoId || '').trim();
  const existentes = lerAuxRows_(sheet, CHECKLIST_HEADERS)
    .filter((row) => row.servicoId === servico)
    .map((row) => String(row.tarefa || '').toUpperCase());
  const rows = checklist
    .filter((item) => !existentes.includes(item.id))
    .map((item) => [
      servico,
      item.id,
      Boolean(item.concluido),
      item.concluidoEm || '',
    ]);

  appendAuxRows_(sheet, rows);
}

/**
 * Remove todas as linhas relacionadas a um serviço.
 *
 * @param {string} servicoId
 */
function removerRelacionados_(servicoId) {
  deleteAuxRowsByService_(ANEXOS_SHEET_NAME, ANEXOS_HEADERS, servicoId);
  deleteAuxRowsByService_(CHECKLIST_SHEET_NAME, CHECKLIST_HEADERS, servicoId);
  deleteAuxRowsByService_(REJEICOES_SHEET_NAME, REJEICOES_HEADERS, servicoId);
  deleteAuxRowsByService_(
    COMENTARIOS_SHEET_NAME,
    COMENTARIOS_HEADERS,
    servicoId
  );
}

/**
 * @param {string} name
 * @param {string[]} headers
 * @param {string} servicoId
 */
function deleteAuxRowsByService_(name, headers, servicoId) {
  const sheet = getAuxSheet_(name, headers);
  const lastRow = sheet.getLastRow();

  if (lastRow < 2) {
    return;
  }

  const coluna = headers.indexOf('servicoId');
  const values = sheet
    .getRange(2, 1, lastRow - 1, headers.length)
    .getValues();
  const restantes = values.filter(
    (row) => String(row[coluna] || '').trim() !== servicoId
  );

  sheet.getRange(2, 1, lastRow - 1, headers.length).clearContent();

  if (restantes.length > 0) {
    sheet
      .getRange(2, 1, restantes.length, headers.length)
      .setValues(restantes);
  }
}

/**
 * Remove linhas de checklist de tarefas que não existem mais na configuração.
 *
 * @param {string[]} ids
 */
function limparChecklistRemovida_(ids) {
  const permitidos = new Set(
    (ids || []).map((id) => String(id || '').toUpperCase())
  );
  const sheet = getAuxSheet_(CHECKLIST_SHEET_NAME, CHECKLIST_HEADERS);
  const coluna = CHECKLIST_HEADERS.indexOf('tarefa');

  deleteAuxRowsWhere_(
    sheet,
    CHECKLIST_HEADERS,
    (row) =>
      !permitidos.has(String(row[coluna] || '').trim().toUpperCase())
  );
}

/**
 * @return {Object<string, Object[]>}
 */
function lerChecklistPorServico_() {
  const sheet = getAuxSheet_(CHECKLIST_SHEET_NAME, CHECKLIST_HEADERS);
  const map = {};

  lerAuxRows_(sheet, CHECKLIST_HEADERS).forEach((row) => {
    const servicoId = row.servicoId;

    if (!servicoId) {
      return;
    }
    if (!map[servicoId]) {
      map[servicoId] = [];
    }
    map[servicoId].push({
      id: String(row.tarefa || '').toUpperCase(),
      concluido: parseBoolean_(row.concluido),
      concluidoEm: row.concluidoEm || '',
    });
  });

  return map;
}

/**
 * @return {Object<string, Object[]>}
 */
function lerRejeicoesPorServico_() {
  const sheet = getAuxSheet_(REJEICOES_SHEET_NAME, REJEICOES_HEADERS);
  const map = {};

  lerAuxRows_(sheet, REJEICOES_HEADERS).forEach((row) => {
    const servicoId = row.servicoId;

    if (!servicoId) {
      return;
    }
    if (!map[servicoId]) {
      map[servicoId] = [];
    }
    map[servicoId].push({
      id: row.id,
      motivo: row.motivo,
      prazo: row.prazo,
      retornoCampo: parseBoolean_(row.retornoCampo),
      status: row.status === 'Resolvida' ? 'Resolvida' : 'Pendente',
      criadoEm: row.criadoEm,
      resolvidoEm: row.resolvidoEm,
    });
  });

  return map;
}

/**
 * @return {Object<string, Object[]>}
 */
function lerAnexosPorServico_() {
  const sheet = getAuxSheet_(ANEXOS_SHEET_NAME, ANEXOS_HEADERS);
  const map = {};

  lerAuxRows_(sheet, ANEXOS_HEADERS).forEach((row) => {
    const servicoId = row.servicoId;

    if (!servicoId) {
      return;
    }
    if (!map[servicoId]) {
      map[servicoId] = [];
    }
    map[servicoId].push({
      id: row.id,
      tipo: row.tipo,
      nome: row.nome,
      url: row.url,
      tamanho: Number(row.tamanho) || 0,
      mimeType: row.mimeType,
      criadoEm: row.criadoEm,
    });
  });

  return map;
}

/**
 * @return {Object<string, Object[]>}
 */
function lerComentariosPorServico_() {
  const sheet = getAuxSheet_(COMENTARIOS_SHEET_NAME, COMENTARIOS_HEADERS);
  const map = {};

  lerAuxRows_(sheet, COMENTARIOS_HEADERS).forEach((row) => {
    const servicoId = row.servicoId;

    if (!servicoId) {
      return;
    }
    if (!map[servicoId]) {
      map[servicoId] = [];
    }
    map[servicoId].push({
      id: row.id,
      texto: row.texto,
      autorEmail: row.autorEmail || '',
      criadoEm: row.criadoEm,
    });
  });

  return map;
}

/**
 * Acrescenta apenas o checklist às linhas de serviços. É usado na listagem
 * para o progresso da tabela, sem ler as abas de anexos, rejeições e
 * comentários.
 *
 * @param {Object[]} servicos
 * @return {Object[]}
 */
function anexarChecklist_(servicos) {
  const checklists = lerChecklistPorServico_();
  const itens = checklistItensConfig_();

  return servicos.map((servico) => ({
    ...servico,
    checklist: normalizarChecklistComItens_(
      itens,
      checklists[servico.id] || []
    ),
  }));
}

/**
 * Acrescenta anexos, checklist, rejeições e comentários às linhas de serviços.
 *
 * @param {Object[]} servicos
 * @return {Object[]}
 */
function anexarRelacionados_(servicos) {
  const anexos = lerAnexosPorServico_();
  const checklists = lerChecklistPorServico_();
  const rejeicoes = lerRejeicoesPorServico_();
  const comentarios = lerComentariosPorServico_();
  const itens = checklistItensConfig_();

  return servicos.map((servico) => ({
    ...servico,
    anexos: anexos[servico.id] || [],
    checklist: normalizarChecklistComItens_(
      itens,
      checklists[servico.id] || []
    ),
    rejeicoes: rejeicoes[servico.id] || [],
    comentarios: comentarios[servico.id] || [],
  }));
}

/**
 * @param {Object} servico
 * @return {Object}
 */
function obterServicoComRelacionados_(servico) {
  return anexarRelacionados_([servico])[0];
}

/**
 * Migra as antigas colunas JSON da aba Servicos para as abas relacionadas.
 * Executa apenas quando as colunas legadas ainda existem.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 */
function migrarColunasJson_(sheet) {
  const lastColumn = sheet.getLastColumn();

  if (lastColumn < 1) {
    return;
  }

  const headers = sheet
    .getRange(1, 1, 1, lastColumn)
    .getValues()[0]
    .map((value) => String(value).trim());
  const legadas = ['anexos', 'checklist', 'rejeicoes'].filter(
    (name) => headers.indexOf(name) !== -1
  );

  if (legadas.length === 0) {
    return;
  }

  const idIndex = headers.indexOf('id');
  const lastRow = sheet.getLastRow();
  const anexos = [];
  const checklists = [];
  const rejeicoes = [];

  if (idIndex !== -1 && lastRow >= 2) {
    const values = sheet
      .getRange(2, 1, lastRow - 1, lastColumn)
      .getValues();

    values.forEach((row) => {
      const servicoId = String(row[idIndex] || '').trim();

      if (!servicoId) {
        return;
      }

      if (headers.indexOf('anexos') !== -1) {
        parseAnexos_(row[headers.indexOf('anexos')]).forEach((anexo) => {
          anexos.push([
            anexo.id,
            servicoId,
            anexo.tipo,
            anexo.nome,
            anexo.url,
            anexo.tamanho,
            anexo.mimeType,
            anexo.criadoEm,
          ]);
        });
      }

      if (headers.indexOf('checklist') !== -1) {
        parseChecklist_(row[headers.indexOf('checklist')]).forEach((item) => {
          checklists.push([
            servicoId,
            item.id,
            Boolean(item.concluido),
            item.concluidoEm || '',
          ]);
        });
      }

      if (headers.indexOf('rejeicoes') !== -1) {
        parseRejeicoes_(row[headers.indexOf('rejeicoes')]).forEach(
          (rejeicao) => {
            rejeicoes.push([
              rejeicao.id,
              servicoId,
              rejeicao.motivo,
              rejeicao.prazo,
              Boolean(rejeicao.retornoCampo),
              rejeicao.status,
              rejeicao.criadoEm,
              rejeicao.resolvidoEm,
            ]);
          }
        );
      }
    });
  }

  appendAuxRows_(
    getAuxSheet_(ANEXOS_SHEET_NAME, ANEXOS_HEADERS),
    anexos
  );
  appendAuxRows_(
    getAuxSheet_(CHECKLIST_SHEET_NAME, CHECKLIST_HEADERS),
    checklists
  );
  appendAuxRows_(
    getAuxSheet_(REJEICOES_SHEET_NAME, REJEICOES_HEADERS),
    rejeicoes
  );

  legadas
    .map((name) => headers.indexOf(name) + 1)
    .sort((a, b) => b - a)
    .forEach((coluna) => sheet.deleteColumn(coluna));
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
  const rom = normalizeText_(payload.rom).slice(0, 80);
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
  const timeAvaliacao = normalizeText_(payload.timeAvaliacao).toUpperCase();
  const dataInicioPlanejada = normalizarDataPlanejada_(
    payload.dataInicioPlanejada
  );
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
  if (timeAvaliacao && !TIMES_AVALIACAO.includes(timeAvaliacao)) {
    throw new Error('Selecione um time de avaliação válido (DEC ou AFL).');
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
    rom,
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
    timeAvaliacao,
    dataInicioPlanejada,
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
