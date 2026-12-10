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
  rom: 'ROM-001',
  osFamEntrega: 'OS-ENT-001',
  osFamInstalacao: 'OS-INST-001',
  osFamPanoramica: 'OS-PAN-001',
  responsavelTecnico: 'Técnico de Teste',
  responsavelAnalista: 'Analista de Teste',
  siteId: 'SITE-001',
  endId: 'END-001',
  idDetentora: 'DET-001',
  detentora: 'Detentora de Teste',
  timeAvaliacao: 'DEC',
  dataInicioPlanejada: '2026-12-07',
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

  gas.api.criarServico({
    ...VALID_PAYLOAD,
    nome: 'Zeta Serviço',
    oc: 'OC-ZETA',
  });
  gas.api.criarServico({
    ...VALID_PAYLOAD,
    nome: 'Alfa Serviço',
    oc: 'OC-ALFA',
  });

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
    rom: '  ROM-001  ',
    osFamEntrega: 'OS-ENT-001',
    osFamInstalacao: 'OS-INST-001',
    osFamPanoramica: 'OS-PAN-001',
  });

  assert.equal(criado.aflCode, 'AFL-001');
  assert.equal(criado.oc, 'OC-2026-001');
  assert.equal(criado.rom, 'ROM-001');
  assert.equal(criado.osFamEntrega, 'OS-ENT-001');
  assert.equal(criado.osFamInstalacao, 'OS-INST-001');
  assert.equal(criado.osFamPanoramica, 'OS-PAN-001');

  const salvo = gas.api.listarServicos()[0];
  assert.equal(salvo.aflCode, 'AFL-001');
  assert.equal(salvo.oc, 'OC-2026-001');
  assert.equal(salvo.rom, 'ROM-001');
  assert.equal(salvo.osFamEntrega, 'OS-ENT-001');
  assert.equal(salvo.osFamInstalacao, 'OS-INST-001');
  assert.equal(salvo.osFamPanoramica, 'OS-PAN-001');
});

test('rejeita OC duplicada no cadastro e na edição', () => {
  const gas = createGas();
  const primeiro = gas.api.criarServico(VALID_PAYLOAD);

  expectThrows(
    () =>
      gas.api.criarServico({
        ...VALID_PAYLOAD,
        nome: 'Serviço com OC repetida',
        oc: '  oc-2026-001  ',
      }),
    /OC/
  );

  const segundo = gas.api.criarServico({
    ...VALID_PAYLOAD,
    nome: 'Segundo serviço',
    oc: 'OC-2026-002',
  });

  expectThrows(
    () =>
      gas.api.atualizarServico(segundo.id, {
        ...VALID_PAYLOAD,
        nome: 'Segundo serviço',
        oc: 'OC-2026-001',
      }),
    /OC/
  );

  const mantido = gas.api.atualizarServico(primeiro.id, {
    ...VALID_PAYLOAD,
    nome: 'Primeiro serviço',
    oc: 'OC-2026-001',
  });

  assert.equal(mantido.oc, 'OC-2026-001');

  gas.api.criarServico({ ...VALID_PAYLOAD, nome: 'Sem OC A', oc: '' });
  gas.api.criarServico({ ...VALID_PAYLOAD, nome: 'Sem OC B', oc: '' });

  assert.equal(gas.api.listarServicos().length, 4);
});

test('persiste o time de avaliação e rejeita valor inválido', () => {
  const gas = createGas();
  const criado = gas.api.criarServico({
    ...VALID_PAYLOAD,
    timeAvaliacao: ' afl ',
  });

  assert.equal(criado.timeAvaliacao, 'AFL');
  assert.equal(gas.api.listarServicos()[0].timeAvaliacao, 'AFL');

  const limpo = gas.api.atualizarServico(criado.id, {
    ...VALID_PAYLOAD,
    timeAvaliacao: '',
  });

  assert.equal(limpo.timeAvaliacao, '');

  expectThrows(
    () =>
      gas.api.criarServico({
        ...VALID_PAYLOAD,
        oc: 'OC-OUTRA',
        timeAvaliacao: 'XYZ',
      }),
    /time de avaliação/
  );
});

