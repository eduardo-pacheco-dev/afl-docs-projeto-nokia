import {
  DEFAULT_CONFIG,
  EMPTY_SERVICE,
  TIMES_AVALIACAO,
} from './constants';
import { CONFIG_SERVICE_FIELDS } from './domain/catalog';
import {
  cloneConfig,
  CONFIG_LABELS,
  CONFIG_IN_USE,
  normalizeConfig,
} from './domain/config';
import {
  defaultChecklist,
  normalizeChecklistConfigItem,
  normalizeServiceChecklist,
} from './domain/checklist';
import type {
  AppConfig,
  Comment,
  CurrentUser,
  FilePayload,
  ImportChecklistItem,
  ImportResult,
  ImportRow,
  Rejection,
  Service,
  ServicePayload,
} from './types';
import {
  getErrorMessage,
  parseCoordinateInput,
  parseIsoDate,
  readStorage,
  writeStorage,
} from './utils';

const STORAGE_KEY = 'gestao-servicos:mock:v1';
const CONFIG_KEY = 'gestao-servicos:config:v1';
const LATENCY = 250;
const MOCK_ANEXO_MAX_BYTES = 2 * 1024 * 1024;
const TIPOS_ANEXO = [
  'TSSR',
  'DOC-D',
  'DWG',
  'NOTA-FISCAL',
  'FAM-ENTREGA',
  'FAM-INSTALACAO',
  'FAM-PANORAMICA',
];
const MOCK_USER_EMAIL = 'dev@local';

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), LATENCY);
  });
}

function nowMinusDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function createId(): string {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }

  return `svc-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

type BaseServiceInput = Omit<
  Service,
  | 'projeto'
  | 'criadoEm'
  | 'atualizadoEm'
  | 'latitude'
  | 'longitude'
  | 'rom'
  | 'timeAvaliacao'
  | 'dataInicioPlanejada'
> &
  Partial<
    Pick<
      Service,
      | 'projeto'
      | 'criadoEm'
      | 'atualizadoEm'
      | 'latitude'
      | 'longitude'
      | 'rom'
      | 'timeAvaliacao'
      | 'dataInicioPlanejada'
    >
  >;

function baseService(service: BaseServiceInput): Service {
  return {
    projeto: '',
    criadoEm: '',
    atualizadoEm: '',
    latitude: '',
    longitude: '',
    rom: '',
    timeAvaliacao: '',
    dataInicioPlanejada: '',
    ...service,
  };
}

function seed(): Service[] {
  return [
    baseService({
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
    }),
    baseService({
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
    }),
    baseService({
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
    }),
    baseService({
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
    }),
    baseService({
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
    }),
  ];
}

function read(): Service[] {
  const stored = readStorage(STORAGE_KEY);

  if (stored) {
    try {
      const parsed: unknown = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed as Service[];
      }
    } catch {
      // Em caso de armazenamento inválido, recria a base inicial.
    }
  }

  const initial = seed();
  write(initial);
  return initial;
}

function write(services: Service[]): void {
  writeStorage(STORAGE_KEY, JSON.stringify(services));
}

function readConfig(): AppConfig {
  const padrao = cloneConfig(DEFAULT_CONFIG);
  const stored = readStorage(CONFIG_KEY);

  if (!stored) {
    return padrao;
  }

  try {
    const parsed = JSON.parse(stored) as Partial<AppConfig>;

    (
      [
        'categorias',
        'status',
        'criticidades',
        'projetos',
        'responsaveis',
        'responsaveisTecnicos',
        'responsaveisAnalistas',
      ] as const
    ).forEach((tipo) => {
      if (Array.isArray(parsed[tipo]) && parsed[tipo].length > 0) {
        padrao[tipo] = parsed[tipo] as string[];
      }
    });

    if (Array.isArray(parsed.checklist)) {
      const usados: string[] = [];
      padrao.checklist = parsed.checklist
        .map((item) => normalizeChecklistConfigItem(item, usados))
        .filter((item) => item !== null);
    }
  } catch {
    // Mantém os valores padrão.
  }

  return padrao;
}

function writeConfig(config: AppConfig): void {
  writeStorage(CONFIG_KEY, JSON.stringify(config));
}

function normalizePrazo(value: unknown): string {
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

function normalizeCoordinate(
  value: string,
  limit: number,
  axis: 'lat' | 'lng',
  name: string
): string {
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

function normalize(payload: ServicePayload): ServicePayload {
  const service: ServicePayload = { ...EMPTY_SERVICE, ...payload };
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

  const timeAvaliacao = String(service.timeAvaliacao || '')
    .trim()
    .toUpperCase();

  if (timeAvaliacao && !TIMES_AVALIACAO.includes(timeAvaliacao)) {
    throw new Error('Selecione um time de avaliação válido (DEC ou AFL).');
  }

  const dataInicioPlanejada = String(service.dataInicioPlanejada || '').trim();

  if (dataInicioPlanejada && !parseIsoDate(dataInicioPlanejada)) {
    throw new Error('Informe uma data planejada de início válida.');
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
    rom: service.rom.trim(),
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
    timeAvaliacao,
    dataInicioPlanejada,
    latitude,
    longitude,
  };
}

function validarOcUnica(
  services: Service[],
  oc: string,
  ignorarId?: string
): void {
  const chave = String(oc || '').trim().toUpperCase();

  if (!chave) {
    return;
  }

  const conflito = services.some(
    (service) =>
      service.id !== ignorarId &&
      String(service.oc || '').trim().toUpperCase() === chave
  );

  if (conflito) {
    throw new Error('Já existe um serviço com esta OC.');
  }
}

function aplicarChecklistImportadoMock(
  servicoId: string,
  itens?: ImportChecklistItem[]
): void {
  if (!Array.isArray(itens) || itens.length === 0) {
    return;
  }

  const services = read();
  const index = services.findIndex((service) => service.id === servicoId);

  if (index === -1) {
    return;
  }

  const config = readConfig();
  const atuais = normalizeServiceChecklist(services[index].checklist, config);
  const porId = new Map(
    itens.map((item) => [String(item.id || '').trim().toUpperCase(), item])
  );
  const checklist = atuais.map((item) => {
    const novo = porId.get(item.id.toUpperCase());

    if (!novo) {
      return item;
    }

    return {
      ...item,
      concluido: Boolean(novo.concluido),
      concluidoEm: novo.concluido ? String(novo.concluidoEm || '') : '',
    };
  });

  services[index] = {
    ...services[index],
    checklist,
    atualizadoEm: new Date().toISOString(),
  };
  write(services);
}

function serviceIndex(services: Service[], id: string): number {
  const index = services.findIndex((service) => service.id === id);

  if (index === -1) {
    throw new Error(
      'Serviço não encontrado. Atualize a página e tente novamente.'
    );
  }

  return index;
}

export const mockApi = {
  async obterUsuario(): Promise<CurrentUser> {
    return delay({ email: MOCK_USER_EMAIL });
  },

  async obterConfiguracoes(): Promise<AppConfig> {
    const config = cloneConfig(readConfig());
    const services = read();

    (
      ['categorias', 'status', 'criticidades', 'projetos'] as const
    ).forEach((tipo) => {
      const existentes = new Set(config[tipo]);

      services.forEach((service) => {
        const valor = String(
          service[CONFIG_SERVICE_FIELDS[tipo]] || ''
        ).trim();

        if (valor && !existentes.has(valor)) {
          existentes.add(valor);
          config[tipo].push(valor);
        }
      });
    });

    return delay(config);
  },

  async salvarConfiguracoes(config: AppConfig): Promise<AppConfig> {
    const normalizada = normalizeConfig(config);
    const services = read();
    const emUso: string[] = [];

    CONFIG_IN_USE.forEach((tipo) => {
      const permitidos = new Set(normalizada[tipo]);
      const usados = new Set(
        services
          .map((service) => String(service[CONFIG_SERVICE_FIELDS[tipo]] || ''))
          .filter((value) => value && !permitidos.has(value))
      );

      if (usados.size > 0) {
        emUso.push(`${CONFIG_LABELS[tipo]}: ${Array.from(usados).join(', ')}`);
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

  async listar(): Promise<Service[]> {
    const config = readConfig();

    return delay(
      read()
        .map((service) => {
          const resumo: Service = { ...service };

          delete resumo.anexos;
          delete resumo.rejeicoes;
          delete resumo.comentarios;

          return {
            ...resumo,
            checklist: normalizeServiceChecklist(service.checklist, config),
          };
        })
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    );
  },

  async obter(id: string): Promise<Service> {
    const services = read();
    const index = serviceIndex(services, id);
    const config = readConfig();
    const service = services[index];

    return delay({
      ...service,
      checklist: normalizeServiceChecklist(service.checklist, config),
    });
  },

  async exportar(): Promise<Service[]> {
    const config = readConfig();

    return delay(
      read()
        .map((service) => ({
          ...service,
          checklist: normalizeServiceChecklist(service.checklist, config),
        }))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    );
  },

  async criar(payload: ServicePayload): Promise<Service> {
    const services = read();
    const config = readConfig();
    const normalizado = normalize(payload);

    validarOcUnica(services, normalizado.oc);

    const now = new Date().toISOString();
    const service: Service = {
      id: createId(),
      ...normalizado,
      anexos: [],
      checklist: defaultChecklist(config),
      rejeicoes: [],
      comentarios: [],
      criadoEm: now,
      atualizadoEm: now,
    };

    write([...services, service]);
    return delay(service);
  },

  async atualizar(id: string, payload: ServicePayload): Promise<Service> {
    const services = read();
    const index = serviceIndex(services, id);
    const config = readConfig();
    const normalizado = normalize(payload);

    validarOcUnica(services, normalizado.oc, id);

    const updated: Service = {
      ...services[index],
      ...normalizado,
      checklist: normalizeServiceChecklist(
        services[index].checklist,
        config
      ),
      atualizadoEm: new Date().toISOString(),
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async excluir(id: string): Promise<{ id: string }> {
    const services = read();
    const next = services.filter((service) => service.id !== id);

    if (next.length === services.length) {
      throw new Error(
        'Serviço não encontrado. Atualize a página e tente novamente.'
      );
    }

    write(next);
    return delay({ id });
  },

  async importar(linhas: ImportRow[]): Promise<ImportResult> {
    if (!Array.isArray(linhas) || linhas.length === 0) {
      throw new Error('Nenhuma linha para importar.');
    }
    if (linhas.length > 1000) {
      throw new Error('Importe no máximo 1000 linhas por vez.');
    }

    const resultado: ImportResult = {
      criados: 0,
      atualizados: 0,
      erros: [],
    };
    const porOc = new Map<string, string>();

    read().forEach((service) => {
      const chave = String(service.oc || '').trim().toUpperCase();

      if (chave && !porOc.has(chave)) {
        porOc.set(chave, service.id);
      }
    });

    for (let index = 0; index < linhas.length; index += 1) {
      const linha = linhas[index];

      try {
        const chave = String(linha.oc || '').trim().toUpperCase();
        const alvoId = chave ? porOc.get(chave) : undefined;
        const payload: ServicePayload = { ...linha };

        delete (payload as Partial<ImportRow>).checklist;

        let salvo: Service;

        if (alvoId) {
          salvo = await mockApi.atualizar(alvoId, payload);
          resultado.atualizados += 1;
        } else {
          salvo = await mockApi.criar(payload);

          if (chave) {
            porOc.set(chave, salvo.id);
          }
          resultado.criados += 1;
        }

        aplicarChecklistImportadoMock(salvo.id, linha.checklist);
      } catch (error) {
        resultado.erros.push({
          linha: index + 2,
          mensagem: getErrorMessage(error, 'Falha ao importar a linha.'),
        });
      }
    }

    return delay(resultado);
  },

  async anexar(
    servicoId: string,
    tipo: string,
    arquivo: FilePayload
  ): Promise<Service> {
    const tipoAnexo = String(tipo || '').trim().toUpperCase();

    if (!TIPOS_ANEXO.includes(tipoAnexo)) {
      throw new Error(
        `Tipo de anexo inválido. Use ${TIPOS_ANEXO.join(', ')}.`
      );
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
    const index = serviceIndex(services, servicoId);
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
    const updated: Service = {
      ...service,
      anexos: anexos.concat(anexo),
      atualizadoEm: new Date().toISOString(),
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async removerAnexo(servicoId: string, anexoId: string): Promise<Service> {
    const services = read();
    const index = serviceIndex(services, servicoId);
    const service = services[index];
    const anexos = Array.isArray(service.anexos) ? service.anexos : [];
    const restantes = anexos.filter((anexo) => anexo.id !== anexoId);

    if (restantes.length === anexos.length) {
      throw new Error(
        'Anexo não encontrado. Atualize a página e tente novamente.'
      );
    }

    const updated: Service = {
      ...service,
      anexos: restantes,
      atualizadoEm: new Date().toISOString(),
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async atualizarChecklist(
    servicoId: string,
    itemId: string,
    concluido: boolean,
    concluidoEm?: string
  ): Promise<Service> {
    const tarefaId = String(itemId || '').trim().toUpperCase();
    const config = readConfig();
    const itemConfig = (config.checklist || []).find(
      (item) => item.id === tarefaId
    );

    if (!itemConfig) {
      throw new Error('Tarefa de checklist inválida.');
    }

    const services = read();
    const index = serviceIndex(services, servicoId);
    const service = services[index];
    const temAnexo =
      Array.isArray(service.anexos) && service.anexos.length > 0;

    if (concluido && itemConfig.requerAnexo && !temAnexo) {
      throw new Error(
        'Anexe um documento ao serviço antes de concluir esta tarefa do checklist.'
      );
    }

    const agora = new Date().toISOString();
    const dataConclusao = String(concluidoEm || '').trim();

    if (concluido && dataConclusao) {
      const parsed = new Date(dataConclusao);

      if (Number.isNaN(parsed.getTime())) {
        throw new Error('Informe uma data de conclusão válida.');
      }
    }

    const checklist = normalizeServiceChecklist(
      service.checklist,
      config
    ).map((item) =>
      item.id === tarefaId
        ? {
            ...item,
            concluido: Boolean(concluido),
            concluidoEm: concluido
              ? dataConclusao
                ? new Date(dataConclusao).toISOString()
                : agora
              : '',
          }
        : item
    );
    const updated: Service = {
      ...service,
      checklist,
      atualizadoEm: agora,
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async adicionarRejeicao(
    servicoId: string,
    payload: { motivo: string; prazo: string; retornoCampo: boolean }
  ): Promise<Service> {
    const motivo = String(payload?.motivo || '')
      .trim()
      .slice(0, 500);

    if (!motivo) {
      throw new Error('Informe o motivo da rejeição.');
    }

    const prazo = normalizePrazo(payload?.prazo);
    const services = read();
    const index = serviceIndex(services, servicoId);
    const service = services[index];
    const agora = new Date().toISOString();
    const rejeicoes = Array.isArray(service.rejeicoes)
      ? service.rejeicoes.slice()
      : [];
    const rejeicao: Rejection = {
      id: createId(),
      motivo,
      prazo,
      retornoCampo: Boolean(payload?.retornoCampo),
      status: 'Pendente',
      criadoEm: agora,
      resolvidoEm: '',
    };
    const updated: Service = {
      ...service,
      rejeicoes: rejeicoes.concat(rejeicao),
      atualizadoEm: agora,
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async resolverRejeicao(
    servicoId: string,
    rejeicaoId: string
  ): Promise<Service> {
    const services = read();
    const index = serviceIndex(services, servicoId);
    const service = services[index];
    const rejeicoes = Array.isArray(service.rejeicoes)
      ? service.rejeicoes
      : [];
    const encontrada = rejeicoes.some((item) => item.id === rejeicaoId);

    if (!encontrada) {
      throw new Error(
        'Rejeição não encontrada. Atualize a página e tente novamente.'
      );
    }

    const agora = new Date().toISOString();
    const updated: Service = {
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

  async removerRejeicao(
    servicoId: string,
    rejeicaoId: string
  ): Promise<Service> {
    const services = read();
    const index = serviceIndex(services, servicoId);
    const service = services[index];
    const rejeicoes = Array.isArray(service.rejeicoes)
      ? service.rejeicoes
      : [];
    const restantes = rejeicoes.filter((item) => item.id !== rejeicaoId);

    if (restantes.length === rejeicoes.length) {
      throw new Error(
        'Rejeição não encontrada. Atualize a página e tente novamente.'
      );
    }

    const updated: Service = {
      ...service,
      rejeicoes: restantes,
      atualizadoEm: new Date().toISOString(),
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async adicionarComentario(
    servicoId: string,
    payload: { texto: string }
  ): Promise<Service> {
    const texto = String(payload?.texto || '')
      .trim()
      .slice(0, 1000);

    if (!texto) {
      throw new Error('Informe o comentário.');
    }

    const services = read();
    const index = serviceIndex(services, servicoId);
    const service = services[index];
    const agora = new Date().toISOString();
    const comentarios = Array.isArray(service.comentarios)
      ? service.comentarios.slice()
      : [];
    const comentario: Comment = {
      id: createId(),
      texto,
      autorEmail: MOCK_USER_EMAIL,
      criadoEm: agora,
    };
    const updated: Service = {
      ...service,
      comentarios: comentarios.concat(comentario),
      atualizadoEm: agora,
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },

  async removerComentario(
    servicoId: string,
    comentarioId: string
  ): Promise<Service> {
    const services = read();
    const index = serviceIndex(services, servicoId);
    const service = services[index];
    const comentarios = Array.isArray(service.comentarios)
      ? service.comentarios
      : [];
    const restantes = comentarios.filter(
      (item) => item.id !== comentarioId
    );

    if (restantes.length === comentarios.length) {
      throw new Error(
        'Comentário não encontrado. Atualize a página e tente novamente.'
      );
    }

    const updated: Service = {
      ...service,
      comentarios: restantes,
      atualizadoEm: new Date().toISOString(),
    };

    services[index] = updated;
    write(services);
    return delay(updated);
  },
};
