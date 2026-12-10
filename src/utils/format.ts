/**
 * Formata uma data ISO para o padrão brasileiro (dd/mm/aaaa).
 */
export function formatDate(value: string | null | undefined): string {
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
 * Formata uma data no formato AAAA-MM-DD sem sofrer deslocamento de fuso.
 */
export function formatDateOnly(value: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));

  if (!match) {
    return '—';
  }

  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Formata uma data ISO como data e hora no padrão brasileiro.
 */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return date.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

/**
 * Formata um tamanho em bytes para exibição legível.
 */
export function formatFileSize(bytes: number | null | undefined): string {
  const value = Number(bytes);

  if (!value || value < 0) {
    return '—';
  }
  if (value < 1024) {
    return `${value} B`;
  }
  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }

  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}
