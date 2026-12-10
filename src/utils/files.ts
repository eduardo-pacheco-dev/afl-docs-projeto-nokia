/**
 * Lê um arquivo do navegador como base64 (sem o prefixo data URL).
 *
 * `onProgress` recebe o percentual lido (0 a 100) conforme o navegador
 * carrega o arquivo em memória.
 */
export function readFileAsBase64(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onprogress = (event) => {
      if (!onProgress || !event.lengthComputable || !event.total) {
        return;
      }

      onProgress(
        Math.min(100, Math.max(0, Math.round((event.loaded / event.total) * 100)))
      );
    };
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => {
      reject(new Error('Não foi possível ler o arquivo selecionado.'));
    };
    reader.readAsDataURL(file);
  });
}
