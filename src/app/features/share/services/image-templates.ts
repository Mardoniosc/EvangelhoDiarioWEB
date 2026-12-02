import {
  Ctx,
  cross,
  drawFittedLine,
  drawTextBlock,
  fillLinear,
  fillRadial,
  footer,
  grain,
  ornamentDivider,
  vignette,
} from './canvas-helpers';
import { Box, FitOptions, FontStyle, TextLayout, fontString } from './text-layout';

export const LORA = '"Lora Variable", Georgia, serif';
export const CORMORANT = '"Cormorant Garamond Variable", Georgia, serif';
export const PLAYFAIR = '"Playfair Display Variable", Georgia, serif';
export const INTER = '"Inter Variable", system-ui, sans-serif';

/** Conteúdo da arte. O texto é usado exatamente como recebido. */
export interface ImageContent {
  text: string;
  reference: string;
  dateLabel: string;
}

export interface RenderInput {
  ctx: Ctx;
  w: number;
  h: number;
  content: ImageContent;
  /** Diagramação do texto; null quando o trecho não cabe (o texto não é desenhado). */
  layout: TextLayout | null;
  box: Box;
  rnd: () => number;
}

export interface ImageTemplate {
  id: string;
  name: string;
  description: string;
  /** Cores para pré-visualização rápida (antes da miniatura ficar pronta). */
  swatch: [string, string];
  bodyStyle: FontStyle;
  lineHeight: number;
  /** Ajustes de tamanho de fonte (fração da largura). */
  fit?: { max?: number; min?: number };
  textBox(w: number, h: number): Box;
  render(input: RenderInput): void;
}

export function fitOptionsFor(template: ImageTemplate, w: number): FitOptions {
  return {
    maxSize: Math.round(w * (template.fit?.max ?? 0.064)),
    minSize: Math.round(w * (template.fit?.min ?? 0.028)),
    lineHeight: template.lineHeight,
    step: 2,
  };
}

// ---------------------------------------------------------------------------
// 1. Marinho e Dourado — moldura dupla, cruz, composição central clássica.
// ---------------------------------------------------------------------------
const marinhoDourado: ImageTemplate = {
  id: 'marinho-dourado',
  name: 'Marinho e Dourado',
  description: 'Moldura dupla dourada, cruz e texto centralizado',
  swatch: ['#0d1833', '#c9a65a'],
  bodyStyle: { family: LORA, weight: 400 },
  lineHeight: 1.5,
  textBox(w, h) {
    const top = h * 0.105 + w * 0.15;
    const bottom = h - w * 0.29;
    return { x: w * 0.14, y: top, width: w * 0.72, height: bottom - top };
  },
  render({ ctx, w, h, content, layout, box, rnd }) {
    fillLinear(
      ctx,
      w,
      h,
      [0, 0],
      [w, h],
      [
        [0, '#0d1833'],
        [0.55, '#1d3263'],
        [1, '#0a1229'],
      ],
    );
    fillRadial(ctx, w, h, [w / 2, h * 0.1], 0, w * 0.75, [
      [0, 'rgba(217,184,113,0.24)'],
      [1, 'rgba(217,184,113,0)'],
    ]);
    grain(ctx, w, h, rnd, 'rgba(255,255,255,0.05)', 1 / 500);
    const m = w * 0.045;
    ctx.save();
    ctx.strokeStyle = '#c9a65a';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
    ctx.lineWidth = 1;
    ctx.strokeRect(m + 14, m + 14, w - 2 * m - 28, h - 2 * m - 28);
    ctx.restore();
    const crossY = h * 0.105;
    cross(ctx, w / 2, crossY, w * 0.055, '#d9b871', 4);
    drawFittedLine(
      ctx,
      'EVANGELHO DO DIA',
      w / 2,
      crossY + w * 0.065,
      w * 0.6,
      { family: INTER, weight: 600 },
      w * 0.022,
      '#d9b871',
      'center',
      '6px',
    );
    ornamentDivider(ctx, w / 2, crossY + w * 0.105, w * 0.32, '#c9a65a', w / 1080);
    if (layout) {
      const { bottom } = drawTextBlock(ctx, layout, box, {
        align: 'center',
        vAlign: 'center',
        color: '#f6f0e1',
        style: this.bodyStyle,
      });
      drawFittedLine(
        ctx,
        content.reference,
        w / 2,
        bottom + w * 0.07,
        box.width,
        { family: CORMORANT, weight: 600, italic: true },
        w * 0.052,
        '#e0c27f',
      );
    }
    footer(ctx, w, h - m - w * 0.085, content.dateLabel, 'rgba(246,240,225,0.75)', {
      brandColor: '#d9b871',
    });
  },
};

