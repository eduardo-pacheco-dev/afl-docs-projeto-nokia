import { mockApi } from './mockApi.js';

/**
 * No Apps Script o cliente conversa com as funções do Code.js por meio de
 * google.script.run. Fora dele (npm run dev) usamos um mock em localStorage.
 */
export const isAppsScript =
  typeof window !== 'undefined' &&
  Boolean(window.google && window.google.script && window.google.script.run);

function callAppsScript(functionName, ...args) {
  return new Promise((resolve, reject) => {
    const runner = window.google.script.run
      .withSuccessHandler(resolve)
      .withFailureHandler((error) => {
        const message =
          typeof error === 'string'
            ? error
            : error && error.message
              ? error.message
              : 'Não foi possível concluir a operação. Tente novamente.';
        reject(new Error(message));
      });

    runner[functionName](...args);
  });
}

export const api = {
  listar() {
    return isAppsScript ? callAppsScript('listarServicos') : mockApi.listar();
  },

  obterConfiguracoes() {
    return isAppsScript
      ? callAppsScript('obterConfiguracoes')
      : mockApi.obterConfiguracoes();
  },

  salvarConfiguracoes(config) {
    return isAppsScript
      ? callAppsScript('salvarConfiguracoes', config)
      : mockApi.salvarConfiguracoes(config);
  },

  criar(payload) {
    return isAppsScript
      ? callAppsScript('criarServico', payload)
      : mockApi.criar(payload);
  },

  atualizar(id, payload) {
    return isAppsScript
      ? callAppsScript('atualizarServico', id, payload)
      : mockApi.atualizar(id, payload);
  },

  excluir(id) {
    return isAppsScript
      ? callAppsScript('excluirServico', id)
      : mockApi.excluir(id);
  },

  anexar(servicoId, tipo, arquivo) {
    return isAppsScript
      ? callAppsScript('anexarArquivo', servicoId, tipo, arquivo)
      : mockApi.anexar(servicoId, tipo, arquivo);
  },

  removerAnexo(servicoId, anexoId) {
    return isAppsScript
      ? callAppsScript('removerAnexo', servicoId, anexoId)
      : mockApi.removerAnexo(servicoId, anexoId);
  },

  atualizarChecklist(servicoId, itemId, concluido) {
    return isAppsScript
      ? callAppsScript('atualizarChecklist', servicoId, itemId, concluido)
      : mockApi.atualizarChecklist(servicoId, itemId, concluido);
  },

  adicionarRejeicao(servicoId, payload) {
    return isAppsScript
      ? callAppsScript('adicionarRejeicao', servicoId, payload)
      : mockApi.adicionarRejeicao(servicoId, payload);
  },

  resolverRejeicao(servicoId, rejeicaoId) {
    return isAppsScript
      ? callAppsScript('resolverRejeicao', servicoId, rejeicaoId)
      : mockApi.resolverRejeicao(servicoId, rejeicaoId);
  },

  removerRejeicao(servicoId, rejeicaoId) {
    return isAppsScript
      ? callAppsScript('removerRejeicao', servicoId, rejeicaoId)
      : mockApi.removerRejeicao(servicoId, rejeicaoId);
  },

  adicionarComentario(servicoId, payload) {
    return isAppsScript
      ? callAppsScript('adicionarComentario', servicoId, payload)
      : mockApi.adicionarComentario(servicoId, payload);
  },

  removerComentario(servicoId, comentarioId) {
    return isAppsScript
      ? callAppsScript('removerComentario', servicoId, comentarioId)
      : mockApi.removerComentario(servicoId, comentarioId);
  },

  adicionarEventoCronograma(servicoId, payload) {
    return isAppsScript
      ? callAppsScript('adicionarEventoCronograma', servicoId, payload)
      : mockApi.adicionarEventoCronograma(servicoId, payload);
  },

  removerEventoCronograma(servicoId, eventoId) {
    return isAppsScript
      ? callAppsScript('removerEventoCronograma', servicoId, eventoId)
      : mockApi.removerEventoCronograma(servicoId, eventoId);
  },
};
