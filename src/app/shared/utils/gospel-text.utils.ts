import { GospelVerse } from '../../core/models/gospel.model';

/** Referência bíblica decomposta (apenas para referências de um único capítulo). */
export interface ParsedReference {
  book: string;
  chapter: number;
  /** Versículos incluídos na leitura, em ordem. */
  verses: number[];
  /** A leitura atravessa capítulos (ex.: "Ex 14,15–15,1"). */
  crossChapter: boolean;
}

const REFERENCE = /^\s*((?:[1-3]\s?)?[A-Za-zÀ-ÿ]+)\.?\s*(\d+)\s*,\s*(.+?)\s*$/;

/** Remove anotações entre parênteses, como "(mais longo)". */
export function cleanReference(reference: string): string {
  return reference
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Interpreta referências no formato usado pelo Lecionário brasileiro:
 * "Lc 10,21-24", "Mt 1, 16. 18-21. 24a", "Mc 14, 12-16. 22-26".
 * Retorna null para formatos não reconhecidos.
 */
export function parseReference(reference: string): ParsedReference | null {
  const cleaned = cleanReference(reference);
  const match = REFERENCE.exec(cleaned);
  if (!match) return null;
  const [, rawBook, rawChapter, rest] = match;
  const book = rawBook.replace(/\s+/g, ' ');
  const chapter = Number(rawChapter);
  if (/[,:]/.test(rest)) {
    return { book, chapter, verses: [], crossChapter: true };
  }
  const verses: number[] = [];
  for (const rawSegment of rest.split(/[.;]/)) {
    const segment = rawSegment.trim();
    if (!segment) continue;
    const range = /^(\d+)[a-z]?\s*(?:[-–]\s*(\d+)[a-z]?)?$/.exec(segment);
    if (!range) return null;
    const start = Number(range[1]);
    const end = range[2] ? Number(range[2]) : start;
    if (end < start || end - start > 200) return null;
    for (let v = start; v <= end; v++) verses.push(v);
  }
  if (verses.length === 0) return null;
  return { book, chapter, verses, crossChapter: false };
}

// Número de versículo colado à palavra seguinte, no início do texto ou após espaço/pontuação.
const VERSE_MARKER = /(?<=^|[\s“"'‘(—–-])(\d{1,3})(?=[^\d\s.,;:)\-–ªº°%])/g;

/**
 * Divide o texto do Evangelho em versículos a partir dos números embutidos
 * pela fonte ("21Naquele momento..."). O texto de cada versículo é preservado
 * exatamente; apenas o número é separado. Um trecho inicial sem número
 * ("Naquele tempo,") é unido ao primeiro versículo.
 *
 * Quando não há numeração reconhecível, divide por frases (number = null).
 */
export function splitVerses(text: string, reference?: string): GospelVerse[] {
  const normalized = text.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];
  const parsed = reference ? parseReference(reference) : null;
  const allowed = parsed && !parsed.crossChapter ? new Set(parsed.verses) : null;

  const markers: { index: number; length: number; number: number }[] = [];
  let last = 0;
  for (const match of normalized.matchAll(VERSE_MARKER)) {
    const n = Number(match[1]);
    const index = match.index ?? 0;
    let accept: boolean;
    if (allowed) {
      accept = allowed.has(n) && n > last;
    } else {
      const chapterReset = parsed?.crossChapter === true && n === 1 && last > 1;
      accept = (n > last && n <= last + 12) || chapterReset;
    }
    if (accept) {
      markers.push({ index, length: match[1].length, number: n });
      last = n;
    }
  }

  if (markers.length < 2 && !(markers.length === 1 && markers[0].index === 0)) {
    return splitSentences(normalized);
  }

  const verses: GospelVerse[] = [];
  const prefix = normalized.slice(0, markers[0].index);
  markers.forEach((marker, i) => {
    const start = marker.index + marker.length;
    const end = i + 1 < markers.length ? markers[i + 1].index : normalized.length;
    let body = normalized.slice(start, end).trim();
    if (i === 0 && prefix.trim()) {
      body = `${prefix.trim()} ${body}`;
    }
    if (body) verses.push({ number: marker.number, text: body });
  });
  return verses;
}

export function splitSentences(text: string): GospelVerse[] {
  return text
    .split(/(?<=[.!?…][”"’']?)\s+(?=[A-ZÀ-Ý“"—–-])/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => ({ number: null, text: part }));
}

/** Texto limpo (sem números de versículos) para uso em imagens e compartilhamento. */
export function joinVerses(verses: GospelVerse[]): string {
  return verses
    .map((v) => v.text.trim())
    .join(' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/**
 * Referência correspondente a um intervalo contínuo de versículos selecionados.
 * Se a seleção cobrir a leitura inteira (ou não for possível calcular),
 * devolve a referência original informada pela fonte.
 */
export function referenceForSelection(
  reference: string,
  allVerses: GospelVerse[],
  selected: GospelVerse[],
): string {
  const original = cleanReference(reference);
  if (selected.length === 0 || selected.length === allVerses.length) return original;
  const parsed = parseReference(reference);
  const first = selected[0].number;
  const last = selected[selected.length - 1].number;
  if (!parsed || parsed.crossChapter || first === null || last === null) {
    return `${original} (trecho)`;
  }
  return first === last
    ? `${parsed.book} ${parsed.chapter},${first}`
    : `${parsed.book} ${parsed.chapter},${first}-${last}`;
}

/** Remove marcação HTML e caracteres de controle de textos vindos de fontes externas. */
export function sanitizePlainText(value: string, maxLength = 20_000): string {
  return (
    value
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/[ \t]+\n/g, '\n')
      .trim()
      .slice(0, maxLength)
  );
}
