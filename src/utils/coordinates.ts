export type CoordinateAxis = 'lat' | 'lng';

/**
 * Interpreta uma coordenada em decimal (-23.5505) ou em graus
 * (23°33'01.8"S, 23 33 01.8 S ou -23°33'01.8").
 *
 * Retorna `null` quando vazio e `NaN` quando inválida.
 */
export function parseCoordinateInput(
  value: string | null | undefined,
  axis: CoordinateAxis = 'lat'
): number | null {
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
    return Number.NaN;
  }

  const negative = /[SW]/i.test(hemisphere) || text.includes('-');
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
    return Number.isFinite(number) ? Number(number.toFixed(8)) : Number.NaN;
  }

  if (tokens.length === 0 || tokens.length > 3) {
    return Number.NaN;
  }

  const numbers = tokens.map(Number);

  if (numbers.some((number) => !Number.isFinite(number))) {
    return Number.NaN;
  }

  const [degrees = 0, minutes = 0, seconds = 0] = numbers;

  if (minutes < 0 || minutes >= 60 || seconds < 0 || seconds >= 60) {
    return Number.NaN;
  }

  const magnitude = Math.abs(degrees) + minutes / 60 + seconds / 3600;

  return Number((sign * magnitude).toFixed(8));
}

/**
 * Formata uma coordenada decimal em graus, minutos e segundos.
 */
export function formatCoordinateDMS(
  value: string | number | null | undefined,
  axis: CoordinateAxis = 'lat'
): string {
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
