export interface CurrentUser {
  email: string;
}

export type FeedbackKind = 'error' | 'info' | 'success' | 'warning';

export interface Feedback {
  kind: FeedbackKind;
  title: string;
  subtitle?: string;
}

/** Tipos de etiqueta aceitos pelo componente Tag do Carbon. */
export type TagType =
  | 'red'
  | 'magenta'
  | 'purple'
  | 'blue'
  | 'cyan'
  | 'teal'
  | 'green'
  | 'gray'
  | 'cool-gray'
  | 'warm-gray'
  | 'high-contrast'
  | 'outline';

export interface ChecklistItemConfig {
  id: string;
  label: string;
  requerAnexo: boolean;
  slaDias: number;
}

export interface ChecklistItem extends ChecklistItemConfig {
  concluido: boolean;
  concluidoEm: string;
}

export interface Attachment {
  id: string;
  tipo: string;
  nome: string;
  url: string;
  tamanho: number;
  mimeType: string;
  criadoEm: string;
}

export type RejectionStatus = 'Pendente' | 'Resolvida';

export interface Rejection {
  id: string;
  motivo: string;
  prazo: string;
  retornoCampo: boolean;
  status: RejectionStatus;
  criadoEm: string;
  resolvidoEm: string;
}

export interface Comment {
  id: string;
  texto: string;
  autorEmail: string;
  criadoEm: string;
}

export interface ServicePayload {
  nome: string;
  descricao: string;
  categoria: string;
  responsavel: string;
  status: string;
  criticidade: string;
  aflCode: string;
  oc: string;
  rom: string;
  osFamEntrega: string;
  osFamInstalacao: string;
  osFamPanoramica: string;
  responsavelTecnico: string;
  responsavelAnalista: string;
  siteId: string;
  endId: string;
  idDetentora: string;
  detentora: string;
  projeto: string;
  timeAvaliacao: string;
  dataInicioPlanejada: string;
  latitude: string;
  longitude: string;
}

export interface Service extends ServicePayload {
  id: string;
  checklist?: ChecklistItem[];
  anexos?: Attachment[];
  rejeicoes?: Rejection[];
  comentarios?: Comment[];
  criadoEm: string;
  atualizadoEm: string;
}

export type ServiceFormState = ServicePayload;

export type ServiceFormErrors = Partial<
  Record<keyof ServiceFormState, string>
>;

export type ServiceFormField = keyof ServiceFormState;

export interface AppConfig {
  categorias: string[];
  status: string[];
  criticidades: string[];
  projetos: string[];
  responsaveis: string[];
  responsaveisTecnicos: string[];
  responsaveisAnalistas: string[];
  checklist: ChecklistItemConfig[];
}

export type ConfigListKey = Exclude<keyof AppConfig, 'checklist'>;

export interface ConfigInputs {
  categorias: string;
  status: string;
  criticidades: string;
  projetos: string;
  responsaveis: string;
  responsaveisTecnicos: string;
  responsaveisAnalistas: string;
}

export interface FilePayload {
  nome: string;
  mimeType: string;
  base64: string;
}

export interface RejectionPayload {
  motivo: string;
  prazo: string;
  retornoCampo: boolean;
}

export interface CommentPayload {
  texto: string;
}

export interface ImportChecklistItem {
  id: string;
  concluido: boolean;
  concluidoEm: string;
}

export interface ImportRow extends ServicePayload {
  checklist?: ImportChecklistItem[];
}

export interface ImportError {
  linha: number;
  mensagem: string;
}

export interface ImportResult {
  criados: number;
  atualizados: number;
  erros: ImportError[];
}

export type RouteView =
  | 'services'
  | 'details'
  | 'activities'
  | 'sites'
  | 'acceptance'
  | 'config';

export interface AppRoute {
  view: RouteView;
  serviceId: string | null;
}
