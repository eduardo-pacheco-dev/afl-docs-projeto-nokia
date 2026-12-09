export const CATEGORIAS = [
  'Aplicação',
  'Infraestrutura',
  'Dados',
  'Integração',
  'Segurança',
  'Outro',
];

export const STATUS = ['Ativo', 'Em manutenção', 'Em desenvolvimento', 'Inativo'];

export const CRITICIDADES = ['Alta', 'Média', 'Baixa'];

export const STATUS_TAG_TYPE = {
  Ativo: 'green',
  'Em manutenção': 'blue',
  'Em desenvolvimento': 'purple',
  Inativo: 'cool-gray',
};

export const CRITICIDADE_TAG_TYPE = {
  Alta: 'red',
  Média: 'magenta',
  Baixa: 'gray',
};

export const EMPTY_SERVICE = {
  nome: '',
  descricao: '',
  categoria: '',
  responsavel: '',
  status: 'Ativo',
  criticidade: 'Média',
  aflCode: '',
  oc: '',
  osFamEntrega: '',
  osFamInstalacao: '',
  osFamPanoramica: '',
  responsavelTecnico: '',
  responsavelAnalista: '',
  siteId: '',
  endId: '',
  idDetentora: '',
  detentora: '',
};

export const DEFAULT_CONFIG = {
  categorias: CATEGORIAS,
  status: STATUS,
  criticidades: CRITICIDADES,
  responsaveis: [],
  responsaveisTecnicos: [],
  responsaveisAnalistas: [],
};
