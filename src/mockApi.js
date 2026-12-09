import { DEFAULT_CONFIG, EMPTY_SERVICE } from './constants.js';

const STORAGE_KEY = 'gestao-servicos:mock:v1';
const CONFIG_KEY = 'gestao-servicos:config:v1';
const LATENCY = 250;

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
    responsaveis: [...(config.responsaveis || [])],
    responsaveisTecnicos: [...(config.responsaveisTecnicos || [])],
    responsaveisAnalistas: [...(config.responsaveisAnalistas || [])],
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
        'responsaveis',
        'responsaveisTecnicos',
        'responsaveisAnalistas',
      ].forEach((tipo) => {
        if (Array.isArray(parsed[tipo]) && parsed[tipo].length > 0) {
          padrao[tipo] = parsed[tipo];
        }
      });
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
  responsaveis: 'Responsáveis',
  responsaveisTecnicos: 'Responsáveis técnicos',
  responsaveisAnalistas: 'Responsáveis analistas',
};
const CONFIG_OBRIGATORIOS = ['categorias', 'status', 'criticidades'];

function normalizeConfig(config) {
  const normalizada = {};

  Object.keys(CONFIG_LABELS).forEach((tipo) => {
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

function normalize(payload) {
  const service = { ...EMPTY_SERVICE, ...payload };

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
    };
    const emUso = [];

    CONFIG_OBRIGATORIOS.forEach((tipo) => {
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
    return delay(
      read().slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    );
  },

  async criar(payload) {
    const services = read();
    const now = new Date().toISOString();
    const service = {
      id: createId(),
      ...normalize(payload),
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

    const updated = {
      ...services[index],
      ...normalize(payload),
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
};
