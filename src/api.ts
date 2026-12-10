import { mockApi } from './mockApi';
import type {
  AppConfig,
  CommentPayload,
  CurrentUser,
  FilePayload,
  ImportResult,
  ImportRow,
  RejectionPayload,
  Service,
  ServicePayload,
} from './types';

/**
 * No Apps Script o cliente conversa com as funções do Code.js por meio de
 * google.script.run. Fora dele (npm run dev) usamos um mock em localStorage.
 */
export const isAppsScript =
  typeof window !== 'undefined' &&
  Boolean(window.google && window.google.script && window.google.script.run);

function callAppsScript<T>(
  functionName: string,
  ...args: unknown[]
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const runner = window.google?.script?.run;

    if (!runner) {
      reject(new Error('Integração com o Apps Script indisponível.'));
      return;
    }

    runner
      .withSuccessHandler<T>(resolve)
      .withFailureHandler((error) => {
        const message =
          typeof error === 'string'
            ? error
            : error && typeof error === 'object' && 'message' in error
              ? String((error as { message?: unknown }).message || '')
              : '';
        reject(
          new Error(
            message || 'Não foi possível concluir a operação. Tente novamente.'
          )
        );
      })[functionName](...args);
  });
}

export const api = {
  listar(): Promise<Service[]> {
    return isAppsScript
      ? callAppsScript<Service[]>('listarServicos')
      : mockApi.listar();
  },

  obter(id: string): Promise<Service> {
    return isAppsScript
      ? callAppsScript<Service>('obterServico', id)
      : mockApi.obter(id);
  },

  exportar(): Promise<Service[]> {
    return isAppsScript
      ? callAppsScript<Service[]>('exportarServicos')
      : mockApi.exportar();
  },

  obterUsuario(): Promise<CurrentUser> {
    return isAppsScript
      ? callAppsScript<CurrentUser>('obterUsuarioAtual')
      : mockApi.obterUsuario();
  },

  obterConfiguracoes(): Promise<AppConfig> {
    return isAppsScript
      ? callAppsScript<AppConfig>('obterConfiguracoes')
      : mockApi.obterConfiguracoes();
  },

  salvarConfiguracoes(config: AppConfig): Promise<AppConfig> {
    return isAppsScript
      ? callAppsScript<AppConfig>('salvarConfiguracoes', config)
      : mockApi.salvarConfiguracoes(config);
  },

  criar(payload: ServicePayload): Promise<Service> {
    return isAppsScript
      ? callAppsScript<Service>('criarServico', payload)
      : mockApi.criar(payload);
  },

  atualizar(id: string, payload: ServicePayload): Promise<Service> {
    return isAppsScript
      ? callAppsScript<Service>('atualizarServico', id, payload)
      : mockApi.atualizar(id, payload);
  },

  excluir(id: string): Promise<{ id: string }> {
    return isAppsScript
      ? callAppsScript<{ id: string }>('excluirServico', id)
      : mockApi.excluir(id);
  },

  importar(linhas: ImportRow[]): Promise<ImportResult> {
    return isAppsScript
      ? callAppsScript<ImportResult>('importarServicos', linhas)
      : mockApi.importar(linhas);
  },

  anexar(
    servicoId: string,
    tipo: string,
    arquivo: FilePayload
  ): Promise<Service> {
    return isAppsScript
      ? callAppsScript<Service>('anexarArquivo', servicoId, tipo, arquivo)
      : mockApi.anexar(servicoId, tipo, arquivo);
  },

  removerAnexo(servicoId: string, anexoId: string): Promise<Service> {
    return isAppsScript
      ? callAppsScript<Service>('removerAnexo', servicoId, anexoId)
      : mockApi.removerAnexo(servicoId, anexoId);
  },

  atualizarChecklist(
    servicoId: string,
    itemId: string,
    concluido: boolean,
    concluidoEm?: string
  ): Promise<Service> {
    return isAppsScript
      ? callAppsScript<Service>(
          'atualizarChecklist',
          servicoId,
          itemId,
          concluido,
          concluidoEm || ''
        )
      : mockApi.atualizarChecklist(
          servicoId,
          itemId,
          concluido,
          concluidoEm
        );
  },

  adicionarRejeicao(
    servicoId: string,
    payload: RejectionPayload
  ): Promise<Service> {
    return isAppsScript
      ? callAppsScript<Service>('adicionarRejeicao', servicoId, payload)
      : mockApi.adicionarRejeicao(servicoId, payload);
  },

  resolverRejeicao(servicoId: string, rejeicaoId: string): Promise<Service> {
    return isAppsScript
      ? callAppsScript<Service>('resolverRejeicao', servicoId, rejeicaoId)
      : mockApi.resolverRejeicao(servicoId, rejeicaoId);
  },

  removerRejeicao(servicoId: string, rejeicaoId: string): Promise<Service> {
    return isAppsScript
      ? callAppsScript<Service>('removerRejeicao', servicoId, rejeicaoId)
      : mockApi.removerRejeicao(servicoId, rejeicaoId);
  },

  adicionarComentario(
    servicoId: string,
    payload: CommentPayload
  ): Promise<Service> {
    return isAppsScript
      ? callAppsScript<Service>('adicionarComentario', servicoId, payload)
      : mockApi.adicionarComentario(servicoId, payload);
  },

  removerComentario(
    servicoId: string,
    comentarioId: string
  ): Promise<Service> {
    return isAppsScript
      ? callAppsScript<Service>(
          'removerComentario',
          servicoId,
          comentarioId
        )
      : mockApi.removerComentario(servicoId, comentarioId);
  },
};