test('persiste a data planejada de início e rejeita data inválida', () => {
  const gas = createGas();
  const criado = gas.api.criarServico({
    ...VALID_PAYLOAD,
    dataInicioPlanejada: '2026-12-07',
  });

  assert.equal(criado.dataInicioPlanejada, '2026-12-07');
  assert.equal(
    gas.api.listarServicos()[0].dataInicioPlanejada,
    '2026-12-07'
  );

  const limpa = gas.api.atualizarServico(criado.id, {
    ...VALID_PAYLOAD,
    dataInicioPlanejada: '',
  });

  assert.equal(limpa.dataInicioPlanejada, '');

  expectThrows(
    () =>
      gas.api.criarServico({
        ...VALID_PAYLOAD,
        oc: 'OC-DATA-1',
        dataInicioPlanejada: '2026-02-31',
      }),
    /data planejada/
  );
  const brasileira = gas.api.criarServico({
    ...VALID_PAYLOAD,
    oc: 'OC-DATA-2',
    dataInicioPlanejada: '07/12/2026',
  });

  assert.equal(brasileira.dataInicioPlanejada, '2026-12-07');

  expectThrows(
    () =>
      gas.api.criarServico({
        ...VALID_PAYLOAD,
        oc: 'OC-DATA-3',
        dataInicioPlanejada: '07/13/2026',
      }),
    /data planejada/
  );
});

test('importa serviços e atualiza pela OC existente', () => {
  const gas = createGas();
  const resultado = gas.api.importarServicos([
    {
      ...VALID_PAYLOAD,
      nome: 'Importado A',
      oc: 'OC-IMP-1',
      checklist: [
        {
          id: 'MOS',
          concluido: true,
          concluidoEm: '2026-12-01T12:00:00.000Z',
        },
      ],
    },
    { ...VALID_PAYLOAD, nome: 'Importado B', oc: 'OC-IMP-2' },
    { ...VALID_PAYLOAD, nome: 'Importado A v2', oc: ' oc-imp-1 ' },
    { ...VALID_PAYLOAD, nome: 'Sem OC', oc: '' },
    {
      ...VALID_PAYLOAD,
      nome: 'Inválido',
      oc: 'OC-IMP-3',
      categoria: 'Inexistente',
    },
  ]);

  assert.equal(resultado.criados, 3);
  assert.equal(resultado.atualizados, 1);
  assert.equal(resultado.erros.length, 1);
  assert.equal(resultado.erros[0].linha, 6);

  const servicos = gas.api.listarServicos();
  const comOc = servicos.filter(
    (servico) => servico.oc.toUpperCase() === 'OC-IMP-1'
  );

  assert.equal(comOc.length, 1);
  assert.equal(comOc[0].nome, 'Importado A v2');
  assert.equal(comOc[0].dataInicioPlanejada, '2026-12-07');
  assert.equal(
    servicos.some((servico) => servico.nome === 'Sem OC'),
    true
  );

  const detalhe = gas.api.obterServico(comOc[0].id);
  assert.equal(detalhe.checklist[0].concluido, true);
  assert.equal(detalhe.checklist[0].concluidoEm, '2026-12-01T12:00:00.000Z');

  const segunda = gas.api.importarServicos([
    {
      ...VALID_PAYLOAD,
      nome: 'Importado A v3',
      oc: 'OC-IMP-1',
      checklist: [{ id: 'MOS', concluido: false }],
    },
  ]);

  assert.equal(segunda.atualizados, 1);

  const final = gas.api.obterServico(comOc[0].id);
  assert.equal(final.nome, 'Importado A v3');
  assert.equal(final.checklist[0].concluido, false);
  assert.equal(final.checklist[0].concluidoEm, '');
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

test('persiste as coordenadas do site normalizadas', () => {
  const gas = createGas();

  const criado = gas.api.criarServico({
    ...VALID_PAYLOAD,
    latitude: ' -23,5505 ',
    longitude: ' -46.6333 ',
  });

  assert.equal(criado.latitude, '-23.5505');
  assert.equal(criado.longitude, '-46.6333');

  const salvo = gas.api.listarServicos()[0];
  assert.equal(salvo.latitude, '-23.5505');
  assert.equal(salvo.longitude, '-46.6333');

  const atualizado = gas.api.atualizarServico(criado.id, {
    ...VALID_PAYLOAD,
    latitude: '-22.9',
    longitude: '-43.2',
  });

  assert.equal(atualizado.latitude, '-22.9');
  assert.equal(atualizado.longitude, '-43.2');
});

test('aceita coordenadas em graus e converte para decimal', () => {
  const gas = createGas();

  const criado = gas.api.criarServico({
    ...VALID_PAYLOAD,
    latitude: '23°33\'01.8"S',
    longitude: '46°38\'00"W',
  });

  assert.equal(criado.latitude, '-23.5505');
  assert.equal(criado.longitude, '-46.63333333');

  const espacado = gas.api.criarServico({
    ...VALID_PAYLOAD,
    nome: 'Coordenada em graus sem símbolo',
    oc: 'OC-GRAUS',
    latitude: '23 33 01.8 S',
    longitude: '46 38 00 W',
  });

  assert.equal(espacado.latitude, '-23.5505');
  assert.equal(espacado.longitude, '-46.63333333');

  expectThrows(
    () =>
      gas.api.criarServico({
        ...VALID_PAYLOAD,
        latitude: '23°60\'00"S',
        longitude: '46°38\'00"W',
      }),
    /latitude válida/
  );
  expectThrows(
    () =>
      gas.api.criarServico({
        ...VALID_PAYLOAD,
        latitude: '23°33\'01.8"W',
        longitude: '46°38\'00"W',
      }),
    /latitude válida/
  );
});

test('cria o checklist padrão e persiste as marcações', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);

  assert.equal(
    criado.checklist.map((item) => `${item.id}:${item.concluido}`).join('|'),
    'MOS:false|INSTALACAO:false|RFA:false'
  );

  const comMos = gas.api.atualizarChecklist(
    criado.id,
    'MOS',
    true,
    '2026-12-01T12:00:00.000Z'
  );

  assert.equal(comMos.checklist[0].concluido, true);
  assert.equal(comMos.checklist[0].concluidoEm, '2026-12-01T12:00:00.000Z');

  const salvo = gas.api.listarServicos()[0];
  assert.equal(salvo.checklist[0].concluido, true);
  assert.equal(salvo.checklist[0].concluidoEm, '2026-12-01T12:00:00.000Z');

  const atualizado = gas.api.atualizarServico(criado.id, {
    ...VALID_PAYLOAD,
    nome: 'Serviço com checklist',
  });

  assert.equal(atualizado.nome, 'Serviço com checklist');
  assert.equal(atualizado.checklist[0].concluido, true);

  const semMos = gas.api.atualizarChecklist(criado.id, 'mos', false);

  assert.equal(semMos.checklist[0].concluido, false);
  assert.equal(semMos.checklist[0].concluidoEm, '');
});

