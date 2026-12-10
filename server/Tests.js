/**
 * Ambiente de teste do backend.
 *
 * As funções deste arquivo operam em uma planilha separada, identificada por
 * GESTAO_SERVICOS_TEST_SPREADSHEET_ID. A planilha de produção nunca é usada
 * enquanto os testes estão em execução.
 *
 * Uso no editor do Apps Script:
 *   1. Executar configurarAmbienteTeste()
 *   2. Executar executarTestesBackend()
 *   3. Opcionalmente executar limparAmbienteTeste()
 */

const TEST_SPREADSHEET_NAME = 'Gestão de Serviços — TESTE';

/**
 * Cria (ou reutiliza) a planilha de teste e limpa os dados de teste.
 *
 * @return {{ criado: boolean, id: string, nome: string, url: string, servicos: number }}
 */
function configurarAmbienteTeste() {
  const properties = PropertiesService.getScriptProperties();
  const candidates = [
    properties.getProperty(PROP_TEST_SPREADSHEET_ID),
    getFallbackTestSpreadsheetId_(),
  ].filter(Boolean);

  let spreadsheet = null;
  let criado = false;

  for (let index = 0; index < candidates.length && !spreadsheet; index += 1) {
    try {
      spreadsheet = SpreadsheetApp.openById(candidates[index]);
    } catch (error) {
      // Tenta o próximo candidato (propriedade ou ID padrão do ambiente).
    }
  }

  if (!spreadsheet) {
    properties.deleteProperty(PROP_TEST_SPREADSHEET_ID);
    spreadsheet = SpreadsheetApp.create(TEST_SPREADSHEET_NAME);

    const sheets = spreadsheet.getSheets();
    if (sheets.length > 0) {
      sheets[0].setName(SHEET_NAME);
    }

    criado = true;
  }

  properties.setProperty(PROP_TEST_SPREADSHEET_ID, spreadsheet.getId());

  const sheet = garantirAbaTeste_(spreadsheet);
  limparDadosTeste_(sheet);

  const resultado = {
    criado,
    id: spreadsheet.getId(),
    nome: spreadsheet.getName(),
    url: spreadsheet.getUrl(),
    servicos: readServices_(sheet).length,
  };

  Logger.log(
    'Ambiente de teste pronto (%s): %s',
    criado ? 'criado' : 'reutilizado',
    resultado.url
  );

  return resultado;
}

/**
 * Limpa os serviços da planilha de teste sem apagar a planilha.
 *
 * @return {{ id: string, url: string, removidos: number }}
 */
function limparAmbienteTeste() {
  const spreadsheet = getTestSpreadsheet_();
  const sheet = garantirAbaTeste_(spreadsheet);
  const removidos = Math.max(0, sheet.getLastRow() - 1);

  limparDadosTeste_(sheet);
  Logger.log('Ambiente de teste limpo. Registros removidos: %s', removidos);

  return {
    id: spreadsheet.getId(),
    url: spreadsheet.getUrl(),
    removidos,
  };
}

/**
 * Informa se o ambiente de teste já está configurado.
 *
 * @return {{ configurado: boolean, id?: string, nome?: string, url?: string, servicos?: number }}
 */
function obterStatusAmbienteTeste() {
  const id = getTestSpreadsheetIdConfigurado_();

  if (!id) {
    return { configurado: false };
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(id);
    const sheet = spreadsheet.getSheetByName(SHEET_NAME);

    return {
      configurado: true,
      id,
      nome: spreadsheet.getName(),
      url: spreadsheet.getUrl(),
      servicos: sheet ? readServices_(sheet).length : 0,
    };
  } catch (error) {
    return { configurado: false };
  }
}

/**
 * Executa a suíte de testes de integração do backend contra a planilha de
 * teste. Lança um erro ao final caso exista alguma falha.
 *
 * @return {{ total: number, sucesso: number, falhas: number, resultados: Object[] }}
 */
