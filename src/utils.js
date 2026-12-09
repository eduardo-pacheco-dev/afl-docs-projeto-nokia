/**
 * Formata uma data ISO para o padrão brasileiro (dd/mm/aaaa).
 *
 * @param {string} value
 * @return {string}
 */
export function formatDate(value) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return date.toLocaleDateString('pt-BR');
}

/**
 * Remove acentos e normaliza para buscas sem distinção de maiúsculas.
 *
 * @param {string} value
 * @return {string}
 */
export function normalizeSearch(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