test('rejeita tarefa de checklist inválida', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);

  expectThrows(
    () => gas.api.atualizarChecklist(criado.id, 'ENTREGA', true),
    /Tarefa de checklist inválida/
  );
  expectThrows(
    () => gas.api.atualizarChecklist('nao-existe', 'MOS', true),
    /não encontrado/
  );
  expectThrows(
    () =>
      gas.api.atualizarChecklist(
        criado.id,
        'MOS',
        true,
        'data-invalida'
      ),
    /data de conclusão/
  );
});

test('registra, resolve e remove rejeições', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);

  assert.equal(criado.rejeicoes.length, 0);

  const comRejeicao = gas.api.adicionarRejeicao(criado.id, {
    motivo: '  Documentação pendente  ',
    prazo: '2026-12-20',
    retornoCampo: true,
  });

  assert.equal(comRejeicao.rejeicoes.length, 1);
  const rejeicao = comRejeicao.rejeicoes[0];
  assert.equal(rejeicao.motivo, 'Documentação pendente');
  assert.equal(rejeicao.prazo, '2026-12-20');
  assert.equal(rejeicao.retornoCampo, true);
  assert.equal(rejeicao.status, 'Pendente');
  assert.equal(rejeicao.resolvidoEm, '');

  const salvo = gas.api.obterServico(criado.id);
  assert.equal(salvo.rejeicoes.length, 1);
  assert.equal(salvo.rejeicoes[0].motivo, 'Documentação pendente');
  assert.equal(salvo.rejeicoes[0].retornoCampo, true);

  const atualizado = gas.api.atualizarServico(criado.id, {
    ...VALID_PAYLOAD,
    nome: 'Serviço com rejeição',
  });

  assert.equal(atualizado.nome, 'Serviço com rejeição');
  assert.equal(atualizado.rejeicoes.length, 1);

  const resolvido = gas.api.resolverRejeicao(criado.id, rejeicao.id);

  assert.equal(resolvido.rejeicoes[0].status, 'Resolvida');
  assert.ok(resolvido.rejeicoes[0].resolvidoEm);

  const removido = gas.api.removerRejeicao(criado.id, rejeicao.id);

  assert.equal(removido.rejeicoes.length, 0);
});