function executarTestesBackend() {
  const anterior = testSpreadsheetIdOverride_;
  const propriedadeProducaoAntes = PropertiesService.getScriptProperties().getProperty(
    PROP_SPREADSHEET_ID
  );
  const ambiente = configurarAmbienteTeste();
  const resultados = [];

  testSpreadsheetIdOverride_ = ambiente.id;

  /**
   * @param {string} nome
   * @param {Function} testFn
   */
  const teste = (nome, testFn) => {
    try {
      limparDadosTeste_(getSheet_());
      testFn();
      resultados.push({ nome, ok: true, erro: '' });
    } catch (error) {
      resultados.push({
        nome,
        ok: false,
        erro: error && error.message ? error.message : String(error),
      });
    }
  };

  try {
    if (getSpreadsheet_().getId() !== ambiente.id) {
      throw new Error(
        'Não foi possível ativar o modo de teste. A planilha de produção não foi alterada.'
      );
    }

    escreverConfiguracoes_(getConfigSheet_(), configuracaoPadrao_());

    teste('lista vazia retorna um array vazio', () => {
      const servicos = listarServicos();
      assertTrue_(Array.isArray(servicos), 'listarServicos deve retornar um array.');
      assertEqual_(servicos.length, 0, 'A planilha de teste deveria estar vazia.');
    });

    teste('cria um serviço com id e timestamps', () => {
      const criado = criarServico(payloadTeste_());

      assertTrue_(Boolean(criado.id), 'O serviço criado deve ter id.');
      assertEqual_(criado.nome, 'Serviço de Teste', 'Nome incorreto.');
      assertEqual_(criado.status, 'Ativo', 'Status incorreto.');
      assertEqual_(criado.timeAvaliacao, 'DEC', 'Time de avaliação incorreto.');
      assertEqual_(
        criado.dataInicioPlanejada,
        '2026-12-07',
        'Data planejada de início incorreta.'
      );
      assertTrue_(isIsoDate_(criado.criadoEm), 'criadoEm deve ser ISO 8601.');
      assertTrue_(isIsoDate_(criado.atualizadoEm), 'atualizadoEm deve ser ISO 8601.');

      const servicos = listarServicos();
      assertEqual_(servicos.length, 1, 'O serviço criado não foi listado.');
      assertEqual_(servicos[0].id, criado.id, 'IDs diferentes entre criação e listagem.');
    });

    teste('persiste os identificadores operacionais', () => {
      const criado = criarServico(
        payloadTeste_({
          aflCode: ' AFL-001 ',
          oc: 'OC-2026-001',
          rom: ' ROM-001 ',
          osFamEntrega: 'OS-ENT-001',
          osFamInstalacao: 'OS-INST-001',
          osFamPanoramica: 'OS-PAN-001',
        })
      );

      assertEqual_(criado.aflCode, 'AFL-001', 'AFL Code incorreto.');
      assertEqual_(criado.oc, 'OC-2026-001', 'OC incorreta.');
      assertEqual_(criado.rom, 'ROM-001', 'ROM incorreta.');
      assertEqual_(criado.osFamEntrega, 'OS-ENT-001', 'OS FAM Entrega incorreta.');
      assertEqual_(
        criado.osFamInstalacao,
        'OS-INST-001',
        'OS FAM Instalação incorreta.'
      );
      assertEqual_(
        criado.osFamPanoramica,
        'OS-PAN-001',
        'OS FAM Panorâmica incorreta.'
      );

      const salvo = listarServicos().find((servico) => servico.id === criado.id);
      assertTrue_(Boolean(salvo), 'O serviço com identificadores não foi listado.');
      assertEqual_(salvo.aflCode, 'AFL-001', 'AFL Code não foi persistido.');
      assertEqual_(salvo.oc, 'OC-2026-001', 'OC não foi persistida.');
      assertEqual_(salvo.rom, 'ROM-001', 'ROM não foi persistida.');
      assertEqual_(salvo.osFamEntrega, 'OS-ENT-001', 'OS FAM Entrega não foi persistida.');
      assertEqual_(
        salvo.osFamInstalacao,
        'OS-INST-001',
        'OS FAM Instalação não foi persistida.'
      );
      assertEqual_(
        salvo.osFamPanoramica,
        'OS-PAN-001',
        'OS FAM Panorâmica não foi persistida.'
      );
    });

    teste('rejeita OC duplicada', () => {
      criarServico(payloadTeste_({ oc: 'OC-UNICA' }));

      assertThrows_(
        () =>
          criarServico(
            payloadTeste_({ nome: 'Outro serviço', oc: ' oc-unica ' })
          ),
        'OC',
        'A OC duplicada deveria ser rejeitada.'
      );
    });

    teste('persiste os responsáveis técnico e analista', () => {
      const criado = criarServico(
        payloadTeste_({
          responsavelTecnico: '  Técnico QA  ',
          responsavelAnalista: '  Analista QA  ',
        })
      );

      assertEqual_(
        criado.responsavelTecnico,
        'Técnico QA',
        'Responsável técnico incorreto.'
      );
      assertEqual_(
        criado.responsavelAnalista,
        'Analista QA',
        'Responsável analista incorreto.'
      );

      const salvo = listarServicos().find((servico) => servico.id === criado.id);
      assertTrue_(Boolean(salvo), 'O serviço com responsáveis não foi listado.');
      assertEqual_(
        salvo.responsavelTecnico,
        'Técnico QA',
        'Responsável técnico não foi persistido.'
      );
      assertEqual_(
        salvo.responsavelAnalista,
        'Analista QA',
        'Responsável analista não foi persistido.'
      );
    });

    teste('persiste Site Id, End Id, ID Detentora e Detentora', () => {
      const criado = criarServico(
        payloadTeste_({
          siteId: '  SITE-001  ',
          endId: '  END-001  ',
          idDetentora: '  DET-001  ',
          detentora: '  Detentora QA  ',
        })
      );

      assertEqual_(criado.siteId, 'SITE-001', 'Site Id incorreto.');
      assertEqual_(criado.endId, 'END-001', 'End Id incorreto.');
      assertEqual_(criado.idDetentora, 'DET-001', 'ID Detentora incorreto.');
      assertEqual_(criado.detentora, 'Detentora QA', 'Detentora incorreta.');

      const salvo = listarServicos().find((servico) => servico.id === criado.id);
      assertTrue_(Boolean(salvo), 'O serviço com site/detentora não foi listado.');
      assertEqual_(salvo.siteId, 'SITE-001', 'Site Id não foi persistido.');
      assertEqual_(salvo.endId, 'END-001', 'End Id não foi persistido.');
      assertEqual_(
        salvo.idDetentora,
        'DET-001',
        'ID Detentora não foi persistido.'
      );
      assertEqual_(salvo.detentora, 'Detentora QA', 'Detentora não foi persistida.');
    });

    teste('persiste as coordenadas do site normalizadas', () => {
      const criado = criarServico(
        payloadTeste_({
          latitude: ' -23,5505 ',
          longitude: ' -46.6333 ',
        })
      );

      assertEqual_(criado.latitude, '-23.5505', 'Latitude incorreta.');
      assertEqual_(criado.longitude, '-46.6333', 'Longitude incorreta.');

      const salvo = listarServicos().find((servico) => servico.id === criado.id);
      assertTrue_(Boolean(salvo), 'O serviço com coordenadas não foi listado.');
      assertEqual_(salvo.latitude, '-23.5505', 'Latitude não foi persistida.');
      assertEqual_(salvo.longitude, '-46.6333', 'Longitude não foi persistida.');

      const emGraus = criarServico(
        payloadTeste_({
          nome: 'Serviço em graus',
          oc: 'OC-GRAUS',
          latitude: '23°33\'01.8"S',
          longitude: '46°38\'00"W',
        })
      );

      assertEqual_(
        emGraus.latitude,
        '-23.5505',
        'Latitude em graus foi convertida incorretamente.'
      );
      assertEqual_(
        emGraus.longitude,
        '-46.63333333',
        'Longitude em graus foi convertida incorretamente.'
      );
    });

    teste('cria o checklist padrão e persiste as marcações', () => {
      const criado = criarServico(payloadTeste_());

      assertEqual_(criado.checklist.length, 3, 'O checklist deve ter três tarefas.');
      assertEqual_(criado.checklist[0].id, 'MOS', 'Primeira tarefa incorreta.');
      assertEqual_(
        criado.checklist[1].id,
        'INSTALACAO',
        'Segunda tarefa incorreta.'
      );
      assertEqual_(criado.checklist[2].id, 'RFA', 'Terceira tarefa incorreta.');
      assertEqual_(
        criado.checklist[0].concluido,
        false,
        'A tarefa MOS deveria começar pendente.'
      );

      const comMos = atualizarChecklist(
        criado.id,
        'MOS',
        true,
        '2026-12-01T12:00:00.000Z'
      );

      assertEqual_(comMos.checklist[0].concluido, true, 'MOS não foi marcada.');
      assertEqual_(
        comMos.checklist[0].concluidoEm,
        '2026-12-01T12:00:00.000Z',
        'A data de conclusão informada não foi usada.'
      );

      const salvo = listarServicos().find((servico) => servico.id === criado.id);
      assertEqual_(
        salvo.checklist[0].concluido,
        true,
        'A marcação do checklist não foi persistida.'
      );

      const semMos = atualizarChecklist(criado.id, 'MOS', false);
      assertEqual_(
        semMos.checklist[0].concluido,
        false,
        'MOS não foi desmarcada.'
      );
      assertEqual_(
        semMos.checklist[0].concluidoEm,
        '',
        'A data deveria ser limpa ao desmarcar.'
      );
    });

    teste('rejeita tarefa de checklist inválida', () => {
      const criado = criarServico(payloadTeste_());

      assertThrows_(
        () => atualizarChecklist(criado.id, 'ENTREGA', true),
        'Tarefa de checklist',
        'Uma tarefa inexistente deveria falhar.'
      );
    });

    teste('registra, resolve e remove rejeições', () => {
      const criado = criarServico(payloadTeste_());

      assertEqual_(criado.rejeicoes.length, 0, 'O serviço deve começar sem rejeições.');

      const comRejeicao = adicionarRejeicao(criado.id, {
        motivo: '  Documentação pendente  ',
        prazo: '2026-12-20',
        retornoCampo: true,
      });

      assertEqual_(
        comRejeicao.rejeicoes.length,
        1,
        'A rejeição não foi adicionada.'
      );
      assertEqual_(
        comRejeicao.rejeicoes[0].motivo,
        'Documentação pendente',
        'O motivo não foi normalizado.'
      );
      assertEqual_(
        comRejeicao.rejeicoes[0].prazo,
        '2026-12-20',
        'O prazo não foi persistido.'
      );
      assertEqual_(
        comRejeicao.rejeicoes[0].retornoCampo,
        true,
        'O retorno a campo não foi persistido.'
      );
      assertEqual_(
        comRejeicao.rejeicoes[0].status,
        'Pendente',
        'O status inicial deve ser Pendente.'
      );

      const resolvido = resolverRejeicao(
        criado.id,
        comRejeicao.rejeicoes[0].id
      );

      assertEqual_(
        resolvido.rejeicoes[0].status,
        'Resolvida',
        'A rejeição não foi resolvida.'
      );
      assertTrue_(
        Boolean(resolvido.rejeicoes[0].resolvidoEm),
        'A data de resolução deveria ser preenchida.'
      );

      const removido = removerRejeicao(
        criado.id,
        comRejeicao.rejeicoes[0].id
      );

      assertEqual_(
        removido.rejeicoes.length,
        0,
        'A rejeição não foi removida.'
      );

      assertThrows_(
        () =>
          adicionarRejeicao(criado.id, {
            motivo: 'Sem prazo',
            prazo: '',
          }),
        'prazo de resolução',
        'Uma rejeição sem prazo deveria falhar.'
      );
    });

    teste('rejeita nome vazio', () => {
      assertThrows_(
        () => criarServico(payloadTeste_({ nome: '   ' })),
        'nome do serviço',
        'A validação de nome deveria falhar.'
      );
    });

    teste('rejeita categoria inválida', () => {
      assertThrows_(
        () => criarServico(payloadTeste_({ categoria: 'Categoria inexistente' })),
        'categoria',
        'A validação de categoria deveria falhar.'
      );
    });

    teste('ordena a listagem por nome', () => {
      criarServico(payloadTeste_({ nome: 'Zeta Serviço', oc: 'OC-ZETA' }));
      criarServico(payloadTeste_({ nome: 'Alfa Serviço', oc: 'OC-ALFA' }));

      const servicos = listarServicos();
      assertEqual_(servicos.length, 2, 'Deveriam existir dois serviços.');
      assertEqual_(servicos[0].nome, 'Alfa Serviço', 'A lista não está ordenada.');
    });

    teste('atualiza um serviço preservando criadoEm', () => {
      const criado = criarServico(payloadTeste_());
      const atualizado = atualizarServico(
        criado.id,
        payloadTeste_({
          nome: 'Serviço Atualizado',
          status: 'Em manutenção',
          criticidade: 'Alta',
        })
      );

      assertEqual_(atualizado.id, criado.id, 'O id não deveria mudar.');
      assertEqual_(atualizado.nome, 'Serviço Atualizado', 'O nome não foi atualizado.');
      assertEqual_(atualizado.status, 'Em manutenção', 'O status não foi atualizado.');
      assertEqual_(
        atualizado.criadoEm,
        criado.criadoEm,
        'criadoEm deveria ser preservado.'
      );

      const servicos = listarServicos();
      assertEqual_(servicos.length, 1, 'A atualização não deveria duplicar o serviço.');
      assertEqual_(servicos[0].nome, 'Serviço Atualizado', 'A listagem está desatualizada.');
    });

    teste('rejeita atualização de serviço inexistente', () => {
      assertThrows_(
        () => atualizarServico('id-inexistente', payloadTeste_()),
        'não encontrado',
        'Atualizar um id inexistente deveria falhar.'
      );
    });

    teste('exclui um serviço', () => {
      const criado = criarServico(payloadTeste_());
      const resultado = excluirServico(criado.id);

      assertEqual_(resultado.id, criado.id, 'A exclusão deveria retornar o id.');
      assertEqual_(listarServicos().length, 0, 'O serviço não foi removido.');
    });

    teste('rejeita exclusão de serviço inexistente', () => {
      assertThrows_(
        () => excluirServico('id-inexistente'),
        'não encontrado',
        'Excluir um id inexistente deveria falhar.'
      );
    });

    teste('trunca a descrição em 500 caracteres', () => {
      const criado = criarServico(
        payloadTeste_({ descricao: 'x'.repeat(650) })
      );
      assertEqual_(
        criado.descricao.length,
        500,
        'A descrição deveria ser limitada a 500 caracteres.'
      );
    });

    teste('retorna as configurações padrão', () => {
      const config = obterConfiguracoes();

      assertEqual_(
        config.categorias.join('|'),
        'Aplicação|Infraestrutura|Dados|Integração|Segurança|Outro',
        'Categorias padrão incorretas.'
      );
      assertEqual_(
        config.status.join('|'),
        'Ativo|Em manutenção|Em desenvolvimento|Inativo',
        'Status padrão incorretos.'
      );
      assertEqual_(
        config.criticidades.join('|'),
        'Alta|Média|Baixa',
        'Criticidades padrão incorretas.'
      );
      assertEqual_(
        config.responsaveis.length,
        0,
        'Responsáveis deveriam iniciar vazios.'
      );
      assertEqual_(
        config.responsaveisTecnicos.length,
        0,
        'Responsáveis técnicos deveriam iniciar vazios.'
      );
      assertEqual_(
        config.responsaveisAnalistas.length,
        0,
        'Responsáveis analistas deveriam iniciar vazios.'
      );
    });

    teste('salva configurações e permite usar as novas opções', () => {
      const padrao = configuracaoPadrao_();

      try {
        const salvo = salvarConfiguracoes({
          categorias: ['Nova categoria'],
          status: ['Novo status'],
          criticidades: ['Nova criticidade'],
          projetos: ['Projeto A'],
          responsaveis: ['Responsável A'],
          responsaveisTecnicos: ['Técnico A'],
          responsaveisAnalistas: ['Analista A'],
        });

        assertEqual_(
          salvo.categorias.join('|'),
          'Nova categoria',
          'Categorias não foram salvas.'
        );
        assertEqual_(
          salvo.projetos.join('|'),
          'Projeto A',
          'Projetos não foram salvos.'
        );
        assertEqual_(
          salvo.responsaveis.join('|'),
          'Responsável A',
          'Responsáveis não foram salvos.'
        );
        assertEqual_(
          salvo.responsaveisTecnicos.join('|'),
          'Técnico A',
          'Responsáveis técnicos não foram salvos.'
        );
        assertEqual_(
          salvo.responsaveisAnalistas.join('|'),
          'Analista A',
          'Responsáveis analistas não foram salvos.'
        );

        const criado = criarServico(
          payloadTeste_({
            categoria: 'Nova categoria',
            status: 'Novo status',
            criticidade: 'Nova criticidade',
            projeto: 'Projeto A',
          })
        );

        assertEqual_(criado.categoria, 'Nova categoria', 'Categoria nova inválida.');
        assertEqual_(criado.status, 'Novo status', 'Status novo inválido.');
        assertEqual_(
          criado.criticidade,
          'Nova criticidade',
          'Criticidade nova inválida.'
        );
        assertEqual_(criado.projeto, 'Projeto A', 'Projeto novo inválido.');

        excluirServico(criado.id);
      } finally {
        salvarConfiguracoes(padrao);
      }
    });

    teste('rejeita remoção de opção em uso', () => {
      const criado = criarServico(payloadTeste_());

      try {
        assertThrows_(
          () =>
            salvarConfiguracoes({
              categorias: ['Outra categoria'],
              status: STATUS.slice(),
              criticidades: CRITICIDADES.slice(),
            }),
          'em uso',
          'Remover uma categoria em uso deveria falhar.'
        );
      } finally {
        excluirServico(criado.id);
      }
    });

    teste('mantém a planilha de produção intocada', () => {
      const propriedadeProducaoDepois = PropertiesService.getScriptProperties().getProperty(
        PROP_SPREADSHEET_ID
      );
      assertEqual_(
        propriedadeProducaoDepois,
        propriedadeProducaoAntes,
        'A planilha de produção não deveria ser alterada pelos testes.'
      );
    });
  } finally {
    testSpreadsheetIdOverride_ = anterior;
  }

  const falhas = resultados.filter((resultado) => !resultado.ok);

  resultados.forEach((resultado) => {
    Logger.log(
      '%s %s%s',
      resultado.ok ? 'PASS' : 'FAIL',
      resultado.nome,
      resultado.ok ? '' : ` — ${resultado.erro}`
    );
  });

  Logger.log(
    'Resumo: %s testes, %s sucesso(s), %s falha(s).',
    resultados.length,
    resultados.length - falhas.length,
    falhas.length
  );

  if (falhas.length > 0) {
    throw new Error(
      `Testes do backend falharam: ${falhas.length} de ${resultados.length}.`
    );
  }

  return {
    total: resultados.length,
    sucesso: resultados.length - falhas.length,
    falhas: falhas.length,
    resultados,
  };
}

