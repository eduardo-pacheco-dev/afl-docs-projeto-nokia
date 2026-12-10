const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Lê uma data no formato AAAA-MM-DD como UTC, evitando deslocamento de fuso.
 * Retorna `null` quando o valor é inválido.
 */
export function parseIsoDate(value: string | null | undefined): Date | null {
  const match = ISO_DATE_PATTERN.exec(String(value || ''));

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

export function toIsoDate(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(
    date.getUTCDate()
  )}`;
}

export function isWeekend(date: Date): boolean {
  const day = date.getUTCDay();
  return day === 0 || day === 6;
}

export function nextBusinessDay(date: Date): Date {
  const result = new Date(date.getTime());

  while (isWeekend(result)) {
    result.setUTCDate(result.getUTCDate() + 1);
  }

  return result;
}

export function addBusinessDays(date: Date, amount: number): Date {
  const result = new Date(date.getTime());
  let remaining = Math.abs(amount);
  const step = amount < 0 ? -1 : 1;

  while (remaining > 0) {
    result.setUTCDate(result.getUTCDate() + step);

    if (!isWeekend(result)) {
      remaining -= 1;
    }
  }

  return result;
}

export function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(
    now.getDate()
  )}`;
}

export interface BusinessDay {
  iso: string;
  date: Date;
}

export function listBusinessDays(first: Date, last: Date): BusinessDay[] {
  const days: BusinessDay[] = [];
  let cursor = nextBusinessDay(first);

  while (cursor.getTime() <= last.getTime()) {
    days.push({ iso: toIsoDate(cursor), date: new Date(cursor.getTime()) });
    cursor = addBusinessDays(cursor, 1);
  }

  return days;
}