test('rejeita rejeição sem motivo ou com prazo inválido', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);

  expectThrows(
    () =>
      gas.api.adicionarRejeicao(criado.id, {
        motivo: '   ',
        prazo: '2026-12-20',
      }),
    /motivo da rejeição/
  );
  expectThrows(
    () =>
      gas.api.adicionarRejeicao(criado.id, {
        motivo: 'Documento',
        prazo: '',
      }),
    /prazo de resolução/
  );
  expectThrows(
    () =>
      gas.api.adicionarRejeicao(criado.id, {
        motivo: 'Documento',
        prazo: '2026-02-30',
      }),
    /prazo de resolução/
  );
  expectThrows(
    () => gas.api.resolverRejeicao(criado.id, 'nao-existe'),
    /Rejeição não encontrada/
  );
});

test('rejeita coordenadas inválidas ou incompletas', () => {
  const gas = createGas();

  expectThrows(
    () => gas.api.criarServico({ ...VALID_PAYLOAD, latitude: '91', longitude: '0' }),
    /latitude válida/
  );
  expectThrows(
    () =>
      gas.api.criarServico({ ...VALID_PAYLOAD, latitude: '0', longitude: '181' }),
    /longitude válida/
  );
  expectThrows(
    () =>
      gas.api.criarServico({ ...VALID_PAYLOAD, latitude: 'abc', longitude: '0' }),
    /latitude válida/
  );
  expectThrows(
    () => gas.api.criarServico({ ...VALID_PAYLOAD, latitude: '-23.5' }),
    /juntas/
  );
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
  assert.equal(config.projetos.length, 0);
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
    projetos: ['Projeto A'],
  });

  assert.equal(saved.categorias.join('|'), 'Nova categoria');
  assert.equal(saved.projetos.join('|'), 'Projeto A');
  assert.equal(saved.status.join('|'), 'Novo status');
  assert.equal(saved.criticidades.join('|'), 'Nova criticidade');

  const criado = gas.api.criarServico({
    ...VALID_PAYLOAD,
    categoria: 'Nova categoria',
    status: 'Novo status',
    criticidade: 'Nova criticidade',
    projeto: 'Projeto A',
  });

  assert.equal(criado.categoria, 'Nova categoria');
  assert.equal(criado.status, 'Novo status');
  assert.equal(criado.criticidade, 'Nova criticidade');
  assert.equal(criado.projeto, 'Projeto A');
});