/* -------------------------------------------------------------------------- */
/* Helpers do ambiente de teste                                               */
/* -------------------------------------------------------------------------- */

/**
 * @return {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function getTestSpreadsheet_() {
  const id = getTestSpreadsheetIdConfigurado_();

  if (!id) {
    throw new Error(
      'Ambiente de teste não configurado. Execute configurarAmbienteTeste() primeiro.'
    );
  }

  return SpreadsheetApp.openById(id);
}

/**
 * Retorna o ID do ambiente de teste configurado. Prioriza a propriedade do
 * script e, quando ela não existe, usa o ID opcional provisionado no arquivo
 * TestEnvironment.js (gerado por ambiente e ignorado pelo Git).
 *
 * @return {string|null}
 */
function getTestSpreadsheetIdConfigurado_() {
  const properties = PropertiesService.getScriptProperties();
  const storedId = properties.getProperty(PROP_TEST_SPREADSHEET_ID);

  if (storedId) {
    return storedId;
  }

  return getFallbackTestSpreadsheetId_();
}

/**
 * @return {string|null}
 */
function getFallbackTestSpreadsheetId_() {
  try {
    return typeof TEST_SPREADSHEET_ID !== 'undefined' && TEST_SPREADSHEET_ID
      ? String(TEST_SPREADSHEET_ID)
      : null;
  } catch (error) {
    return null;
  }
}