// ---------------------------------------------------------------------------
// 2. Lírio — roxo e rosa, aspas gigantes, texto alinhado à esquerda em itálico.
// ---------------------------------------------------------------------------
const roxoRosa: ImageTemplate = {
  id: 'roxo-rosa',
  name: 'Lírio',
  description: 'Roxo com rosa suave, aspas decorativas e itálico elegante',
  swatch: ['#5b2a76', '#e7a3bd'],
  bodyStyle: { family: PLAYFAIR, weight: 400, italic: true },
  lineHeight: 1.45,
  textBox(w, h) {
    const top = h * 0.2;
    return { x: w * 0.12, y: top, width: w * 0.76, height: h * 0.74 - top - w * 0.03 };
  },
  render({ ctx, w, h, content, layout, box, rnd }) {
    fillLinear(
      ctx,
      w,
      h,
      [0, 0],
      [w * 0.35, h],
      [
        [0, '#3b1856'],
        [0.5, '#7b3f8f'],
        [1, '#c97a9e'],
      ],
    );
    fillRadial(ctx, w, h, [w * 0.85, h * 0.92], 0, w * 0.95, [
      [0, 'rgba(255,196,214,0.55)'],
      [1, 'rgba(255,196,214,0)'],
    ]);
    ctx.save();
    for (let i = 0; i < 10; i++) {
      ctx.globalAlpha = 0.04 + rnd() * 0.06;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, w * (0.03 + rnd() * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.font = fontString({ family: PLAYFAIR, weight: 700 }, w * 0.42);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('“', w * 0.06, h * 0.005);
    ctx.restore();
    if (layout) {
      const { bottom } = drawTextBlock(ctx, layout, box, {
        align: 'left',
        vAlign: 'center',
        color: '#ffffff',
        style: this.bodyStyle,
        shadow: { color: 'rgba(40,10,50,0.25)', blur: 10 },
      });
      const y = bottom + w * 0.065;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,227,236,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(box.x, y);
      ctx.lineTo(box.x + w * 0.08, y);
      ctx.stroke();
      ctx.restore();
      drawFittedLine(
        ctx,
        content.reference,
        box.x + w * 0.105,
        y,
        w * 0.6,
        { family: INTER, weight: 600 },
        w * 0.032,
        '#ffe3ec',
        'left',
        '2px',
      );
    }
    footer(ctx, w, h - w * 0.08, content.dateLabel, 'rgba(255,255,255,0.8)', {
      align: 'split',
      margin: w * 0.12,
    });
  },
};

// ---------------------------------------------------------------------------
// 3. Pergaminho — bege e dourado, textura de papel, cantos ornamentais, título.
// ---------------------------------------------------------------------------
function cornerFlourish(
  ctx: Ctx,
  x: number,
  y: number,
  sx: number,
  sy: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.moveTo(size * 0.18, size * 0.7);
  ctx.quadraticCurveTo(size * 0.18, size * 0.18, size * 0.7, size * 0.18);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(size * 0.32, size * 0.32, size * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const begeDourado: ImageTemplate = {
  id: 'bege-dourado',
  name: 'Pergaminho',
  description: 'Bege com dourado, textura de papel e cantos ornamentais',
  swatch: ['#f1e6cf', '#a57c2c'],
  bodyStyle: { family: CORMORANT, weight: 500 },
  lineHeight: 1.32,
  fit: { max: 0.074, min: 0.034 },
  textBox(w, h) {
    const top = h * 0.12 + w * 0.12;
    const bottom = h - w * 0.29;
    return { x: w * 0.14, y: top, width: w * 0.72, height: bottom - top };
  },
  render({ ctx, w, h, content, layout, box, rnd }) {
    fillLinear(
      ctx,
      w,
      h,
      [0, 0],
      [0, h],
      [
        [0, '#f7efde'],
        [1, '#e8d6b0'],
      ],
    );
    grain(ctx, w, h, rnd, 'rgba(122,90,38,0.10)', 1 / 140);
    vignette(ctx, w, h, 'rgba(120,85,30,0.30)');
    const m = w * 0.06;
    const s = w * 0.11;
    cornerFlourish(ctx, m, m, 1, 1, s, '#a57c2c');
    cornerFlourish(ctx, w - m, m, -1, 1, s, '#a57c2c');
    cornerFlourish(ctx, m, h - m, 1, -1, s, '#a57c2c');
    cornerFlourish(ctx, w - m, h - m, -1, -1, s, '#a57c2c');
    drawFittedLine(
      ctx,
      'Evangelho do Dia',
      w / 2,
      h * 0.12,
      w * 0.6,
      { family: CORMORANT, weight: 600, italic: true },
      w * 0.068,
      '#6b4f1d',
    );
    ornamentDivider(ctx, w / 2, h * 0.12 + w * 0.06, w * 0.3, '#a57c2c', w / 1080);
    if (layout) {
      const { bottom } = drawTextBlock(ctx, layout, box, {
        align: 'center',
        vAlign: 'center',
        color: '#3b2a12',
        style: this.bodyStyle,
      });
      drawFittedLine(
        ctx,
        content.reference,
        w / 2,
        bottom + w * 0.065,
        box.width,
        { family: LORA, weight: 500, italic: true },
        w * 0.036,
        '#8a6420',
      );
    }
    footer(ctx, w, h - w * 0.16, content.dateLabel, '#7a6440', { brandColor: '#8a6420' });
  },
};

// ---------------------------------------------------------------------------
// 4. Oliveira — verde-escuro e dourado, arco de vitral e ramo de oliveira.
// ---------------------------------------------------------------------------
function oliveBranch(ctx: Ctx, cx: number, cy: number, width: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - width / 2, cy + width * 0.06);
  ctx.quadraticCurveTo(cx, cy - width * 0.08, cx + width / 2, cy + width * 0.06);
  ctx.stroke();
  const leaves = 9;
  for (let i = 0; i < leaves; i++) {
    const t = i / (leaves - 1);
    const x = cx - width / 2 + t * width;
    const y = cy + width * 0.06 - 4 * t * (1 - t) * width * 0.07;
    const up = i % 2 === 0 ? -1 : 1;
    ctx.beginPath();
    ctx.ellipse(x, y + up * width * 0.045, width * 0.07, width * 0.022, up * 0.55, 0, Math.PI * 2);
    ctx.globalAlpha = 0.85;
    ctx.fill();
  }
  ctx.restore();
}

const verdeDourado: ImageTemplate = {
  id: 'verde-dourado',
  name: 'Oliveira',
  description: 'Verde-escuro com dourado, arco de vitral e ramo de oliveira',
  swatch: ['#0f2e22', '#d9b871'],
  bodyStyle: { family: LORA, weight: 400 },
  lineHeight: 1.5,
  fit: { max: 0.058 },
  textBox(w, h) {
    const r = w * 0.41;
    const top = h * 0.07 + r * 0.62;
    const bottom = h * 0.93 - w * 0.2;
    return { x: w * 0.17, y: top, width: w * 0.66, height: bottom - top };
  },
  render({ ctx, w, h, content, layout, box, rnd }) {
    fillLinear(
      ctx,
      w,
      h,
      [0, 0],
      [0, h],
      [
        [0, '#0c261c'],
        [0.55, '#1c4a36'],
        [1, '#0f2e22'],
      ],
    );
    fillRadial(ctx, w, h, [w / 2, h * 0.25], 0, w * 0.7, [
      [0, 'rgba(233,217,180,0.14)'],
      [1, 'rgba(233,217,180,0)'],
    ]);
    grain(ctx, w, h, rnd, 'rgba(255,255,255,0.04)', 1 / 600);
    const x0 = w * 0.09;
    const x1 = w * 0.91;
    const r = (x1 - x0) / 2;
    const top = h * 0.07;
    const bottom = h * 0.93;
    const arch = (inset: number, lineWidth: number) => {
      ctx.beginPath();
      ctx.moveTo(x0 + inset, bottom - inset);
      ctx.lineTo(x0 + inset, top + r);
      ctx.arc(w / 2, top + r, r - inset, Math.PI, Math.PI * 2);
      ctx.lineTo(x1 - inset, bottom - inset);
      ctx.closePath();
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    };
    ctx.save();
    ctx.strokeStyle = '#d9b871';
    arch(0, 2.5);
    ctx.globalAlpha = 0.6;
    arch(16, 1);
    ctx.restore();
    oliveBranch(ctx, w / 2, top + r * 0.36, w * 0.26, '#d9b871');
    if (layout) {
      const { bottom: textBottom } = drawTextBlock(ctx, layout, box, {
        align: 'center',
        vAlign: 'center',
        color: '#f1ead2',
        style: this.bodyStyle,
      });
      drawFittedLine(
        ctx,
        content.reference,
        w / 2,
        textBottom + w * 0.065,
        box.width,
        { family: INTER, weight: 600 },
        w * 0.03,
        '#d9b871',
        'center',
        '3px',
      );
    }
    footer(ctx, w, bottom - w * 0.095, content.dateLabel, 'rgba(241,234,210,0.72)', {
      brandColor: '#d9b871',
    });
  },
};

// ---------------------------------------------------------------------------
// 5. Luz Divina — azul e violeta, raios de luz, referência em destaque no topo.
// ---------------------------------------------------------------------------
function sparkle(ctx: Ctx, cx: number, cy: number, size: number, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.quadraticCurveTo(cx, cy, cx + size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + size);
  ctx.quadraticCurveTo(cx, cy, cx - size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - size);
  ctx.fill();
  ctx.restore();
}

const azulVioleta: ImageTemplate = {
  id: 'azul-violeta',
  name: 'Luz Divina',
  description: 'Azul com violeta, raios de luz e referência em destaque',
  swatch: ['#1f3a8a', '#7b4cc2'],
  bodyStyle: { family: INTER, weight: 400 },
  lineHeight: 1.55,
  fit: { max: 0.056, min: 0.026 },
  textBox(w, h) {
    const top = h * 0.1 + w * 0.2;
    const bottom = h - w * 0.2;
    return { x: w * 0.12, y: top, width: w * 0.76, height: bottom - top };
  },
  render({ ctx, w, h, content, layout, box }) {
    fillLinear(
      ctx,
      w,
      h,
      [0, 0],
      [0, h],
      [
        [0, '#16306e'],
        [0.55, '#3a2b85'],
        [1, '#1f1048'],
      ],
    );
    ctx.save();
    const ox = w / 2;
    const oy = -h * 0.08;
    const rays = 16;
    for (let i = 0; i < rays; i++) {
      const angle = Math.PI * (0.12 + (0.76 * i) / (rays - 1));
      const spread = 0.035;
      const len = h * 1.8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(255,230,170,0.035)';
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(angle - spread) * len, oy + Math.sin(angle - spread) * len);
      ctx.lineTo(ox + Math.cos(angle + spread) * len, oy + Math.sin(angle + spread) * len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    fillRadial(ctx, w, h, [w / 2, 0], 0, w * 0.7, [
      [0, 'rgba(255,228,170,0.38)'],
      [1, 'rgba(255,228,170,0)'],
    ]);
    const top = h * 0.1;
    sparkle(ctx, w / 2, top, w * 0.03, '#ffe6a8');
    drawFittedLine(
      ctx,
      content.reference,
      w / 2,
      top + w * 0.09,
      w * 0.8,
      { family: PLAYFAIR, weight: 600, italic: true },
      w * 0.064,
      '#ffe0a3',
    );
    ctx.save();
    ctx.strokeStyle = 'rgba(255,224,163,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2 - w * 0.06, top + w * 0.145);
    ctx.lineTo(w / 2 + w * 0.06, top + w * 0.145);
    ctx.stroke();
    ctx.restore();
    if (layout) {
      drawTextBlock(ctx, layout, box, {
        align: 'center',
        vAlign: 'center',
        color: '#ffffff',
        style: this.bodyStyle,
      });
    }
    footer(ctx, w, h - w * 0.12, content.dateLabel, 'rgba(255,255,255,0.72)', {
      brandColor: '#ffe0a3',
    });
  },
};

// ---------------------------------------------------------------------------
// 6. Noite Sagrada — preto e dourado, céu estrelado, referência monumental.
// ---------------------------------------------------------------------------
const pretoDourado: ImageTemplate = {
  id: 'preto-dourado',
  name: 'Noite Sagrada',
  description: 'Preto com dourado, céu estrelado e referência monumental',
  swatch: ['#09090b', '#d9b871'],
  bodyStyle: { family: CORMORANT, weight: 500, italic: true },
  lineHeight: 1.3,
  fit: { max: 0.074, min: 0.034 },
  textBox(w, h) {
    const top = h * 0.08 + w * 0.2;
    const bottom = h - w * 0.17;
    return { x: w * 0.1, y: top, width: w * 0.8, height: bottom - top };
  },
  render({ ctx, w, h, content, layout, box, rnd }) {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, w, h);
    fillRadial(ctx, w, h, [w * 0.72, h * 0.32], 0, w * 0.95, [
      [0, 'rgba(201,166,90,0.22)'],
      [1, 'rgba(201,166,90,0)'],
    ]);
    ctx.save();
    for (let i = 0; i < 150; i++) {
      ctx.globalAlpha = 0.2 + rnd() * 0.7;
      ctx.fillStyle = rnd() > 0.7 ? '#e9cf8f' : '#fff6e5';
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, 0.6 + rnd() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    const refY = h * 0.08 + w * 0.06;
    drawFittedLine(
      ctx,
      content.reference,
      w * 0.1,
      refY,
      w * 0.8,
      { family: PLAYFAIR, weight: 700 },
      w * 0.095,
      '#d9b871',
      'left',
    );
    ctx.save();
    ctx.strokeStyle = '#d9b871';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.1, refY + w * 0.08);
    ctx.lineTo(w * 0.36, refY + w * 0.08);
    ctx.stroke();
    ctx.restore();
    if (layout) {
      drawTextBlock(ctx, layout, box, {
        align: 'left',
        vAlign: 'top',
        color: '#f3e6c8',
        style: this.bodyStyle,
      });
    }
    footer(ctx, w, h - w * 0.08, content.dateLabel, 'rgba(243,230,200,0.7)', {
      align: 'split',
      brandColor: '#d9b871',
    });
  },
};

// ---------------------------------------------------------------------------
// 7. Simplicidade — branco minimalista, barra dourada lateral, muito respiro.
// ---------------------------------------------------------------------------
const brancoMinimalista: ImageTemplate = {
  id: 'branco-minimalista',
  name: 'Simplicidade',
  description: 'Branco minimalista com barra dourada e muito respiro',
  swatch: ['#fbfaf7', '#1c2b4f'],
  bodyStyle: { family: LORA, weight: 400 },
  lineHeight: 1.55,
  fit: { max: 0.058 },
  textBox(w, h) {
    const top = h * 0.1 + w * 0.15;
    const bottom = h - w * 0.19;
    return { x: w * 0.15, y: top, width: w * 0.73, height: bottom - top };
  },
  render({ ctx, w, h, content, layout, box }) {
    fillLinear(
      ctx,
      w,
      h,
      [0, 0],
      [0, h],
      [
        [0, '#ffffff'],
        [1, '#f3efe7'],
      ],
    );
    ctx.save();
    ctx.strokeStyle = 'rgba(201,166,90,0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(w * 0.94, h * 0.9, w * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.94, h * 0.9, w * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // O cabeçalho acompanha o bloco de texto (fica logo acima dele), sempre
    // dentro da área reservada entre h*0.1 e box.y.
    let headerTop = h * 0.1;
    if (layout) {
      const { top: textTop, bottom } = drawTextBlock(ctx, layout, box, {
        align: 'left',
        vAlign: 'center',
        color: '#1c2b4f',
        style: this.bodyStyle,
      });
      ctx.fillStyle = '#c9a65a';
      ctx.fillRect(w * 0.1, textTop + 6, 5, Math.max(0, bottom - textTop - 12));
      headerTop = Math.max(h * 0.1, textTop - w * 0.15);
    }
    drawFittedLine(
      ctx,
      'EVANGELHO DO DIA',
      box.x,
      headerTop,
      w * 0.6,
      { family: INTER, weight: 600 },
      w * 0.024,
      '#a57c2c',
      'left',
      '5px',
    );
    drawFittedLine(
      ctx,
      content.reference,
      box.x,
      headerTop + w * 0.065,
      w * 0.73,
      { family: LORA, weight: 600 },
      w * 0.05,
      '#1c2b4f',
      'left',
    );
    const fy = h - w * 0.09;
    cross(ctx, w * 0.115, fy, w * 0.04, '#1c2b4f', 3);
    drawFittedLine(
      ctx,
      'EVANGELHO DIÁRIO',
      w * 0.15,
      fy,
      w * 0.4,
      { family: INTER, weight: 600 },
      w * 0.022,
      '#1c2b4f',
      'left',
      '4px',
    );
    drawFittedLine(
      ctx,
      content.dateLabel,
      w * 0.9,
      fy,
      w * 0.4,
      { family: INTER, weight: 400 },
      w * 0.022,
      '#646b7d',
      'right',
    );
  },
};

// ---------------------------------------------------------------------------
// 8. Entardecer — degradê de pôr do sol, sol e colinas em silhueta.
// ---------------------------------------------------------------------------
const porDoSol: ImageTemplate = {
  id: 'por-do-sol',
  name: 'Entardecer',
  description: 'Degradê de pôr do sol com sol e colinas em silhueta',
  swatch: ['#f27b5c', '#3a1f5c'],
  bodyStyle: { family: PLAYFAIR, weight: 400 },
  lineHeight: 1.45,
  fit: { max: 0.06 },
  textBox(w, h) {
    const top = h * 0.1;
    const bottom = h * 0.62 - w * 0.08;
    return { x: w * 0.11, y: top, width: w * 0.78, height: bottom - top };
  },
  render({ ctx, w, h, content, layout, box }) {
    fillLinear(
      ctx,
      w,
      h,
      [0, 0],
      [0, h],
      [
        [0, '#3a1f5c'],
        [0.42, '#b4477a'],
        [0.68, '#f27b5c'],
        [0.85, '#ffb36b'],
        [1, '#ffcf8a'],
      ],
    );
    const sunY = h * 0.8;
    fillRadial(ctx, w, h, [w / 2, sunY], 0, w * 0.6, [
      [0, 'rgba(255,226,154,0.55)'],
      [1, 'rgba(255,226,154,0)'],
    ]);
    ctx.save();
    const sun = ctx.createLinearGradient(0, sunY - w * 0.24, 0, sunY + w * 0.24);
    sun.addColorStop(0, '#fff0b8');
    sun.addColorStop(1, '#ff9e5e');
    ctx.fillStyle = sun;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(w / 2, sunY, w * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#5b2a5e';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.84);
    ctx.quadraticCurveTo(w * 0.25, h * 0.79, w * 0.5, h * 0.835);
    ctx.quadraticCurveTo(w * 0.78, h * 0.875, w, h * 0.8);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a1640';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.875);
    ctx.quadraticCurveTo(w * 0.35, h * 0.83, w * 0.62, h * 0.875);
    ctx.quadraticCurveTo(w * 0.85, h * 0.905, w, h * 0.86);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    if (layout) {
      const { bottom } = drawTextBlock(ctx, layout, box, {
        align: 'center',
        vAlign: 'center',
        color: '#ffffff',
        style: this.bodyStyle,
        shadow: { color: 'rgba(60,20,60,0.35)', blur: 18 },
      });
      drawFittedLine(
        ctx,
        content.reference,
        w / 2,
        bottom + w * 0.06,
        box.width,
        { family: INTER, weight: 600 },
        w * 0.03,
        '#fff1e0',
        'center',
        '3px',
      );
    }
    footer(ctx, w, h - w * 0.085, content.dateLabel, 'rgba(255,240,230,0.82)');
  },
};

export const IMAGE_TEMPLATES: readonly ImageTemplate[] = [
  marinhoDourado,
  roxoRosa,
  begeDourado,
  verdeDourado,
  azulVioleta,
  pretoDourado,
  brancoMinimalista,
  porDoSol,
];

export function templateById(id: string): ImageTemplate {
  return IMAGE_TEMPLATES.find((t) => t.id === id) ?? IMAGE_TEMPLATES[0];
}