test('rejeita projeto não configurado', () => {
  const gas = createGas();

  expectThrows(
    () => gas.api.criarServico({ ...VALID_PAYLOAD, projeto: 'Inexistente' }),
    /projeto/
  );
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

test('inclui na configuração valores em uso ausentes da aba', () => {
  const gas = createGas();
  gas.api.criarServico(VALID_PAYLOAD);

  // Simula uma base em que o serviço aponta para um projeto que não existe
  // mais na aba Configuracoes.
  const sheet = gas.internals.getSheet_();
  const coluna = gas.internals.HEADERS.indexOf('projeto') + 1;
  sheet.getRange(2, coluna, 1, 1).setValues([['4G']]);

  const config = gas.api.obterConfiguracoes();

  assert.ok(config.projetos.includes('4G'));

  const salvo = gas.api.salvarConfiguracoes(config);

  assert.ok(salvo.projetos.includes('4G'));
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
  assert.equal(resultado.total, 22);
  assert.equal(resultado.sucesso, 22);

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

test('anexa arquivos e persiste os metadados na planilha', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);
  const conteudo = Buffer.from('conteúdo do anexo');
  const base64 = conteudo.toString('base64');

  const comTssr = gas.api.anexarArquivo(criado.id, 'TSSR', {
    nome: 'relatorio-tssr.pdf',
    mimeType: 'application/pdf',
    base64,
  });

  assert.equal(comTssr.anexos.length, 1);
  assert.equal(comTssr.anexos[0].tipo, 'TSSR');
  assert.equal(comTssr.anexos[0].nome, 'relatorio-tssr.pdf');
  assert.equal(comTssr.anexos[0].tamanho, conteudo.length);
  assert.match(comTssr.anexos[0].url, /^https:\/\/drive\.google\.com\//);
  assert.equal(
    gas.driveApp.files.get(comTssr.anexos[0].id).sharing.access,
    'DOMAIN_WITH_LINK'
  );

  const comDwg = gas.api.anexarArquivo(criado.id, 'dwg', {
    nome: 'planta.dwg',
    mimeType: 'application/acad',
    base64,
  });

  assert.equal(comDwg.anexos.length, 2);
  assert.equal(comDwg.anexos[1].tipo, 'DWG');

  const salvo = gas.api.obterServico(criado.id);
  assert.equal(salvo.anexos.length, 2);
  assert.equal(salvo.anexos[1].nome, 'planta.dwg');

  const atualizado = gas.api.atualizarServico(criado.id, {
    ...VALID_PAYLOAD,
    nome: 'Portal com Anexos',
  });

  assert.equal(atualizado.nome, 'Portal com Anexos');
  assert.equal(atualizado.anexos.length, 2);

  const subpasta = gas.driveApp.rootFolders[0].folders[0];
  assert.equal(
    subpasta.getName(),
    `Portal de Testes - AFL-001 - OC-2026-001 [${criado.id}]`
  );
});

test('renomeia a pasta de anexos para incluir AFL Code e OC', () => {
  const gas = createGas();
  const criado = gas.api.criarServico({
    ...VALID_PAYLOAD,
    aflCode: '',
    oc: '',
  });

  gas.api.anexarArquivo(criado.id, 'TSSR', {
    nome: 'relatorio.pdf',
    mimeType: 'application/pdf',
    base64: Buffer.from('conteudo').toString('base64'),
  });

  const subpasta = gas.driveApp.rootFolders[0].folders[0];
  assert.equal(subpasta.getName(), `Portal de Testes [${criado.id}]`);

  gas.api.atualizarServico(criado.id, {
    ...VALID_PAYLOAD,
    aflCode: 'AFL-002',
    oc: 'OC-2026-002',
  });
  gas.api.anexarArquivo(criado.id, 'DOC-D', {
    nome: 'documentacao.pdf',
    mimeType: 'application/pdf',
    base64: Buffer.from('conteudo').toString('base64'),
  });

  assert.equal(gas.driveApp.rootFolders[0].folders.length, 1);
  assert.equal(
    subpasta.getName(),
    `Portal de Testes - AFL-002 - OC-2026-002 [${criado.id}]`
  );
});

test('aceita Nota Fiscal e anexos das FAMs', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);
  const base64 = Buffer.from('conteudo').toString('base64');
  const tipos = [
    'NOTA-FISCAL',
    'FAM-ENTREGA',
    'FAM-INSTALACAO',
    'FAM-PANORAMICA',
  ];

  tipos.forEach((tipo, index) => {
    gas.api.anexarArquivo(criado.id, tipo, {
      nome: `documento-${index}.pdf`,
      mimeType: 'application/pdf',
      base64,
    });
  });

  const salvo = gas.api.obterServico(criado.id);

  assert.equal(
    salvo.anexos.map((anexo) => anexo.tipo).join('|'),
    tipos.join('|')
  );
});

test('remove um anexo e envia o arquivo para a lixeira', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);
  const comAnexo = gas.api.anexarArquivo(criado.id, 'DOC-D', {
    nome: 'documentacao.pdf',
    mimeType: 'application/pdf',
    base64: Buffer.from('x').toString('base64'),
  });
  const anexo = comAnexo.anexos[0];

  const removido = gas.api.removerAnexo(criado.id, anexo.id);

  assert.equal(removido.anexos.length, 0);
  assert.equal(gas.driveApp.getFileById(anexo.id).trashed, true);
  assert.equal(gas.api.obterServico(criado.id).anexos.length, 0);
});

test('rejeita tipo de anexo inválido e anexo inexistente', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);
  const base64 = Buffer.from('x').toString('base64');

  expectThrows(
    () =>
      gas.api.anexarArquivo(criado.id, 'PDF', {
        nome: 'arquivo.pdf',
        mimeType: 'application/pdf',
        base64,
      }),
    /Tipo de anexo inválido/
  );
  expectThrows(
    () => gas.api.removerAnexo(criado.id, 'nao-existe'),
    /Anexo não encontrado/
  );
});

test('exclui os anexos do Drive ao excluir o serviço', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);
  const comAnexo = gas.api.anexarArquivo(criado.id, 'TSSR', {
    nome: 'relatorio.pdf',
    mimeType: 'application/pdf',
    base64: Buffer.from('conteudo').toString('base64'),
  });
  const anexo = comAnexo.anexos[0];

  gas.api.excluirServico(criado.id);

  assert.equal(gas.driveApp.getFileById(anexo.id).trashed, true);
  assert.equal(gas.api.listarServicos().length, 0);

  const pastas = gas.driveApp.rootFolders;
  assert.equal(pastas.length, 1);
  assert.equal(pastas[0].getName(), 'Gestão de Serviços - Anexos');
  assert.equal(pastas[0].folders[0].trashed, true);
});

