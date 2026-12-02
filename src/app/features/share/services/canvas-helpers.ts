import { Box, FontStyle, TextLayout, fontString } from './text-layout';

/** Subconjunto do contexto 2D usado pelos modelos (facilita testes com contexto falso). */
export type Ctx = CanvasRenderingContext2D;

export type GradientStop = [offset: number, color: string];

export function fillLinear(
  ctx: Ctx,
  w: number,
  h: number,
  from: [number, number],
  to: [number, number],
  stops: GradientStop[],
): void {
  const gradient = ctx.createLinearGradient(from[0], from[1], to[0], to[1]);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

export function fillRadial(
  ctx: Ctx,
  w: number,
  h: number,
  center: [number, number],
  r0: number,
  r1: number,
  stops: GradientStop[],
): void {
  const gradient = ctx.createRadialGradient(center[0], center[1], r0, center[0], center[1], r1);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

/** Textura granulada sutil (papel/filme). */
export function grain(
  ctx: Ctx,
  w: number,
  h: number,
  rnd: () => number,
  color: string,
  density = 1 / 220,
): void {
  const count = Math.round(w * h * density);
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = 0.25 + rnd() * 0.75;
    const size = 1 + rnd() * 1.6;
    ctx.fillRect(rnd() * w, rnd() * h, size, size);
  }
  ctx.restore();
}

/** Escurece as bordas (vinheta). */
export function vignette(ctx: Ctx, w: number, h: number, color: string): void {
  const r = Math.hypot(w, h) / 2;
  fillRadial(ctx, w, h, [w / 2, h / 2], r * 0.45, r, [
    [0, 'rgba(0,0,0,0)'],
    [1, color],
  ]);
}

export function cross(
  ctx: Ctx,
  cx: number,
  cy: number,
  size: number,
  color: string,
  lineWidth: number,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - size / 2);
  ctx.lineTo(cx, cy + size / 2);
  ctx.moveTo(cx - size * 0.32, cy - size * 0.18);
  ctx.lineTo(cx + size * 0.32, cy - size * 0.18);
  ctx.stroke();
  ctx.restore();
}

/** Divisor ornamental: linha — losango — linha. */
export function ornamentDivider(
  ctx: Ctx,
  cx: number,
  y: number,
  width: number,
  color: string,
  scale = 1,
): void {
  const d = 7 * scale;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5 * scale;
  ctx.beginPath();
  ctx.moveTo(cx - width / 2, y);
  ctx.lineTo(cx - d * 2.2, y);
  ctx.moveTo(cx + d * 2.2, y);
  ctx.lineTo(cx + width / 2, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, y - d);
  ctx.lineTo(cx + d, y);
  ctx.lineTo(cx, y + d);
  ctx.lineTo(cx - d, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function setLetterSpacing(ctx: Ctx, value: string): void {
  if ('letterSpacing' in ctx) {
    (ctx as Ctx & { letterSpacing: string }).letterSpacing = value;
  }
}

export interface DrawTextOptions {
  align: 'left' | 'center';
  vAlign: 'top' | 'center' | 'bottom';
  color: string;
  style: FontStyle;
  shadow?: { color: string; blur: number };
}

/** Desenha um bloco já diagramado dentro da caixa. Retorna os limites verticais usados. */
export function drawTextBlock(
  ctx: Ctx,
  layout: TextLayout,
  box: Box,
  options: DrawTextOptions,
): { top: number; bottom: number } {
  const top =
    options.vAlign === 'top'
      ? box.y
      : options.vAlign === 'bottom'
        ? box.y + box.height - layout.height
        : box.y + (box.height - layout.height) / 2;
  ctx.save();
  ctx.font = fontString(options.style, layout.fontSize);
  ctx.fillStyle = options.color;
  ctx.textAlign = options.align;
  ctx.textBaseline = 'alphabetic';
  if (options.shadow) {
    ctx.shadowColor = options.shadow.color;
    ctx.shadowBlur = options.shadow.blur;
  }
  const x = options.align === 'center' ? box.x + box.width / 2 : box.x;
  // Linha de base posicionada para centralizar opticamente o texto na altura da linha.
  const baselineOffset = layout.lineHeight / 2 + layout.fontSize * 0.34;
  layout.lines.forEach((line, i) => {
    ctx.fillText(line, x, top + i * layout.lineHeight + baselineOffset);
  });
  ctx.restore();
  return { top, bottom: top + layout.height };
}

/** Desenha uma linha única reduzindo a fonte, se necessário, para caber em `maxWidth`. */
export function drawFittedLine(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  style: FontStyle,
  size: number,
  color: string,
  align: CanvasTextAlign = 'center',
  letterSpacing = '0px',
): number {
  ctx.save();
  setLetterSpacing(ctx, letterSpacing);
  let current = size;
  ctx.font = fontString(style, current);
  while (ctx.measureText(text).width > maxWidth && current > 12) {
    current -= 1;
    ctx.font = fontString(style, current);
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
  return current;
}

/** Rodapé padrão: data da leitura e nome do aplicativo. */
export function footer(
  ctx: Ctx,
  w: number,
  y: number,
  dateLabel: string,
  color: string,
  options: { align?: 'center' | 'split'; margin?: number; brandColor?: string } = {},
): void {
  const style: FontStyle = { family: '"Inter Variable", sans-serif', weight: 600 };
  const dateStyle: FontStyle = { family: '"Inter Variable", sans-serif', weight: 400 };
  const margin = options.margin ?? w * 0.1;
  if (options.align === 'split') {
    drawFittedLine(ctx, dateLabel, margin, y, w / 2 - margin, dateStyle, w * 0.024, color, 'left');
    drawFittedLine(
      ctx,
      'EVANGELHO DIÁRIO',
      w - margin,
      y,
      w / 2 - margin,
      style,
      w * 0.022,
      options.brandColor ?? color,
      'right',
      '4px',
    );
    return;
  }
  drawFittedLine(
    ctx,
    'EVANGELHO DIÁRIO',
    w / 2,
    y,
    w - margin * 2,
    style,
    w * 0.022,
    options.brandColor ?? color,
    'center',
    '5px',
  );
  drawFittedLine(
    ctx,
    dateLabel,
    w / 2,
    y + w * 0.038,
    w - margin * 2,
    dateStyle,
    w * 0.022,
    color,
    'center',
  );
}
