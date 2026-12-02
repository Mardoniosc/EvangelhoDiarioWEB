import {
  CalendarDay,
  CalendarDayStatus,
  ReadingRecord,
  ReadingStats,
} from '../../../core/models/reading-history.model';
import { addDays, compareIsoDates, daysInMonth, monthKey } from '../../../shared/utils/date.utils';

/**
 * Regras de negócio puras do histórico de leitura. Sem dependências de Angular,
 * para facilitar testes e reutilização.
 */

/** Sequência atual: dias consecutivos terminando hoje (ou ontem, se hoje ainda não foi lido). */
export function currentStreak(readDates: ReadonlySet<string>, today: string): number {
  let cursor = readDates.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (readDates.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Maior sequência de dias consecutivos já registrada. */
export function longestStreak(readDates: ReadonlySet<string>): number {
  const sorted = [...readDates].sort(compareIsoDates);
  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const date of sorted) {
    run = previous !== null && addDays(previous, 1) === date ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  }
  return best;
}

export function computeStats(records: readonly ReadingRecord[], today: string): ReadingStats {
  const readDates = new Set(records.filter((r) => r.completed).map((r) => r.readingDate));
  const month = monthKey(today);
  const readingsThisMonth = [...readDates].filter(
    (d) => monthKey(d) === month && compareIsoDates(d, today) <= 0,
  ).length;
  const elapsedDays = Number(today.slice(8, 10));
  return {
    totalReadings: readDates.size,
    currentStreak: currentStreak(readDates, today),
    longestStreak: longestStreak(readDates),
    readingsThisMonth,
    monthPercentage: elapsedDays > 0 ? Math.round((readingsThisMonth / elapsedDays) * 100) : 0,
  };
}

export interface CalendarContext {
  today: string;
  readDates: ReadonlySet<string>;
  /** Datas com leitura armazenada localmente. */
  cachedDates: ReadonlySet<string>;
  /** Há conexão para buscar leituras não armazenadas. */
  online: boolean;
}

export function dayStatus(date: string, ctx: CalendarContext): CalendarDayStatus {
  if (ctx.readDates.has(date)) return 'read';
  if (compareIsoDates(date, ctx.today) > 0) {
    return ctx.cachedDates.has(date) ? 'pending' : 'future';
  }
  if (ctx.cachedDates.has(date) || ctx.online) return 'pending';
  return 'unavailable';
}

/**
 * Grade do mês (semanas começando no domingo). Células nulas preenchem o
 * início e o fim da grade.
 */
export function buildMonthGrid(month: string, ctx: CalendarContext): (CalendarDay | null)[] {
  const [year, m] = month.split('-').map(Number);
  const firstDow = new Date(year, m - 1, 1, 12).getDay();
  const total = daysInMonth(year, m);
  const cells: (CalendarDay | null)[] = Array.from({ length: firstDow }, () => null);
  for (let day = 1; day <= total; day++) {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    cells.push({ date, day, status: dayStatus(date, ctx), isToday: date === ctx.today });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