test('grava checklist, rejeições e anexos em abas separadas', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);

  gas.api.atualizarChecklist(criado.id, 'MOS', true);
  gas.api.adicionarRejeicao(criado.id, {
    motivo: 'Documentação pendente',
    prazo: '2026-12-20',
    retornoCampo: true,
  });
  gas.api.anexarArquivo(criado.id, 'TSSR', {
    nome: 'relatorio.pdf',
    mimeType: 'application/pdf',
    base64: Buffer.from('conteudo').toString('base64'),
  });

  const servicosSheet = gas.internals.getSheet_();
  const servicosHeaders = servicosSheet
    .getRange(1, 1, 1, gas.internals.HEADERS.length)
    .getValues()[0]
    .map((value) => String(value).trim());

  assert.equal(servicosHeaders.includes('anexos'), false);
  assert.equal(servicosHeaders.includes('checklist'), false);
  assert.equal(servicosHeaders.includes('rejeicoes'), false);

  const spreadsheet = gas.internals.getSpreadsheet_();

  const checklistSheet = spreadsheet.getSheetByName('Checklist');
  const checklistHeaders = checklistSheet
    .getRange(1, 1, 1, 4)
    .getValues()[0]
    .map((value) => String(value).trim());
  assert.equal(
    checklistHeaders.join('|'),
    'servicoId|tarefa|concluido|concluidoEm'
  );

  const checklistRows = checklistSheet.getRange(2, 1, 3, 4).getValues();
  assert.equal(checklistRows[0][0], criado.id);
  assert.equal(checklistRows[0][1], 'MOS');
  assert.equal(parseBooleanForTest(checklistRows[0][2]), true);
  assert.ok(checklistRows[0][3]);

  const rejeicoesSheet = spreadsheet.getSheetByName('Rejeicoes');
  const rejeicoesRows = rejeicoesSheet.getRange(2, 1, 1, 8).getValues()[0];
  assert.equal(rejeicoesRows[1], criado.id);
  assert.equal(rejeicoesRows[2], 'Documentação pendente');
  assert.equal(parseBooleanForTest(rejeicoesRows[4]), true);

  const anexosSheet = spreadsheet.getSheetByName('Anexos');
  const anexosRows = anexosSheet.getRange(2, 1, 1, 8).getValues()[0];
  assert.equal(anexosRows[1], criado.id);
  assert.equal(anexosRows[2], 'TSSR');
  assert.equal(anexosRows[3], 'relatorio.pdf');

  const checklistCell = String(checklistRows[0][2]);
  assert.equal(checklistCell.includes('{'), false);
  assert.equal(String(rejeicoesRows[2]).includes('{'), false);
});

test('migra colunas JSON antigas para as abas relacionadas', () => {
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
  const agora = '2026-01-10T12:00:00.000Z';
  const anexosJson = JSON.stringify([
    {
      id: 'arquivo-legado',
      tipo: 'TSSR',
      nome: 'legado.pdf',
      url: 'https://drive.google.com/file/d/arquivo-legado/view',
      tamanho: 12,
      mimeType: 'application/pdf',
      criadoEm: agora,
    },
  ]);
  const checklistJson = JSON.stringify([
    { id: 'MOS', label: 'MOS', concluido: true, concluidoEm: agora },
    { id: 'INSTALACAO', label: 'Instalação', concluido: false, concluidoEm: '' },
    { id: 'RFA', label: 'RFA', concluido: false, concluidoEm: '' },
  ]);
  const rejeicoesJson = JSON.stringify([
    {
      id: 'rejeicao-legada',
      motivo: 'Motivo legado',
      prazo: '2026-12-31',
      retornoCampo: true,
      status: 'Pendente',
      criadoEm: agora,
      resolvidoEm: '',
    },
  ]);
  const legacyRow = [
    'servico-legado-json',
    'Serviço Legado JSON',
    'Descrição',
    'Aplicação',
    'Time',
    'Ativo',
    'Média',
    agora,
    agora,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    anexosJson,
    '-23.5505',
    '-46.6333',
    checklistJson,
    rejeicoesJson,
  ];

  sheet.getRange(1, 1, 1, legacyHeaders.length).setValues([legacyHeaders]);
  sheet.getRange(2, 1, 1, legacyRow.length).setValues([legacyRow]);

  const servicos = gas.api.listarServicos();
  const servico = gas.api.obterServico(servicos[0].id);

  assert.equal(servico.id, 'servico-legado-json');
  assert.equal(servico.anexos.length, 1);
  assert.equal(servico.anexos[0].nome, 'legado.pdf');
  assert.equal(servico.checklist.length, 3);
  assert.equal(servico.checklist[0].concluido, true);
  assert.equal(servico.rejeicoes.length, 1);
  assert.equal(servico.rejeicoes[0].motivo, 'Motivo legado');
  assert.equal(servico.rejeicoes[0].retornoCampo, true);

  const headers = sheet
    .getRange(1, 1, 1, gas.internals.HEADERS.length)
    .getValues()[0]
    .map((value) => String(value).trim());
  assert.equal(headers.join('|'), gas.internals.HEADERS.join('|'));

  const spreadsheet = gas.internals.getSpreadsheet_();
  const checklistRows = spreadsheet
    .getSheetByName('Checklist')
    .getRange(2, 1, 1, 4)
    .getValues()[0];
  assert.equal(checklistRows[0], 'servico-legado-json');
  assert.equal(checklistRows[1], 'MOS');
  assert.equal(parseBooleanForTest(checklistRows[2]), true);
});

