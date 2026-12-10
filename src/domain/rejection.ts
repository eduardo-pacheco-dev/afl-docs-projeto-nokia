import type { Rejection, TagType } from '../types';
import { todayIso } from '../utils';

export interface RejectionStatusInfo {
  label: 'Resolvida' | 'Vencida' | 'Pendente';
  type: TagType;
  overdue: boolean;
}

export function rejectionStatusInfo(
  item: Rejection,
  today: string = todayIso()
): RejectionStatusInfo {
  if (item.status === 'Resolvida') {
    return { label: 'Resolvida', type: 'green', overdue: false };
  }
  if (item.prazo && item.prazo < today) {
    return { label: 'Vencida', type: 'red', overdue: true };
  }

  return { label: 'Pendente', type: 'magenta', overdue: false };
}

/**
 * Pendentes primeiro (por prazo) e, em seguida, resolvidas (mais recentes).
 */
export function sortRejections(rejections: Rejection[]): Rejection[] {
  return [...rejections].sort((a, b) => {
    const aResolvida = a.status === 'Resolvida';
    const bResolvida = b.status === 'Resolvida';

    if (aResolvida !== bResolvida) {
      return aResolvida ? 1 : -1;
    }
    if (!aResolvida) {
      return String(a.prazo || '').localeCompare(String(b.prazo || ''));
    }

    return String(b.resolvidoEm || '').localeCompare(
      String(a.resolvidoEm || '')
    );
  });
}
