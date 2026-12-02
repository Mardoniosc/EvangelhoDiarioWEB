/**
 * Utilitários de data baseados em datas "civis" locais (YYYY-MM-DD).
 *
 * A data da leitura sempre segue o fuso horário do dispositivo: no Brasil,
 * normalmente America/Sao_Paulo. Todas as operações usam meio-dia local para
 * evitar problemas com horário de verão e mudanças de fuso.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

export const DEFAULT_TIME_ZONE = 'America/Sao_Paulo';

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [, y, m, d] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d), 12);
  return (
    date.getFullYear() === Number(y) &&
    date.getMonth() === Number(m) - 1 &&
    date.getDate() === Number(d)
  );
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Converte YYYY-MM-DD em Date local ao meio-dia. Lança erro se inválida. */
export function parseIsoDate(value: string): Date {
  if (!isIsoDate(value)) {
    throw new RangeError(`Data inválida: ${value}`);
  }
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function makeDate(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day, 12);
}

export function addDays(value: string, days: number): string {
  const date = parseIsoDate(value);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function addDaysToDate(date: Date, days: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  copy.setDate(copy.getDate() + days);
  return copy;
}

/** Diferença em dias inteiros (b - a). */
export function diffInDays(a: string, b: string): number {
  return Math.round((parseIsoDate(b).getTime() - parseIsoDate(a).getTime()) / DAY_MS);
}

export function diffDates(a: Date, b: Date): number {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / DAY_MS);
}

export function compareIsoDates(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** "YYYY-MM" a partir de uma data ISO. */
export function monthKey(value: string): string {
  return value.slice(0, 7);
}

export function addMonths(monthValue: string, delta: number): string {
  const [y, m] = monthValue.split('-').map(Number);
  const date = new Date(y, m - 1 + delta, 1, 12);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

const longDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
});
const longDateWithYearFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const weekdayFormatter = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' });
const monthYearFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const shortDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1);
}

/** "Terça-feira" */
export function formatWeekday(value: string): string {
  return capitalize(weekdayFormatter.format(parseIsoDate(value)));
}

/** "1 de dezembro" */
export function formatDayMonth(value: string): string {
  return longDateFormatter.format(parseIsoDate(value));
}

/** "1 de dezembro de 2026" */
export function formatLongDate(value: string): string {
  return longDateWithYearFormatter.format(parseIsoDate(value));
}

/** "Terça-feira, 1 de dezembro" */
export function formatWeekdayDayMonth(value: string): string {
  return `${formatWeekday(value)}, ${formatDayMonth(value)}`;
}

/** "Dezembro de 2026" */
export function formatMonthYear(monthValue: string): string {
  const [y, m] = monthValue.split('-').map(Number);
  return capitalize(monthYearFormatter.format(new Date(y, m - 1, 1, 12)));
}

/** "01/12/2026" */
export function formatShortDate(value: string): string {
  return shortDateFormatter.format(parseIsoDate(value));
}

/** Converte "dd/mm/aaaa" em "aaaa-mm-dd" (ou null se inválida). */
export function brDateToIso(value: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  return isIsoDate(iso) ? iso : null;
}

/** Fuso horário do dispositivo, com fallback para America/Sao_Paulo. */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TIME_ZONE;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

export function greetingFor(date: Date): string {
  const hour = date.getHours();
  if (hour < 5) return 'Boa noite';
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}