test('configura tarefas do checklist com ordem, SLA e exigência de anexo', () => {
  const gas = createGas();
  const config = gas.api.obterConfiguracoes();
  const saved = gas.api.salvarConfiguracoes({
    ...config,
    checklist: [
      { id: 'RFA', label: 'RFA', requerAnexo: false, slaDias: 2 },
      { id: 'VALIDACAO', label: 'Validação final', requerAnexo: true, slaDias: 5 },
      { id: 'MOS', label: 'MOS', requerAnexo: true, slaDias: 1 },
    ],
  });

  assert.equal(
    saved.checklist.map((item) => item.label).join('|'),
    'RFA|Validação final|MOS'
  );
  assert.equal(saved.checklist[1].requerAnexo, true);
  assert.equal(saved.checklist[1].slaDias, 5);

  const configSheet = gas.internals
    .getSpreadsheet_()
    .getSheetByName('Configuracoes');
  const configHeaders = configSheet
    .getRange(1, 1, 1, gas.internals.CONFIG_HEADERS.length)
    .getValues()[0];

  assert.equal(configHeaders.includes('slaDias'), true);

  const criado = gas.api.criarServico(VALID_PAYLOAD);

  assert.equal(
    criado.checklist.map((item) => item.label).join('|'),
    'RFA|Validação final|MOS'
  );
  assert.equal(criado.checklist[1].requerAnexo, true);
  assert.equal(criado.checklist[1].slaDias, 5);
  assert.equal(criado.checklist[0].slaDias, 2);

  expectThrows(
    () => gas.api.atualizarChecklist(criado.id, 'VALIDACAO', true),
    /Anexe um documento/
  );

  gas.api.anexarArquivo(criado.id, 'TSSR', {
    nome: 'documento.pdf',
    mimeType: 'application/pdf',
    base64: Buffer.from('x').toString('base64'),
  });

  const marcado = gas.api.atualizarChecklist(
    criado.id,
    'VALIDACAO',
    true
  );

  assert.equal(marcado.checklist[1].concluido, true);
  assert.equal(marcado.checklist[1].slaDias, 5);
});

test('rejeita SLA de checklist inválido', () => {
  const gas = createGas();
  const config = gas.api.obterConfiguracoes();

  expectThrows(
    () =>
      gas.api.salvarConfiguracoes({
        ...config,
        checklist: [
          { id: 'MOS', label: 'MOS', requerAnexo: false, slaDias: 0 },
        ],
      }),
    /entre 1 e 365 dias úteis/
  );

  expectThrows(
    () =>
      gas.api.salvarConfiguracoes({
        ...config,
        checklist: [
          { id: 'MOS', label: 'MOS', requerAnexo: false, slaDias: 'abc' },
        ],
      }),
    /número inteiro de dias úteis/
  );
});

test('remove tarefas do checklist ao salvar a configuração', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);
  const config = gas.api.obterConfiguracoes();

  gas.api.salvarConfiguracoes({
    ...config,
    checklist: [
      { id: 'MOS', label: 'MOS', requerAnexo: false },
      { id: 'RFA', label: 'RFA', requerAnexo: false },
    ],
  });

  const servico = gas.api
    .listarServicos()
    .find((item) => item.id === criado.id);

  assert.equal(
    servico.checklist.map((item) => item.id).join('|'),
    'MOS|RFA'
  );

  const checklistSheet = gas.internals
    .getSpreadsheet_()
    .getSheetByName('Checklist');

  assert.equal(checklistSheet.getLastRow(), 3);
});

