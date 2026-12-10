import type {
  AppConfig,
  ChecklistItemConfig,
  ServiceFormState,
  TagType,
} from './types';

export const CATEGORIAS = [
  'Aplicação',
  'Infraestrutura',
  'Dados',
  'Integração',
  'Segurança',
  'Outro',
];

export const STATUS = [
  'Ativo',
  'Em manutenção',
  'Em desenvolvimento',
  'Inativo',
];

export const CRITICIDADES = ['Alta', 'Média', 'Baixa'];

export const TIMES_AVALIACAO = ['DEC', 'AFL'];

export const STATUS_TAG_TYPE: Record<string, TagType> = {
  Ativo: 'green',
  'Em manutenção': 'blue',
  'Em desenvolvimento': 'purple',
  Inativo: 'cool-gray',
};

export const CRITICIDADE_TAG_TYPE: Record<string, TagType> = {
  Alta: 'red',
  Média: 'magenta',
  Baixa: 'gray',
};

export interface AttachmentType {
  id: string;
  label: string;
  description: string;
  accept: string[];
}

/** Formatos de documento aceitos em todos os tipos de anexo. */
const DOCUMENT_ACCEPT = ['.pdf', '.doc', '.docx', '.xls', '.xlsx'];

export const ATTACHMENT_TYPES: AttachmentType[] = [
  {
    id: 'TSSR',
    label: 'TSSR',
    description: 'Relatório técnico de visita ao site.',
    accept: [...DOCUMENT_ACCEPT],
  },
  {
    id: 'DOC-D',
    label: 'DOC-D',
    description: 'Documentação de projeto.',
    accept: [...DOCUMENT_ACCEPT],
  },
  {
    id: 'DWG',
    label: 'DWG',
    description: 'Desenho técnico em AutoCAD.',
    accept: ['.dwg', '.dxf', ...DOCUMENT_ACCEPT],
  },
  {
    id: 'NOTA-FISCAL',
    label: 'Nota Fiscal',
    description: 'Nota fiscal do serviço ou do equipamento.',
    accept: [...DOCUMENT_ACCEPT],
  },
  {
    id: 'FAM-ENTREGA',
    label: 'FAM Entrega',
    description: 'Documento da FAM de entrega.',
    accept: [...DOCUMENT_ACCEPT],
  },
  {
    id: 'FAM-INSTALACAO',
    label: 'FAM Instalação',
    description: 'Documento da FAM de instalação.',
    accept: [...DOCUMENT_ACCEPT],
  },
  {
    id: 'FAM-PANORAMICA',
    label: 'FAM Panorâmica',
    description: 'Documento da FAM panorâmica.',
    accept: [...DOCUMENT_ACCEPT],
  },
];

export const ATTACHMENT_MAX_BYTES = 40 * 1024 * 1024;
export const ATTACHMENT_MAX_LABEL = '40 MB';

export const CHECKLIST_ITEMS: ChecklistItemConfig[] = [
  { id: 'MOS', label: 'MOS', requerAnexo: false, slaDias: 1 },
  { id: 'INSTALACAO', label: 'Instalação', requerAnexo: false, slaDias: 1 },
  { id: 'RFA', label: 'RFA', requerAnexo: false, slaDias: 1 },
];

export const CHECKLIST_SLA_MIN = 1;
export const CHECKLIST_SLA_MAX = 365;

export const EMPTY_SERVICE: ServiceFormState = {
  nome: '',
  descricao: '',
  categoria: '',
  responsavel: '',
  status: 'Ativo',
  criticidade: 'Média',
  aflCode: '',
  oc: '',
  rom: '',
  osFamEntrega: '',
  osFamInstalacao: '',
  osFamPanoramica: '',
  responsavelTecnico: '',
  responsavelAnalista: '',
  siteId: '',
  endId: '',
  idDetentora: '',
  detentora: '',
  projeto: '',
  timeAvaliacao: '',
  dataInicioPlanejada: '',
  latitude: '',
  longitude: '',
};

export const DEFAULT_CONFIG: AppConfig = {
  categorias: [...CATEGORIAS],
  status: [...STATUS],
  criticidades: [...CRITICIDADES],
  projetos: [],
  responsaveis: [],
  responsaveisTecnicos: [],
  responsaveisAnalistas: [],
  checklist: CHECKLIST_ITEMS.map((item) => ({ ...item })),
};
