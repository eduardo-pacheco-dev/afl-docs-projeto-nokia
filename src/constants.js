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

export const ATTACHMENT_TYPES = [
  {
    id: 'TSSR',
    label: 'TSSR',
    description: 'Relatório técnico de visita ao site.',
    accept: ['.pdf', '.doc', '.docx'],
  },
  {
    id: 'DOC-D',
    label: 'DOC-D',
    description: 'Documentação de projeto.',
    accept: ['.pdf', '.doc', '.docx', '.xls', '.xlsx'],
  },
  {
    id: 'DWG',
    label: 'DWG',
    description: 'Desenho técnico em AutoCAD.',
    accept: ['.dwg', '.dxf'],
  },
];

export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

export const CHECKLIST_ITEMS = [
  { id: 'MOS', label: 'MOS', requerAnexo: false },
  { id: 'INSTALACAO', label: 'Instalação', requerAnexo: false },
  { id: 'RFA', label: 'RFA', requerAnexo: false },
];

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
  latitude: '',
  longitude: '',
  checklist: [],
};

export const DEFAULT_CONFIG = {
  categorias: CATEGORIAS,
  status: STATUS,
  criticidades: CRITICIDADES,
  projetos: [],
  responsaveis: [],
  responsaveisTecnicos: [],
  responsaveisAnalistas: [],
  checklist: CHECKLIST_ITEMS.map((item) => ({ ...item })),
};
