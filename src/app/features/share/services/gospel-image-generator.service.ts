import { Injectable } from '@angular/core';
import { ImageExportType, ImageQuality } from '../../../core/models/preferences.model';
import { FREE_MAX_HEIGHT, FREE_MIN_HEIGHT, ImageFormat } from './image-formats';
import { ImageContent, ImageTemplate, fitOptionsFor } from './image-templates';
import { Ctx } from './canvas-helpers';
import { TextLayout, fitText, seededRandom } from './text-layout';

export interface RenderRequest {
  template: ImageTemplate;
  format: ImageFormat;
  content: ImageContent;
}

export interface RenderResult {
  width: number;
  height: number;
  layout: TextLayout;
  /** false quando o trecho não cabe na imagem — o texto não é desenhado. */
  fits: boolean;
}

/** Fontes usadas nas artes — carregadas antes de desenhar no Canvas. */
const CANVAS_FONTS = [
  '400 40px "Lora Variable"',
  'italic 500 40px "Lora Variable"',
  '600 40px "Lora Variable"',
  '500 40px "Cormorant Garamond Variable"',
  'italic 500 40px "Cormorant Garamond Variable"',
  '700 40px "Cormorant Garamond Variable"',
  '400 40px "Playfair Display Variable"',
  'italic 400 40px "Playfair Display Variable"',
  '400 40px "Inter Variable"',
  '600 40px "Inter Variable"',
];

/**
 * GospelImageGenerator — gera artes com trechos do Evangelho usando a Canvas
 * API, inteiramente no navegador (funciona offline).
 *
 * - Quebra de linhas automática e ajuste dinâmico do tamanho da fonte.
 * - Margens de segurança definidas por modelo (caixa de texto).
 * - O texto bíblico é desenhado exatamente como recebido. Se não couber nem no
 *   menor tamanho permitido, NÃO é desenhado e `fits` retorna false.
 */
@Injectable({ providedIn: 'root' })
export class GospelImageGenerator {
  private fontsReady: Promise<void> | null = null;

  /** Garante que as fontes estejam carregadas (FontFaceSet), para medidas corretas. */
  ensureFonts(): Promise<void> {
    if (!this.fontsReady) {
      const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
      this.fontsReady = fonts
        ? Promise.allSettled(CANVAS_FONTS.map((f) => fonts.load(f))).then(() => undefined)
        : Promise.resolve();
    }
    return this.fontsReady;
  }

  /** Altura efetiva do formato (calculada para o formato livre). */
  resolveHeight(ctx: Ctx, request: RenderRequest): number {
    const { format, template, content } = request;
    if (format.height !== 'auto') return format.height;
    const w = format.width;
    const preferred = { ...fitOptionsFor(template, w) };
    // No formato livre, a fonte fica confortável e a altura se adapta ao texto.
    preferred.minSize = Math.round(w * 0.05);
    for (let h = FREE_MIN_HEIGHT; h <= FREE_MAX_HEIGHT; h += 30) {
      const box = template.textBox(w, h);
      if (box.height <= 0) continue;
      if (fitText(ctx, content.text, box, template.bodyStyle, preferred).fits) return h;
    }
    return FREE_MAX_HEIGHT;
  }

  /** Mede o texto sem desenhar (para validar o trecho antes da renderização). */
  measure(ctx: Ctx, request: RenderRequest, height: number): TextLayout {
    const w = request.format.width;
    const box = request.template.textBox(w, height);
    return fitText(
      ctx,
      request.content.text,
      box,
      request.template.bodyStyle,
      fitOptionsFor(request.template, w),
    );
  }

  /**
   * Desenha a arte no contexto informado, já dimensionado para (width × height)
   * em coordenadas lógicas. `scale` permite desenhar miniaturas.
   */
  renderTo(ctx: Ctx, request: RenderRequest, height: number, scale = 1): RenderResult {
    const w = request.format.width;
    const h = height;
    const box = request.template.textBox(w, h);
    const layout = this.measure(ctx, request, h);
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    request.template.render({
      ctx,
      w,
      h,
      content: request.content,
      layout: layout.fits ? layout : null,
      box,
      rnd: seededRandom(`${request.template.id}:${w}x${h}`),
    });
    ctx.restore();
    return { width: w, height: h, layout, fits: layout.fits };
  }

  /** Renderiza em um canvas (redimensionando-o) na resolução final. */
  render(canvas: HTMLCanvasElement, request: RenderRequest): RenderResult {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponível neste navegador.');
    const height = this.resolveHeight(ctx, request);
    canvas.width = request.format.width;
    canvas.height = height;
    return this.renderTo(ctx, request, height);
  }

  /** Miniatura: desenha a arte reduzida para caber em `maxWidth`. */
  renderThumbnail(
    canvas: HTMLCanvasElement,
    request: RenderRequest,
    maxWidth: number,
  ): RenderResult {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponível neste navegador.');
    const height = this.resolveHeight(ctx, request);
    const ratio = window.devicePixelRatio || 1;
    const scale = (maxWidth * ratio) / request.format.width;
    canvas.width = Math.round(request.format.width * scale);
    canvas.height = Math.round(height * scale);
    return this.renderTo(ctx, request, height, scale);
  }

  /** Exporta o canvas como PNG ou JPEG. */
  toBlob(canvas: HTMLCanvasElement, type: ImageExportType, quality: ImageQuality): Promise<Blob> {
    const q = type === 'image/jpeg' ? (quality === 'high' ? 0.95 : 0.82) : undefined;
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Não foi possível gerar a imagem.'))),
        type,
        q,
      );
    });
  }

  /** Gera a imagem final em um canvas próprio, fora da tela. */
  async generate(
    request: RenderRequest,
    type: ImageExportType,
    quality: ImageQuality,
  ): Promise<{ blob: Blob; result: RenderResult }> {
    await this.ensureFonts();
    const canvas = document.createElement('canvas');
    const result = this.render(canvas, request);
    if (!result.fits) {
      throw new Error('O trecho selecionado é longo demais para este formato.');
    }
    const blob = await this.toBlob(canvas, type, quality);
    return { blob, result };
  }
}
