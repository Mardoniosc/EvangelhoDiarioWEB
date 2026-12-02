/**
 * Layout de texto para Canvas: quebra automática de linhas e ajuste dinâmico
 * do tamanho da fonte para caber numa caixa. Funções puras — recebem apenas
 * um "medidor" de texto, o que permite testá-las sem navegador.
 */

export interface TextMeasurer {
  font: string;
  measureText(text: string): { width: number };
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FontStyle {
  family: string;
  weight?: number;
  italic?: boolean;
}

export interface FitOptions {
  maxSize: number;
  minSize: number;
  /** Altura da linha como múltiplo do tamanho da fonte. */
  lineHeight: number;
  step?: number;
}

export interface TextLayout {
  fontSize: number;
  lineHeight: number;
  lines: string[];
  /** Altura total ocupada pelo bloco. */
  height: number;
  /** Largura da linha mais longa. */
  width: number;
  fits: boolean;
}

export function fontString(style: FontStyle, size: number): string {
  const italic = style.italic ? 'italic ' : '';
  return `${italic}${style.weight ?? 400} ${Math.round(size)}px ${style.family}`;
}

/** Quebra o texto em linhas que caibam em `maxWidth`. Palavras muito longas são divididas. */
export function wrapText(measurer: TextMeasurer, text: string, maxWidth: number): string[] {
  const paragraphs = text.split(/\n+/);
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measurer.measureText(candidate).width <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current) lines.push(current);
      if (measurer.measureText(word).width <= maxWidth) {
        current = word;
      } else {
        // Palavra maior que a linha: divide por caracteres.
        let chunk = '';
        for (const char of word) {
          if (measurer.measureText(chunk + char).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = char;
          } else {
            chunk += char;
          }
        }
        current = chunk;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

/**
 * Encontra o maior tamanho de fonte (entre max e min) em que o texto cabe na
 * caixa. Se nem o mínimo couber, retorna `fits: false` — o texto NÃO deve ser
 * desenhado (nunca ultrapassa os limites da imagem).
 */
export function fitText(
  measurer: TextMeasurer,
  text: string,
  box: Pick<Box, 'width' | 'height'>,
  style: FontStyle,
  options: FitOptions,
): TextLayout {
  const step = options.step ?? 2;
  let last: TextLayout | null = null;
  for (let size = options.maxSize; size >= options.minSize; size -= step) {
    measurer.font = fontString(style, size);
    const lines = wrapText(measurer, text, box.width);
    const lineHeight = size * options.lineHeight;
    const height = lines.length * lineHeight;
    const width = Math.max(0, ...lines.map((l) => measurer.measureText(l).width));
    last = {
      fontSize: size,
      lineHeight,
      lines,
      height,
      width,
      fits: height <= box.height && width <= box.width,
    };
    if (last.fits) return last;
  }
  return (
    last ?? {
      fontSize: options.minSize,
      lineHeight: 0,
      lines: [],
      height: 0,
      width: 0,
      fits: false,
    }
  );
}

/** Gerador pseudoaleatório determinístico (texturas estáveis entre renderizações). */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
