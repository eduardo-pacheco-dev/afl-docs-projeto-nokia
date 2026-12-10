/**
 * Acessos ao localStorage tolerantes a ambientes sem armazenamento
 * (navegação privada, bloqueio de cookies etc.).
 */
export function readStorage(key: string): string {
  try {
    return window.localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

export function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Sem localStorage o estado continua funcionando apenas na sessão.
  }
}
