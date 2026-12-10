import type { ChecklistItem, ScheduleTask, TaskStatus } from '../types';
import {
  addBusinessDays,
  nextBusinessDay,
  parseIsoDate,
  readStorage,
  toIsoDate,
  todayIso,
  writeStorage,
  type BusinessDay,
} from '../utils';

const STORAGE_PREFIX = 'gestao-servicos:cronograma-inicio:';
const MONTHS = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

export interface GanttMonth {
  key: string;
  count: number;
  label: string;
}

function readStoredStart(serviceId: string): string {
  return readStorage(`${STORAGE_PREFIX}${serviceId}`);
}

export function storeStart(serviceId: string, value: string): void {
  writeStorage(`${STORAGE_PREFIX}${serviceId}`, value);
}

/**
 * Data de início padrão do cronograma de um serviço.
 */
export function initialStartDate(serviceId: string): string {
  const armazenado = parseIsoDate(readStoredStart(serviceId));

  if (armazenado) {
    return toIsoDate(nextBusinessDay(armazenado));
  }

  return toIsoDate(
    nextBusinessDay(parseIsoDate(todayIso()) || new Date())
  );
}

/**
 * Sugere o primeiro dia útil a partir da criação do serviço.
 */
export function serviceStartDate(criadoEm: string): string {
  const criado = parseIsoDate(String(criadoEm || '').slice(0, 10));
  const base = criado || parseIsoDate(todayIso()) || new Date();

  return toIsoDate(nextBusinessDay(base));
}

/**
 * Distribui as tarefas do checklist em cascata, em dias úteis.
 */
export function buildSchedule(
  tasks: ChecklistItem[],
  start: string
): ScheduleTask[] {
  const inicio = parseIsoDate(start);

  if (!inicio) {
    return [];
  }

  let cursor = nextBusinessDay(inicio);

  return tasks.map((task) => {
    const slaDias = Math.min(
      365,
      Math.max(1, Math.round(Number(task.slaDias) || 1))
    );
    const taskStart = new Date(cursor.getTime());
    const taskEnd = addBusinessDays(taskStart, slaDias - 1);

    cursor = addBusinessDays(taskEnd, 1);

    return {
      ...task,
      slaDias,
      start: toIsoDate(taskStart),
      end: toIsoDate(taskEnd),
    };
  });
}

export function taskStatus(task: ScheduleTask, today: string): TaskStatus {
  if (task.concluido) {
    return 'done';
  }
  if (today > task.end) {
    return 'late';
  }
  if (today >= task.start) {
    return 'active';
  }

  return 'planned';
}

export function statusLabel(status: TaskStatus): string {
  if (status === 'done') {
    return 'Concluída';
  }
  if (status === 'late') {
    return 'Atrasada';
  }
  if (status === 'active') {
    return 'Em andamento';
  }

  return 'Planejada';
}

export function slaLabel(dias: number): string {
  return `${dias} ${dias === 1 ? 'dia' : 'dias'}`;
}

export function buildMonths(days: BusinessDay[]): GanttMonth[] {
  return days.reduce<GanttMonth[]>((groups, day) => {
    const key = day.iso.slice(0, 7);
    const ultimo = groups[groups.length - 1];

    if (ultimo && ultimo.key === key) {
      ultimo.count += 1;
    } else {
      const [year, month] = key.split('-').map(Number);

      groups.push({
        key,
        count: 1,
        label: `${MONTHS[month - 1]} ${year}`,
      });
    }

    return groups;
  }, []);
}
