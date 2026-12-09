import { CHECKLIST_ITEMS, DEFAULT_CONFIG, EMPTY_SERVICE } from './constants.js';
import { parseCoordinateInput } from './utils.js';

const STORAGE_KEY = 'gestao-servicos:mock:v1';
const CONFIG_KEY = 'gestao-servicos:config:v1';
const LATENCY = 250;
const MOCK_ANEXO_MAX_BYTES = 2 * 1024 * 1024;
const TIPOS_ANEXO = ['TSSR', 'DOC-D', 'DWG'];
const MOCK_USER_EMAIL = 'dev@local';

function delay(value) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), LATENCY);
  });
}

function nowMinusDays(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function seed() {
  return [
    {
      id: 'svc-portal-documentacao',
      nome: 'Portal de Documentação',
      descricao: 'Portal central com guias, normas e documentação técnica.',
      categoria: 'Aplicação',
      responsavel: 'Time de Plataforma',
      status: 'Ativo',
      criticidade: 'Média',
      criadoEm: nowMinusDays(120),
      atualizadoEm: nowMinusDays(2),
      aflCode: 'AFL-DOC-001',
      oc: 'OC-2026-001',
      osFamEntrega: 'OS-450001',
      osFamInstalacao: 'OS-450002',
      osFamPanoramica: 'OS-450003',
      responsavelTecnico: 'Carlos Mendes',
      responsavelAnalista: 'Ana Souza',
      siteId: 'SITE-SP-001',
      endId: 'END-SP-1001',
      idDetentora: 'DET-001',
      detentora: 'Nokia',
      latitude: '-23.5614',
      longitude: '-46.6559',
    },
    {
      id: 'svc-api-sap',
      nome: 'API de Integração SAP',
      descricao: 'Camada de integração entre os sistemas internos e o SAP.',
      categoria: 'Integração',
      responsavel: 'Time de Integrações',
      status: 'Em manutenção',
      criticidade: 'Alta',
      criadoEm: nowMinusDays(240),
      atualizadoEm: nowMinusDays(1),
      aflCode: 'AFL-SAP-002',
      oc: 'OC-2026-002',
      osFamEntrega: 'OS-450010',
      osFamInstalacao: 'OS-450011',
      osFamPanoramica: '',
      responsavelTecnico: 'Rafael Lima',
      responsavelAnalista: 'Juliana Alves',
      siteId: 'SITE-SP-002',
      endId: 'END-SP-1002',
      idDetentora: 'DET-002',
      detentora: 'Nokia',
      latitude: '-23.5505',
      longitude: '-46.6333',
    },
    {
      id: 'svc-data-lake',
      nome: 'Data Lake Corporativo',
      descricao: 'Repositório central de dados analíticos da organização.',
      categoria: 'Dados',
      responsavel: 'Time de Dados',
      status: 'Em desenvolvimento',
      criticidade: 'Alta',
      criadoEm: nowMinusDays(90),
      atualizadoEm: nowMinusDays(5),
      aflCode: 'AFL-DATA-003',
      oc: '',
      osFamEntrega: 'OS-450020',
      osFamInstalacao: '',
      osFamPanoramica: 'OS-450022',
      responsavelTecnico: 'Bruno Costa',
      responsavelAnalista: 'Marina Rocha',
      siteId: 'SITE-RJ-001',
      endId: 'END-RJ-2001',
      idDetentora: 'DET-003',
      detentora: 'AFL Engenharia',
    },
    {
      id: 'svc-vpn',
      nome: 'VPN Corporativa',
      descricao: 'Acesso remoto seguro à rede corporativa.',
      categoria: 'Infraestrutura',
      responsavel: 'Time de Redes',
      status: 'Ativo',
      criticidade: 'Alta',
      criadoEm: nowMinusDays(400),
      atualizadoEm: nowMinusDays(12),
      aflCode: 'AFL-VPN-004',
      oc: 'OC-2025-114',
      osFamEntrega: 'OS-440100',
      osFamInstalacao: 'OS-440101',
      osFamPanoramica: 'OS-440102',
      responsavelTecnico: 'Diego Santos',
      responsavelAnalista: 'Patrícia Nunes',
      siteId: 'SITE-MG-001',
      endId: 'END-MG-3001',
      idDetentora: 'DET-004',
      detentora: 'Nokia',
    },
    {
      id: 'svc-monitoramento',
      nome: 'Monitoramento de Aplicações',
      descricao: 'Observabilidade de disponibilidade, logs e métricas.',
      categoria: 'Infraestrutura',
      responsavel: 'SRE',
      status: 'Ativo',
      criticidade: 'Média',
      criadoEm: nowMinusDays(180),
      atualizadoEm: nowMinusDays(3),
      aflCode: 'AFL-MON-005',
      oc: 'OC-2026-005',
      osFamEntrega: 'OS-450200',
      osFamInstalacao: 'OS-450201',
      osFamPanoramica: 'OS-450202',
      responsavelTecnico: 'Eduardo Silva',
      responsavelAnalista: 'Camila Reis',
      siteId: 'SITE-PR-001',
      endId: 'END-PR-4001',
      idDetentora: 'DET-005',
      detentora: 'AFL Engenharia',
    },
  ];
}

function read() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    // Em caso de armazenamento indisponível, mantém os dados apenas em memória.
  }

  const initial = seed();
  write(initial);
  return initial;
}

