import { GospelVerse } from '../../../core/models/gospel.model';

/** Intervalo contínuo de versículos selecionados (índices inclusivos). */
export interface VerseRange {
  start: number;
  end: number;
}

/** Limite sugerido de caracteres para a seleção inicial. */
export const DEFAULT_SELECTION_CHARS = 320;

/**
 * Seleção inicial: a partir do primeiro versículo, acumula até ~320 caracteres
 * (sempre pelo menos um versículo). Passagens longas ficam legíveis na arte.
 */
export function defaultRange(
  verses: readonly GospelVerse[],
  maxChars = DEFAULT_SELECTION_CHARS,
): VerseRange {
  if (verses.length === 0) return { start: 0, end: -1 };
  let total = 0;
  let end = 0;
  for (let i = 0; i < verses.length; i++) {
    total += verses[i].text.length + 1;
    if (i > 0 && total > maxChars) break;
    end = i;
  }
  return { start: 0, end };
}

/**
 * Toque em um versículo:
 * - se a seleção atual é um único versículo e o toque é em outro, forma o intervalo;
 * - caso contrário, recomeça a seleção no versículo tocado.
 */
export function toggleRange(current: VerseRange, index: number): VerseRange {
  if (current.start === current.end && current.end >= 0 && index !== current.start) {
    return { start: Math.min(current.start, index), end: Math.max(current.start, index) };
  }
  return { start: index, end: index };
}

export function isInRange(range: VerseRange, index: number): boolean {
  return index >= range.start && index <= range.end;
}

export function sliceRange<T>(items: readonly T[], range: VerseRange): T[] {
  return range.end < range.start ? [] : items.slice(range.start, range.end + 1);
}
