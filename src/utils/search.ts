/**
 * Remove acentos e normaliza para buscas sem distinção de maiúsculas.
 */
export function normalizeSearch(value: string | null | undefined): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
