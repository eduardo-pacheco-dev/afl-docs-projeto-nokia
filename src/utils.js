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
 * Formata uma data no formato AAAA-MM-DD sem sofrer deslocamento de fuso.
 *
 * @param {string} value
 * @return {string}
 */
export function formatDateOnly(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));

  if (!match) {
    return '—';
  }

  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Formata uma data ISO como data e hora no padrão brasileiro.
 *
 * @param {string} value
 * @return {string}
 */
export function formatDateTime(value) {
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

/**
 * Formata um tamanho em bytes para exibição legível.
 *
 * @param {number} bytes
 * @return {string}
 */
export function formatFileSize(bytes) {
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

/**
 * Lê um arquivo do navegador como base64 (sem o prefixo data URL).
 *
 * @param {File} file
 * @return {Promise<string>}
 */
export function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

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

/**
 * Interpreta uma coordenada em decimal (-23.5505) ou em graus
 * (23°33'01.8"S, 23 33 01.8 S ou -23°33'01.8").
 *
 * @param {string} value
 * @param {'lat'|'lng'} axis
 * @return {number|null|NaN} null quando vazio, NaN quando inválida.
 */
export function parseCoordinateInput(value, axis = 'lat') {
  const original = String(value || '').trim();

  if (!original) {
    return null;
  }

  const text = original.replace(/[\u2212\u2013\u2014]/g, '-');
  const letters = text.match(/[A-Za-z]/g) || [];
  const allowed = axis === 'lng' ? 'EW' : 'NS';
  const hemisphere =
    letters.find((letter) => 'NSEW'.includes(letter.toUpperCase())) || '';

  if (
    letters.some((letter) => !'NSEW'.includes(letter.toUpperCase())) ||
    (hemisphere && !allowed.includes(hemisphere.toUpperCase()))
  ) {
    return NaN;
  }

  const negative =
    /[SW]/i.test(hemisphere) || text.includes('-');
  const sign = negative ? -1 : 1;
  const hasDmsSymbol = /[°º'"′″]/.test(text);
  const clean = text
    .replace(/[NSEWnsew]/g, ' ')
    .replace(/[°º'"′″]/g, ' ')
    .replace(/,/g, '.')
    .trim();
  const tokens = clean
    .replace(/-/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (!hasDmsSymbol && tokens.length <= 1) {
    const number = Number(clean.replace(/\s+/g, ''));
    return Number.isFinite(number) ? Number(number.toFixed(8)) : NaN;
  }

  if (tokens.length === 0 || tokens.length > 3) {
    return NaN;
  }

  const numbers = tokens.map(Number);

  if (numbers.some((number) => !Number.isFinite(number))) {
    return NaN;
  }

  const [degrees = 0, minutes = 0, seconds = 0] = numbers;

  if (minutes < 0 || minutes >= 60 || seconds < 0 || seconds >= 60) {
    return NaN;
  }

  const magnitude =
    Math.abs(degrees) + minutes / 60 + seconds / 3600;

  return Number((sign * magnitude).toFixed(8));
}

/**
 * Formata uma coordenada decimal em graus, minutos e segundos.
 *
 * @param {string|number} value
 * @param {'lat'|'lng'} axis
 * @return {string}
 */
export function formatCoordinateDMS(value, axis = 'lat') {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return '';
  }

  const direction =
    axis === 'lng'
      ? number < 0
        ? 'W'
        : 'E'
      : number < 0
        ? 'S'
        : 'N';
  const absolute = Math.abs(number);
  let degrees = Math.floor(absolute);
  let minutes = Math.floor((absolute - degrees) * 60);
  let seconds =
    Math.round(((absolute - degrees) * 60 - minutes) * 60 * 10) / 10;

  if (seconds >= 60) {
    seconds = 0;
    minutes += 1;
  }
  if (minutes >= 60) {
    minutes = 0;
    degrees += 1;
  }

  return `${degrees}°${String(minutes).padStart(2, '0')}'${seconds
    .toFixed(1)
    .padStart(4, '0')}"${direction}`;
}