/**
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} spreadsheet
 * @return {GoogleAppsScript.Spreadsheet.Sheet}
 */
function garantirAbaTeste_(spreadsheet) {
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);

  if (!sheet) {
    const sheets = spreadsheet.getSheets();
    const unicaAbaVazia =
      sheets.length === 1 &&
      sheets[0].getLastRow() === 0 &&
      (sheets[0].getName() === 'Sheet1' ||
        sheets[0].getName() === 'Página1');

    if (unicaAbaVazia) {
      sheet = sheets[0];
      sheet.setName(SHEET_NAME);
    } else {
      sheet = spreadsheet.insertSheet(SHEET_NAME);
    }
  }

  garantirCabecalho_(sheet);

  return sheet;
}

/**
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 */
function limparDadosTeste_(sheet) {
  const lastRow = sheet.getLastRow();

  if (lastRow > 1) {
    sheet.deleteRows(2, lastRow - 1);
  }
}

/**
 * @param {Object} overrides
 * @return {Object}
 */
function payloadTeste_(overrides) {
  return Object.assign(
    {
      nome: 'Serviço de Teste',
      descricao: 'Registro usado pelos testes automatizados.',
      categoria: 'Aplicação',
      responsavel: 'Time de QA',
      status: 'Ativo',
      criticidade: 'Média',
      aflCode: 'AFL-TESTE',
      oc: 'OC-TESTE',
      osFamEntrega: 'OS-ENTREGA-TESTE',
      osFamInstalacao: 'OS-INSTALACAO-TESTE',
      osFamPanoramica: 'OS-PANORAMICA-TESTE',
      responsavelTecnico: 'Técnico de Teste',
      responsavelAnalista: 'Analista de Teste',
      siteId: 'SITE-TESTE',
      endId: 'END-TESTE',
      idDetentora: 'DET-TESTE',
      detentora: 'Detentora de Teste',
      timeAvaliacao: 'DEC',
      dataInicioPlanejada: '2026-12-07',
    },
    overrides || {}
  );
}

/**
 * @param {*} value
 * @return {boolean}
 */
function isIsoDate_(value) {
  return typeof value === 'string' && !Number.isNaN(new Date(value).getTime());
}

/**
 * @param {*} actual
 * @param {*} expected
 * @param {string} message
 */
function assertEqual_(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(
      `${message} Esperado: ${JSON.stringify(expected)}. Recebido: ${JSON.stringify(
        actual
      )}.`
    );
  }
}

/**
 * @param {*} value
 * @param {string} message
 */
function assertTrue_(value, message) {
  if (!value) {
    throw new Error(message);
  }
}

/**
 * @param {Function} fn
 * @param {string} expectedPart
 * @param {string} message
 */
function assertThrows_(fn, expectedPart, message) {
  let error = null;

  try {
    fn();
  } catch (caught) {
    error = caught;
  }

  if (!error) {
    throw new Error(`${message} Nenhum erro foi lançado.`);
  }

  if (
    expectedPart &&
    String(error.message).toLowerCase().indexOf(expectedPart.toLowerCase()) === -1
  ) {
    throw new Error(
      `${message} Mensagem inesperada: ${error.message}`
    );
  }
}
