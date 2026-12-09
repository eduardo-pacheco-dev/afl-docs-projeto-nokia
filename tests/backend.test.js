import test from 'node:test';
import assert from 'node:assert/strict';
import { createGas } from './helpers/gasMock.js';

const VALID_PAYLOAD = {
  nome: 'Portal de Testes',
  descricao: 'Serviço usado nos testes automatizados.',
  categoria: 'Aplicação',
  responsavel: 'Time de QA',
  status: 'Ativo',
  criticidade: 'Média',
  aflCode: 'AFL-001',
  oc: 'OC-2026-001',
  osFamEntrega: 'OS-ENT-001',
  osFamInstalacao: 'OS-INST-001',
  osFamPanoramica: 'OS-PAN-001',
  responsavelTecnico: 'Técnico de Teste',
  responsavelAnalista: 'Analista de Teste',
  siteId: 'SITE-001',
  endId: 'END-001',
  idDetentora: 'DET-001',
  detentora: 'Detentora de Teste',
};

function expectThrows(fn, pattern) {
  let error = null;

  try {
    fn();
  } catch (caught) {
    error = caught;
  }

  assert.ok(error, 'Era esperado que a operação lançasse um erro.');
  assert.match(error.message, pattern);
}

test('cria a planilha de produção e o cabeçalho na primeira listagem', () => {
  const gas = createGas();

  const servicos = gas.api.listarServicos();

  assert.equal(Array.isArray(servicos), true);
  assert.equal(servicos.length, 0);

  const spreadsheetId = gas.properties.getProperty(
    gas.internals.PROP_SPREADSHEET_ID
  );
  assert.ok(spreadsheetId, 'O ID da planilha deveria ser persistido.');

  const sheet = gas.internals.getSheet_();
  const headers = sheet
    .getRange(1, 1, 1, gas.internals.HEADERS.length)
    .getValues()[0];

  assert.equal(sheet.getName(), gas.internals.SHEET_NAME);
  assert.equal(headers.join('|'), gas.internals.HEADERS.join('|'));
  assert.equal(sheet.frozenRows, 1);
});

test('move a coluna url de planilhas antigas para urlAntiga preservando os dados', () => {
  const gas = createGas();
  gas.api.listarServicos();

  const sheet = gas.internals.getSheet_();
  const legacyHeaders = [
    'id',
    'nome',
    'descricao',
    'categoria',
    'responsavel',
    'status',
    'criticidade',
    'url',
    'criadoEm',
    'atualizadoEm',
  ];
  const legacyRow = [
    'servico-legado',
    'Serviço Legado',
    'Descrição antiga',
    'Aplicação',
    'Time Legado',
    'Ativo',
    'Média',
    'https://example.com/antigo',
    '2026-01-01T00:00:00.000Z',
    '2026-01-02T00:00:00.000Z',
  ];

  sheet.getRange(1, 1, 1, legacyHeaders.length).setValues([legacyHeaders]);
  sheet.getRange(2, 1, 1, legacyRow.length).setValues([legacyRow]);

  const servicos = gas.api.listarServicos();

  assert.equal(servicos.length, 1);
  assert.equal(servicos[0].nome, 'Serviço Legado');
  assert.equal(servicos[0].criadoEm, '2026-01-01T00:00:00.000Z');
  assert.equal(servicos[0].url, undefined);

  const newHeaders = sheet
    .getRange(1, 1, 1, gas.internals.HEADERS.length)
    .getValues()[0];
  assert.equal(newHeaders.join('|'), gas.internals.HEADERS.join('|'));

  const legacyColumn = gas.internals.HEADERS.length + 1;
  assert.equal(sheet.getLastColumn(), legacyColumn);
  assert.equal(
    sheet.getRange(1, legacyColumn, 1, 1).getValues()[0][0],
    'urlAntiga'
  );
  assert.equal(
    sheet.getRange(2, legacyColumn, 1, 1).getValues()[0][0],
    'https://example.com/antigo'
  );
});