test('registra e remove comentários', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);

  assert.equal(criado.comentarios.length, 0);

  const comComentario = gas.api.adicionarComentario(criado.id, {
    texto: '  Primeiro comentário  ',
  });

  assert.equal(comComentario.comentarios.length, 1);
  assert.equal(comComentario.comentarios[0].texto, 'Primeiro comentário');
  assert.equal(
    comComentario.comentarios[0].autorEmail,
    'teste@aflengenharia.com'
  );
  assert.ok(comComentario.comentarios[0].criadoEm);

  const salvo = gas.api.obterServico(criado.id);
  assert.equal(salvo.comentarios.length, 1);
  assert.equal(salvo.comentarios[0].texto, 'Primeiro comentário');
  assert.equal(salvo.comentarios[0].autorEmail, 'teste@aflengenharia.com');

  const atualizado = gas.api.atualizarServico(criado.id, {
    ...VALID_PAYLOAD,
    nome: 'Serviço com comentários',
  });

  assert.equal(atualizado.comentarios.length, 1);

  const removido = gas.api.removerComentario(
    criado.id,
    comComentario.comentarios[0].id
  );

  assert.equal(removido.comentarios.length, 0);
});

test('rejeita comentário vazio ou inexistente', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);

  expectThrows(
    () => gas.api.adicionarComentario(criado.id, { texto: '   ' }),
    /Informe o comentário/
  );
  expectThrows(
    () => gas.api.removerComentario(criado.id, 'nao-existe'),
    /Comentário não encontrado/
  );
});

test('remove os comentários ao excluir o serviço', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);

  gas.api.adicionarComentario(criado.id, { texto: 'Comentário' });
  gas.api.excluirServico(criado.id);

  const sheet = gas.internals
    .getSpreadsheet_()
    .getSheetByName('Comentarios');

  assert.equal(sheet.getLastRow(), 1);
});

test('lê comentários antigos sem e-mail do autor', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);
  gas.api.obterServico(criado.id);

  const sheet = gas.internals
    .getSpreadsheet_()
    .getSheetByName('Comentarios');

  sheet
    .getRange(1, 1, 1, 4)
    .setValues([['id', 'servicoId', 'texto', 'criadoEm']]);
  sheet
    .getRange(2, 1, 1, 4)
    .setValues([
      [
        'comentario-antigo',
        criado.id,
        'Comentário antigo',
        '2026-01-01T10:00:00.000Z',
      ],
    ]);

  const servico = gas.api.obterServico(criado.id);

  assert.equal(servico.comentarios.length, 1);
  assert.equal(servico.comentarios[0].texto, 'Comentário antigo');
  assert.equal(servico.comentarios[0].autorEmail, '');
  assert.equal(
    servico.comentarios[0].criadoEm,
    '2026-01-01T10:00:00.000Z'
  );
});

test('exporta serviços com checklist e anexos', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);

  gas.api.anexarArquivo(criado.id, 'TSSR', {
    nome: 'relatorio.pdf',
    mimeType: 'application/pdf',
    base64: Buffer.from('x').toString('base64'),
  });
  gas.api.atualizarChecklist(
    criado.id,
    'MOS',
    true,
    '2026-12-01T12:00:00.000Z'
  );

  const exportados = gas.api.exportarServicos();

  assert.equal(exportados.length, 1);
  assert.equal(exportados[0].checklist[0].concluido, true);
  assert.equal(exportados[0].anexos.length, 1);
  assert.equal(exportados[0].anexos[0].nome, 'relatorio.pdf');
});

test('a listagem retorna o resumo e os detalhes ficam sob demanda', () => {
  const gas = createGas();
  const criado = gas.api.criarServico(VALID_PAYLOAD);

  gas.api.anexarArquivo(criado.id, 'TSSR', {
    nome: 'relatorio.pdf',
    mimeType: 'application/pdf',
    base64: Buffer.from('x').toString('base64'),
  });
  gas.api.adicionarRejeicao(criado.id, {
    motivo: 'Pendência',
    prazo: '2026-12-20',
    retornoCampo: false,
  });
  gas.api.adicionarComentario(criado.id, { texto: 'Comentário' });

  const resumo = gas.api.listarServicos()[0];

  assert.equal(resumo.anexos, undefined);
  assert.equal(resumo.rejeicoes, undefined);
  assert.equal(resumo.comentarios, undefined);
  assert.equal(resumo.checklist.length, 3);

  const completo = gas.api.obterServico(criado.id);

  assert.equal(completo.anexos.length, 1);
  assert.equal(completo.rejeicoes.length, 1);
  assert.equal(completo.comentarios.length, 1);
});

function parseBooleanForTest(value) {
  return value === true || value === 'true' || value === 'TRUE';
}