function write(services) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(services));
  } catch (error) {
    // Sem localStorage o modo de desenvolvimento continua funcionando na sessão.
  }
}

function cloneConfig(config) {
  return {
    categorias: [...config.categorias],
    status: [...config.status],
    criticidades: [...config.criticidades],
    projetos: [...(config.projetos || [])],
    responsaveis: [...(config.responsaveis || [])],
    responsaveisTecnicos: [...(config.responsaveisTecnicos || [])],
    responsaveisAnalistas: [...(config.responsaveisAnalistas || [])],
    checklist: (config.checklist || []).map((item) => ({ ...item })),
  };
}

function gerarIdTarefa(label, usados) {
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

function normalizarItemChecklist(item, usados) {
  const objeto = item && typeof item === 'object';
  const label = String(
    objeto ? item.label || item.valor || '' : item || ''
  ).trim();

  if (!label) {
    return null;
  }

  let id = String(objeto && item.id ? item.id : '')
    .trim()
    .toUpperCase();

  if (!id) {
    id = gerarIdTarefa(label, usados);
  }
  if (usados.indexOf(id) !== -1) {
    id = gerarIdTarefa(label, usados);
  }

  usados.push(id);

  return {
    id,
    label,
    requerAnexo: Boolean(objeto && item.requerAnexo),
  };
}

function readConfig() {
  const padrao = cloneConfig(DEFAULT_CONFIG);

  try {
    const stored = window.localStorage.getItem(CONFIG_KEY);

    if (stored) {
      const parsed = JSON.parse(stored);
      [
        'categorias',
        'status',
        'criticidades',
        'projetos',
        'responsaveis',
        'responsaveisTecnicos',
        'responsaveisAnalistas',
      ].forEach((tipo) => {
        if (Array.isArray(parsed[tipo]) && parsed[tipo].length > 0) {
          padrao[tipo] = parsed[tipo];
        }
      });

      if (Array.isArray(parsed.checklist)) {
        const usados = [];
        padrao.checklist = parsed.checklist
          .map((item) => normalizarItemChecklist(item, usados))
          .filter(Boolean);
      }
    }
  } catch (error) {
    // Mantém os valores padrão.
  }

  return padrao;
}

function writeConfig(config) {
  try {
    window.localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch (error) {
    // Mantém a configuração apenas na sessão.
  }
}

const CONFIG_LABELS = {
  categorias: 'Categorias',
  status: 'Status',
  criticidades: 'Criticidades',
  projetos: 'Projetos',
  responsaveis: 'Responsáveis',
  responsaveisTecnicos: 'Responsáveis técnicos',
  responsaveisAnalistas: 'Responsáveis analistas',
  checklist: 'Checklist',
};
const CONFIG_OBRIGATORIOS = ['categorias', 'status', 'criticidades'];
const CONFIG_EM_USO = ['categorias', 'status', 'criticidades', 'projetos'];

function normalizeConfigChecklist(value) {
  const itens = Array.isArray(value) ? value : [];
  const usados = [];
  const vistos = new Set();
  const resultado = [];

  itens.forEach((item) => {
    const normalizado = normalizarItemChecklist(item, usados);

    if (!normalizado) {
      return;
    }
    if (normalizado.label.length > 80) {
      throw new Error(
        'As tarefas do checklist devem ter no máximo 80 caracteres.'
      );
    }

    const chave = normalizado.label.toLocaleLowerCase('pt-BR');

    if (vistos.has(chave)) {
      throw new Error(
        `A tarefa "${normalizado.label}" está duplicada em Checklist.`
      );
    }

    vistos.add(chave);
    resultado.push(normalizado);
  });

  return resultado;
}

function normalizeConfig(config) {
  const normalizada = {};

  Object.keys(CONFIG_LABELS).forEach((tipo) => {
    if (tipo === 'checklist') {
      normalizada[tipo] = normalizeConfigChecklist(config && config[tipo]);
      return;
    }

    const values = Array.isArray(config && config[tipo]) ? config[tipo] : [];
    const seen = new Set();
    const result = [];

    values.forEach((item) => {
      const value = String(item || '').trim();

      if (!value) {
        return;
      }
      if (value.length > 80) {
        throw new Error(
          `As opções de ${CONFIG_LABELS[tipo]} devem ter no máximo 80 caracteres.`
        );
      }

      const key = value.toLocaleLowerCase('pt-BR');

      if (seen.has(key)) {
        throw new Error(
          `A opção "${value}" está duplicada em ${CONFIG_LABELS[tipo]}.`
        );
      }

      seen.add(key);
      result.push(value);
    });

    if (result.length === 0 && CONFIG_OBRIGATORIOS.includes(tipo)) {
      throw new Error(
        `Inclua pelo menos uma opção em ${CONFIG_LABELS[tipo]}.`
      );
    }

    normalizada[tipo] = result;
  });

  return normalizada;
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `svc-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function defaultChecklist(config = readConfig()) {
  return (config.checklist || []).map((item) => ({
    id: item.id,
    label: item.label,
    requerAnexo: Boolean(item.requerAnexo),
    concluido: false,
    concluidoEm: '',
  }));
}

function normalizeChecklist(value, config = readConfig()) {
  const existentes = Array.isArray(value) ? value : [];

  return (config.checklist || []).map((item) => {
    const encontrado = existentes.find(
      (atual) => atual && atual.id === item.id
    );

    return {
      id: item.id,
      label: item.label,
      requerAnexo: Boolean(item.requerAnexo),
      concluido: Boolean(encontrado && encontrado.concluido),
      concluidoEm:
        encontrado && encontrado.concluido
          ? String(encontrado.concluidoEm || '')
          : '',
    };
  });
}

function normalizePrazo(value) {
  const text = String(value || '').trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new Error('Informe um prazo de resolução válido.');
  }

  const [year, month, day] = text.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error('Informe um prazo de resolução válido.');
  }

  return text;
}

function normalizeDataCronograma(value) {
  const data = normalizePrazo(value);
  const [year, month, day] = data.split('-').map(Number);
  const diaSemana = new Date(
    Date.UTC(year, month - 1, day)
  ).getUTCDay();

  if (diaSemana === 0 || diaSemana === 6) {
    throw new Error(
      'O cronograma aceita apenas atividades de segunda a sexta.'
    );
  }

  return data;
}

function normalizeCoordinate(value, limit, axis, name) {
  const parsed = parseCoordinateInput(value, axis);

  if (parsed === null) {
    return '';
  }

  if (!Number.isFinite(parsed) || parsed < -limit || parsed > limit) {
    throw new Error(
      `Informe uma ${name} válida em decimal (-23.5505) ou graus (23°33'01.8"S).`
    );
  }

  return String(parsed);
}

function normalize(payload) {
  const service = { ...EMPTY_SERVICE, ...payload };
  const latitude = normalizeCoordinate(service.latitude, 90, 'lat', 'latitude');
  const longitude = normalizeCoordinate(
    service.longitude,
    180,
    'lng',
    'longitude'
  );

  if (Boolean(latitude) !== Boolean(longitude)) {
    throw new Error('Informe a latitude e a longitude juntas.');
  }

  return {
    nome: service.nome.trim(),
    descricao: service.descricao.trim(),
    categoria: service.categoria,
    responsavel: service.responsavel.trim(),
    status: service.status,
    criticidade: service.criticidade,
    aflCode: service.aflCode.trim(),
    oc: service.oc.trim(),
    osFamEntrega: service.osFamEntrega.trim(),
    osFamInstalacao: service.osFamInstalacao.trim(),
    osFamPanoramica: service.osFamPanoramica.trim(),
    responsavelTecnico: service.responsavelTecnico.trim(),
    responsavelAnalista: service.responsavelAnalista.trim(),
    siteId: service.siteId.trim(),
    endId: service.endId.trim(),
    idDetentora: service.idDetentora.trim(),
    detentora: service.detentora.trim(),
    projeto: service.projeto.trim(),
    latitude,
    longitude,
  };
}

export const mockApi = {
  async obterConfiguracoes() {
    return delay(cloneConfig(readConfig()));
  },

  async salvarConfiguracoes(config) {
    const normalizada = normalizeConfig(config);
    const services = read();
    const campos = {
      categorias: 'categoria',
      status: 'status',
      criticidades: 'criticidade',
      projetos: 'projeto',
    };
    const emUso = [];

    CONFIG_EM_USO.forEach((tipo) => {
      const permitidos = new Set(normalizada[tipo]);
      const usados = new Set(
        services
          .map((service) => service[campos[tipo]])
          .filter((value) => value && !permitidos.has(value))
      );

      if (usados.size > 0) {
        emUso.push(
          `${CONFIG_LABELS[tipo]}: ${Array.from(usados).join(', ')}`
        );
      }
    });

    if (emUso.length > 0) {
      throw new Error(
        `Não é possível remover opções em uso por serviços cadastrados. ${emUso.join('; ')}`
      );
    }

    writeConfig(normalizada);
    return delay(cloneConfig(normalizada));
  },

  async listar() {
    const config = readConfig();

    return delay(
      read()
        .map((service) => ({
          ...service,
          checklist: normalizeChecklist(service.checklist, config),
        }))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    );
  },

  async criar(payload) {
    const services = read();
    const config = readConfig();
    const now = new Date().toISOString();
    const service = {
      id: createId(),
      ...normalize(payload),
      anexos: [],
      checklist: defaultChecklist(config),
      rejeicoes: [],
      comentarios: [],
      cronograma: [],
      criadoEm: now,
      atualizadoEm: now,
    };

    write([...services, service]);
    return delay(service);
  },

  async atualizar(id, payload) {
    const services = read();
    const index = services.findIndex((service) => service.id === id);

    if (index === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const config = readConfig();
    const updated = {
      ...services[index],
      ...normalize(payload),
      checklist: normalizeChecklist(services[index].checklist, config),
      atualizadoEm: new Date().toISOString(),
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async excluir(id) {
    const services = read();
    const next = services.filter((service) => service.id !== id);

    if (next.length === services.length) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    write(next);
    return delay({ id });
  },

  async anexar(servicoId, tipo, arquivo) {
    const tipoAnexo = String(tipo || '').trim().toUpperCase();

    if (!TIPOS_ANEXO.includes(tipoAnexo)) {
      throw new Error('Tipo de anexo inválido. Use TSSR, DOC-D ou DWG.');
    }
    if (!arquivo || !arquivo.nome || !arquivo.base64) {
      throw new Error('Arquivo não informado.');
    }

    const bytes = Math.floor((arquivo.base64.length * 3) / 4);

    if (bytes > MOCK_ANEXO_MAX_BYTES) {
      throw new Error(
        'No modo de desenvolvimento, use arquivos de até 2 MB por anexo.'
      );
    }

    const services = read();
    const index = services.findIndex((service) => service.id === servicoId);

    if (index === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const service = services[index];
    const anexos = Array.isArray(service.anexos) ? service.anexos.slice() : [];
    const mimeType = arquivo.mimeType || 'application/octet-stream';
    const anexo = {
      id: createId(),
      tipo: tipoAnexo,
      nome: String(arquivo.nome).slice(0, 200),
      url: `data:${mimeType};base64,${arquivo.base64}`,
      tamanho: bytes,
      mimeType,
      criadoEm: new Date().toISOString(),
    };
    const updated = {
      ...service,
      anexos: anexos.concat(anexo),
      atualizadoEm: new Date().toISOString(),
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async removerAnexo(servicoId, anexoId) {
    const services = read();
    const index = services.findIndex((service) => service.id === servicoId);

    if (index === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const service = services[index];
    const anexos = Array.isArray(service.anexos) ? service.anexos : [];
    const restantes = anexos.filter((anexo) => anexo.id !== anexoId);

    if (restantes.length === anexos.length) {
      throw new Error('Anexo não encontrado. Atualize a página e tente novamente.');
    }

    const updated = {
      ...service,
      anexos: restantes,
      atualizadoEm: new Date().toISOString(),
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async atualizarChecklist(servicoId, itemId, concluido) {
    const tarefaId = String(itemId || '').trim().toUpperCase();
    const config = readConfig();
    const itemConfig = (config.checklist || []).find(
      (item) => item.id === tarefaId
    );

    if (!itemConfig) {
      throw new Error('Tarefa de checklist inválida.');
    }

    const services = read();
    const index = services.findIndex((service) => service.id === servicoId);

    if (index === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const service = services[index];
    const temAnexo =
      Array.isArray(service.anexos) && service.anexos.length > 0;

    if (concluido && itemConfig.requerAnexo && !temAnexo) {
      throw new Error(
        'Anexe um documento ao serviço antes de concluir esta tarefa do checklist.'
      );
    }

    const agora = new Date().toISOString();
    const checklist = normalizeChecklist(service.checklist, config).map(
      (item) =>
        item.id === tarefaId
          ? {
              ...item,
              concluido: Boolean(concluido),
              concluidoEm: concluido ? agora : '',
            }
          : item
    );
    const updated = {
      ...service,
      checklist,
      atualizadoEm: agora,
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async adicionarRejeicao(servicoId, payload) {
    const motivo = String((payload && payload.motivo) || '').trim().slice(0, 500);

    if (!motivo) {
      throw new Error('Informe o motivo da rejeição.');
    }

    const prazo = normalizePrazo(payload && payload.prazo);
    const services = read();
    const index = services.findIndex((service) => service.id === servicoId);

    if (index === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const service = services[index];
    const agora = new Date().toISOString();
    const rejeicoes = Array.isArray(service.rejeicoes)
      ? service.rejeicoes.slice()
      : [];
    const rejeicao = {
      id: createId(),
      motivo,
      prazo,
      retornoCampo: Boolean(payload && payload.retornoCampo),
      status: 'Pendente',
      criadoEm: agora,
      resolvidoEm: '',
    };
    const updated = {
      ...service,
      rejeicoes: rejeicoes.concat(rejeicao),
      atualizadoEm: agora,
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async resolverRejeicao(servicoId, rejeicaoId) {
    const services = read();
    const index = services.findIndex((service) => service.id === servicoId);

    if (index === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const service = services[index];
    const rejeicoes = Array.isArray(service.rejeicoes)
      ? service.rejeicoes
      : [];
    const encontrada = rejeicoes.some((item) => item.id === rejeicaoId);

    if (!encontrada) {
      throw new Error('Rejeição não encontrada. Atualize a página e tente novamente.');
    }

    const agora = new Date().toISOString();
    const updated = {
      ...service,
      rejeicoes: rejeicoes.map((item) =>
        item.id === rejeicaoId
          ? { ...item, status: 'Resolvida', resolvidoEm: agora }
          : item
      ),
      atualizadoEm: agora,
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async removerRejeicao(servicoId, rejeicaoId) {
    const services = read();
    const index = services.findIndex((service) => service.id === servicoId);

    if (index === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const service = services[index];
    const rejeicoes = Array.isArray(service.rejeicoes)
      ? service.rejeicoes
      : [];
    const restantes = rejeicoes.filter((item) => item.id !== rejeicaoId);

    if (restantes.length === rejeicoes.length) {
      throw new Error('Rejeição não encontrada. Atualize a página e tente novamente.');
    }

    const updated = {
      ...service,
      rejeicoes: restantes,
      atualizadoEm: new Date().toISOString(),
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async adicionarComentario(servicoId, payload) {
    const texto = String((payload && payload.texto) || '').trim().slice(0, 1000);

    if (!texto) {
      throw new Error('Informe o comentário.');
    }

    const services = read();
    const index = services.findIndex((service) => service.id === servicoId);

    if (index === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const service = services[index];
    const agora = new Date().toISOString();
    const comentarios = Array.isArray(service.comentarios)
      ? service.comentarios.slice()
      : [];
    const comentario = {
      id: createId(),
      texto,
      autorEmail: MOCK_USER_EMAIL,
      criadoEm: agora,
    };
    const updated = {
      ...service,
      comentarios: comentarios.concat(comentario),
      atualizadoEm: agora,
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async removerComentario(servicoId, comentarioId) {
    const services = read();
    const index = services.findIndex((service) => service.id === servicoId);

    if (index === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const service = services[index];
    const comentarios = Array.isArray(service.comentarios)
      ? service.comentarios
      : [];
    const restantes = comentarios.filter(
      (item) => item.id !== comentarioId
    );

    if (restantes.length === comentarios.length) {
      throw new Error('Comentário não encontrado. Atualize a página e tente novamente.');
    }

    const updated = {
      ...service,
      comentarios: restantes,
      atualizadoEm: new Date().toISOString(),
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async adicionarEventoCronograma(servicoId, payload) {
    const titulo = String((payload && payload.titulo) || '')
      .trim()
      .slice(0, 160);

    if (!titulo) {
      throw new Error('Informe o título da atividade.');
    }

    const descricao = String((payload && payload.descricao) || '')
      .trim()
      .slice(0, 500);
    const data = normalizeDataCronograma(payload && payload.data);
    const services = read();
    const index = services.findIndex((service) => service.id === servicoId);

    if (index === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const service = services[index];
    const agora = new Date().toISOString();
    const cronograma = Array.isArray(service.cronograma)
      ? service.cronograma.slice()
      : [];
    const evento = {
      id: createId(),
      titulo,
      descricao,
      data,
      criadoEm: agora,
    };
    const updated = {
      ...service,
      cronograma: cronograma.concat(evento),
      atualizadoEm: agora,
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async removerEventoCronograma(servicoId, eventoId) {
    const services = read();
    const index = services.findIndex((service) => service.id === servicoId);

    if (index === -1) {
      throw new Error('Serviço não encontrado. Atualize a página e tente novamente.');
    }

    const service = services[index];
    const cronograma = Array.isArray(service.cronograma)
      ? service.cronograma
      : [];
    const restantes = cronograma.filter((item) => item.id !== eventoId);

    if (restantes.length === cronograma.length) {
      throw new Error('Atividade não encontrada. Atualize a página e tente novamente.');
    }

    const updated = {
      ...service,
      cronograma: restantes,
      atualizadoEm: new Date().toISOString(),
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },
};