test('reposiciona urlAntiga quando o modelo cresce', () => {
  const gas = createGas();
  gas.api.listarServicos();

  const sheet = gas.internals.getSheet_();
  const currentHeaders = gas.internals.HEADERS;
  const managedHeaders = currentHeaders.slice(
    0,
    currentHeaders.indexOf('responsavelTecnico')
  );
  const legacyHeaders = [...managedHeaders, 'urlAntiga'];
  const legacyRow = [
    'servico-legado-2',
    'Serviço Legado 2',
    'Descrição',
    'Aplicação',
    'Time Legado',
    'Ativo',
    'Média',
    '2026-02-01T00:00:00.000Z',
    '2026-02-02T00:00:00.000Z',
    'AFL-LEG',
    'OC-LEG',
    'OS-E',
    'OS-I',
    'OS-P',
    'https://example.com/legado-2',
  ];

  sheet.getRange(1, 1, 1, legacyHeaders.length).setValues([legacyHeaders]);
  sheet.getRange(2, 1, 1, legacyRow.length).setValues([legacyRow]);

  const servicos = gas.api.listarServicos();

  assert.equal(servicos.length, 1);
  assert.equal(servicos[0].nome, 'Serviço Legado 2');
  assert.equal(servicos[0].responsavelTecnico, '');
  assert.equal(servicos[0].responsavelAnalista, '');

  const legacyColumn = currentHeaders.length + 1;
  assert.equal(
    sheet.getRange(1, legacyColumn, 1, 1).getValues()[0][0],
    'urlAntiga'
  );
  assert.equal(
    sheet.getRange(2, legacyColumn, 1, 1).getValues()[0][0],
    'https://example.com/legado-2'
  );
});

test('cria um serviço e o retorna na listagem', () => {
  const gas = createGas();

  const criado = gas.api.criarServico(VALID_PAYLOAD);

  assert.ok(criado.id, 'O serviço criado deveria ter id.');
  assert.equal(criado.nome, VALID_PAYLOAD.nome);
  assert.equal(criado.categoria, VALID_PAYLOAD.categoria);
  assert.equal(criado.status, VALID_PAYLOAD.status);
  assert.equal(criado.criticidade, VALID_PAYLOAD.criticidade);
  assert.ok(!Number.isNaN(new Date(criado.criadoEm).getTime()));
  assert.ok(!Number.isNaN(new Date(criado.atualizadoEm).getTime()));

  const servicos = gas.api.listarServicos();
  assert.equal(servicos.length, 1);
  assert.equal(servicos[0].id, criado.id);
});

test('ordena a listagem por nome', () => {
  const gas = createGas();

  gas.api.criarServico({ ...VALID_PAYLOAD, nome: 'Zeta Serviço' });
  gas.api.criarServico({ ...VALID_PAYLOAD, nome: 'Alfa Serviço' });

  const servicos = gas.api.listarServicos();

  assert.equal(servicos.length, 2);
  assert.equal(servicos[0].nome, 'Alfa Serviço');
  assert.equal(servicos[1].nome, 'Zeta Serviço');
});

test('persiste os identificadores operacionais', () => {
  const gas = createGas();

  const criado = gas.api.criarServico({
    ...VALID_PAYLOAD,
    aflCode: '  AFL-001  ',
    oc: 'OC-2026-001',
    osFamEntrega: 'OS-ENT-001',
    osFamInstalacao: 'OS-INST-001',
    osFamPanoramica: 'OS-PAN-001',
  });

  assert.equal(criado.aflCode, 'AFL-001');
  assert.equal(criado.oc, 'OC-2026-001');
  assert.equal(criado.osFamEntrega, 'OS-ENT-001');
  assert.equal(criado.osFamInstalacao, 'OS-INST-001');
  assert.equal(criado.osFamPanoramica, 'OS-PAN-001');

  const salvo = gas.api.listarServicos()[0];
  assert.equal(salvo.aflCode, 'AFL-001');
  assert.equal(salvo.oc, 'OC-2026-001');
  assert.equal(salvo.osFamEntrega, 'OS-ENT-001');
  assert.equal(salvo.osFamInstalacao, 'OS-INST-001');
  assert.equal(salvo.osFamPanoramica, 'OS-PAN-001');
});

test('persiste os responsáveis técnico e analista', () => {
  const gas = createGas();

  const criado = gas.api.criarServico({
    ...VALID_PAYLOAD,
    responsavelTecnico: '  Técnico QA  ',
    responsavelAnalista: '  Analista QA  ',
  });

  assert.equal(criado.responsavelTecnico, 'Técnico QA');
  assert.equal(criado.responsavelAnalista, 'Analista QA');

  const salvo = gas.api.listarServicos()[0];
  assert.equal(salvo.responsavelTecnico, 'Técnico QA');
  assert.equal(salvo.responsavelAnalista, 'Analista QA');
});

test('persiste Site Id, End Id, ID Detentora e Detentora', () => {
  const gas = createGas();

  const criado = gas.api.criarServico({
    ...VALID_PAYLOAD,
    siteId: '  SITE-001  ',
    endId: '  END-001  ',
    idDetentora: '  DET-001  ',
    detentora: '  Detentora QA  ',
  });

  assert.equal(criado.siteId, 'SITE-001');
  assert.equal(criado.endId, 'END-001');
  assert.equal(criado.idDetentora, 'DET-001');
  assert.equal(criado.detentora, 'Detentora QA');

  const salvo = gas.api.listarServicos()[0];
  assert.equal(salvo.siteId, 'SITE-001');
  assert.equal(salvo.endId, 'END-001');
  assert.equal(salvo.idDetentora, 'DET-001');
  assert.equal(salvo.detentora, 'Detentora QA');
});

test('rejeita dados inválidos', () => {
  const gas = createGas();

  expectThrows(
    () => gas.api.criarServico({ ...VALID_PAYLOAD, nome: '   ' }),
    /nome do serviço/
  );
  expectThrows(
    () => gas.api.criarServico({ ...VALID_PAYLOAD, categoria: 'Inexistente' }),
    /categoria/
  );
  expectThrows(
    () => gas.api.criarServico({ ...VALID_PAYLOAD, status: 'Inexistente' }),
    /status/
  );
  expectThrows(
    () => gas.api.criarServico({ ...VALID_PAYLOAD, criticidade: 'Inexistente' }),
    /criticidade/
  );
  expectThrows(
    () => gas.api.criarServico({ ...VALID_PAYLOAD, responsavel: ' ' }),
    /responsável/
  );
});

test('atualiza um serviço preservando id e criadoEm', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);

  const atualizado = gas.api.atualizarServico(criado.id, {
    ...VALID_PAYLOAD,
    nome: 'Portal Atualizado',
    status: 'Em manutenção',
    criticidade: 'Alta',
  });

  assert.equal(atualizado.id, criado.id);
  assert.equal(atualizado.criadoEm, criado.criadoEm);
  assert.equal(atualizado.nome, 'Portal Atualizado');
  assert.equal(atualizado.status, 'Em manutenção');
  assert.equal(atualizado.criticidade, 'Alta');

  const servicos = gas.api.listarServicos();
  assert.equal(servicos.length, 1);
  assert.equal(servicos[0].nome, 'Portal Atualizado');
});

test('rejeita atualização de serviço inexistente', () => {
  const gas = createGas();

  expectThrows(
    () => gas.api.atualizarServico('nao-existe', VALID_PAYLOAD),
    /não encontrado/
  );
});

test('exclui um serviço', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);

  const resultado = gas.api.excluirServico(criado.id);

  assert.equal(resultado.id, criado.id);
  assert.equal(gas.api.listarServicos().length, 0);
});

test('rejeita exclusão de serviço inexistente', () => {
  const gas = createGas();

  expectThrows(
    () => gas.api.excluirServico('nao-existe'),
    /não encontrado/
  );
});

test('trunca a descrição em 500 caracteres', () => {
  const gas = createGas();

  const criado = gas.api.criarServico({
    ...VALID_PAYLOAD,
    descricao: 'x'.repeat(650),
  });

  assert.equal(criado.descricao.length, 500);
});

test('retorna as configurações padrão', () => {
  const gas = createGas();
  const config = gas.api.obterConfiguracoes();

  assert.equal(
    config.categorias.join('|'),
    'Aplicação|Infraestrutura|Dados|Integração|Segurança|Outro'
  );
  assert.equal(
    config.status.join('|'),
    'Ativo|Em manutenção|Em desenvolvimento|Inativo'
  );
  assert.equal(config.criticidades.join('|'), 'Alta|Média|Baixa');
  assert.equal(config.responsaveis.length, 0);
  assert.equal(config.responsaveisTecnicos.length, 0);
  assert.equal(config.responsaveisAnalistas.length, 0);
});

test('salva configurações e permite usar as novas opções', () => {
  const gas = createGas();

  const saved = gas.api.salvarConfiguracoes({
    categorias: ['Nova categoria'],
    status: ['Novo status'],
    criticidades: ['Nova criticidade'],
  });

  assert.equal(saved.categorias.join('|'), 'Nova categoria');
  assert.equal(saved.status.join('|'), 'Novo status');
  assert.equal(saved.criticidades.join('|'), 'Nova criticidade');

  const criado = gas.api.criarServico({
    ...VALID_PAYLOAD,
    categoria: 'Nova categoria',
    status: 'Novo status',
    criticidade: 'Nova criticidade',
  });

  assert.equal(criado.categoria, 'Nova categoria');
  assert.equal(criado.status, 'Novo status');
  assert.equal(criado.criticidade, 'Nova criticidade');
});

test('preserva a ordem de status e criticidades', () => {
  const gas = createGas();

  const saved = gas.api.salvarConfiguracoes({
    categorias: ['Aplicação', 'Outra'],
    status: ['Zeta', 'Alfa', 'Beta'],
    criticidades: ['Baixa', 'Alta', 'Média'],
  });

  assert.equal(saved.status.join('|'), 'Zeta|Alfa|Beta');
  assert.equal(saved.criticidades.join('|'), 'Baixa|Alta|Média');

  const reloaded = gas.api.obterConfiguracoes();
  assert.equal(reloaded.status.join('|'), 'Zeta|Alfa|Beta');
  assert.equal(reloaded.criticidades.join('|'), 'Baixa|Alta|Média');
});

test('salva sugestões de responsáveis', () => {
  const gas = createGas();

  const saved = gas.api.salvarConfiguracoes({
    categorias: ['Aplicação', 'Outra'],
    status: ['Ativo', 'Inativo'],
    criticidades: ['Alta', 'Média'],
    responsaveis: ['Time A', 'Time B'],
    responsaveisTecnicos: ['Técnico A', 'Técnico B'],
    responsaveisAnalistas: ['Analista A'],
  });

  assert.equal(saved.responsaveis.join('|'), 'Time A|Time B');
  assert.equal(
    saved.responsaveisTecnicos.join('|'),
    'Técnico A|Técnico B'
  );
  assert.equal(saved.responsaveisAnalistas.join('|'), 'Analista A');

  const reloaded = gas.api.obterConfiguracoes();
  assert.equal(reloaded.responsaveis.join('|'), 'Time A|Time B');
  assert.equal(
    reloaded.responsaveisTecnicos.join('|'),
    'Técnico A|Técnico B'
  );
  assert.equal(reloaded.responsaveisAnalistas.join('|'), 'Analista A');
});

test('rejeita remoção de opção em uso', () => {
  const gas = createGas();
  gas.api.criarServico(VALID_PAYLOAD);

  expectThrows(
    () =>
      gas.api.salvarConfiguracoes({
        categorias: ['Outra categoria'],
        status: ['Ativo'],
        criticidades: ['Média'],
      }),
    /em uso/
  );
});

test('rejeita configuração vazia ou duplicada', () => {
  const gas = createGas();

  expectThrows(
    () =>
      gas.api.salvarConfiguracoes({
        categorias: [],
        status: ['Ativo'],
        criticidades: ['Média'],
      }),
    /pelo menos uma/
  );

  expectThrows(
    () =>
      gas.api.salvarConfiguracoes({
        categorias: ['Aplicação', 'aplicação'],
        status: ['Ativo'],
        criticidades: ['Média'],
      }),
    /duplicada/
  );
});

test('configura um ambiente de teste isolado da produção', () => {
  const gas = createGas({ withTests: true });

  assert.equal(gas.testApi.obterStatusAmbienteTeste().configurado, false);

  const ambiente = gas.testApi.configurarAmbienteTeste();

  assert.equal(ambiente.criado, true);
  assert.ok(ambiente.id);
  assert.match(ambiente.url, /docs\.google\.com\/spreadsheets/);
  assert.equal(
    gas.properties.getProperty(gas.internals.PROP_TEST_SPREADSHEET_ID),
    ambiente.id
  );
  assert.equal(
    gas.properties.getProperty(gas.internals.PROP_SPREADSHEET_ID),
    null,
    'Configurar o ambiente de teste não deve criar/criar a planilha de produção.'
  );

  const status = gas.testApi.obterStatusAmbienteTeste();
  assert.equal(status.configurado, true);
  assert.equal(status.servicos, 0);

  const reutilizado = gas.testApi.configurarAmbienteTeste();
  assert.equal(reutilizado.criado, false);
  assert.equal(reutilizado.id, ambiente.id);
});

test('executa a suíte de integração no ambiente de teste sem tocar na produção', () => {
  const gas = createGas({ withTests: true });

  gas.testApi.configurarAmbienteTeste();
  gas.api.criarServico({ ...VALID_PAYLOAD, nome: 'Serviço de Produção' });
  assert.equal(gas.api.listarServicos().length, 1);

  const resultado = gas.testApi.executarTestesBackend();

  assert.equal(
    resultado.falhas,
    0,
    JSON.stringify(resultado.resultados, null, 2)
  );
  assert.equal(resultado.total, 17);
  assert.equal(resultado.sucesso, 17);

  const producao = gas.api.listarServicos();
  assert.equal(producao.length, 1);
  assert.equal(producao[0].nome, 'Serviço de Produção');
  assert.equal(gas.testApi.obterStatusAmbienteTeste().servicos, 0);
});

test('limpa os dados do ambiente de teste', () => {
  const gas = createGas({ withTests: true });
  const ambiente = gas.testApi.configurarAmbienteTeste();

  gas.internals.setTestOverride(ambiente.id);
  gas.api.criarServico(VALID_PAYLOAD);
  assert.equal(gas.testApi.obterStatusAmbienteTeste().servicos, 1);
  gas.internals.setTestOverride(null);

  const resultado = gas.testApi.limparAmbienteTeste();

  assert.equal(resultado.id, ambiente.id);
  assert.equal(resultado.removidos, 1);
  assert.equal(gas.testApi.obterStatusAmbienteTeste().servicos, 0);
});
