import { FakeGradient, fakeCtx } from '../../../../testing/fake-canvas';
import { GospelImageGenerator } from './gospel-image-generator.service';
import { FREE_MAX_HEIGHT, FREE_MIN_HEIGHT, IMAGE_FORMATS, formatById } from './image-formats';
import { IMAGE_TEMPLATES, ImageContent, templateById } from './image-templates';
import { fitText, seededRandom, wrapText } from './text-layout';

const SHORT: ImageContent = {
  text: 'Naquele momento, Jesus exultou no Espírito Santo e disse: “Eu te louvo, Pai, Senhor do céu e da terra”.',
  reference: 'Lc 10,21',
  dateLabel: '1 de dezembro de 2026',
};

const LONG: ImageContent = {
  ...SHORT,
  text: Array.from({ length: 220 }, () => 'palavra').join(' '),
};

describe('text-layout', () => {
  it('quebra linhas respeitando a largura máxima', () => {
    const ctx = fakeCtx();
    ctx.font = '400 20px serif';
    const lines = wrapText(ctx, 'um dois três quatro cinco seis sete oito', 100); // 10 caracteres por linha
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) expect(ctx.measureText(line).width).toBeLessThanOrEqual(100);
    expect(lines.join(' ')).toBe('um dois três quatro cinco seis sete oito');
  });

  it('divide palavras maiores que a linha', () => {
    const ctx = fakeCtx();
    ctx.font = '400 20px serif';
    expect(wrapText(ctx, 'abcdefghijklmnopqrstuvwxyz', 100)).toEqual([
      'abcdefghij',
      'klmnopqrst',
      'uvwxyz',
    ]);
  });

  it('ajusta dinamicamente o tamanho da fonte para caber na caixa', () => {
    const ctx = fakeCtx();
    const style = { family: 'serif' };
    const small = fitText(ctx, 'texto curto', { width: 800, height: 400 }, style, {
      maxSize: 60,
      minSize: 20,
      lineHeight: 1.5,
    });
    const big = fitText(ctx, SHORT.text.repeat(3), { width: 800, height: 400 }, style, {
      maxSize: 60,
      minSize: 20,
      lineHeight: 1.5,
    });
    expect(small.fontSize).toBe(60);
    expect(big.fontSize).toBeLessThan(60);
    expect(big.fits).toBe(true);
    expect(big.height).toBeLessThanOrEqual(400);
  });

  it('informa quando o texto não cabe nem no tamanho mínimo', () => {
    const ctx = fakeCtx();
    const result = fitText(
      ctx,
      LONG.text,
      { width: 300, height: 100 },
      { family: 'serif' },
      { maxSize: 40, minSize: 20, lineHeight: 1.5 },
    );
    expect(result.fits).toBe(false);
  });

  it('gera texturas determinísticas', () => {
    const a = seededRandom('modelo');
    const b = seededRandom('modelo');
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe('GospelImageGenerator', () => {
  const generator = new GospelImageGenerator();

  it('oferece 8 modelos distintos e 4 formatos', () => {
    expect(IMAGE_TEMPLATES).toHaveLength(8);
    expect(new Set(IMAGE_TEMPLATES.map((t) => t.id)).size).toBe(8);
    // Modelos variam também em tipografia e composição, não só em cores.
    expect(new Set(IMAGE_TEMPLATES.map((t) => t.bodyStyle.family)).size).toBeGreaterThanOrEqual(4);
    expect(IMAGE_FORMATS.map((f) => [f.width, f.height])).toEqual([
      [1080, 1350],
      [1080, 1920],
      [1080, 1080],
      [1080, 'auto'],
    ]);
  });

  it.each(IMAGE_TEMPLATES.map((t) => [t.id]))(
    'renderiza o modelo %s com degradê, referência, texto, data e marca',
    (id) => {
      const ctx = fakeCtx();
      const result = generator.renderTo(
        ctx,
        { template: templateById(id), format: formatById('feed'), content: SHORT },
        1350,
      );
      expect(result.fits).toBe(true);
      expect((ctx as unknown as { gradients: FakeGradient[] }).gradients.length).toBeGreaterThan(0);
      const texts = ctx.texts();
      expect(texts).toContain('Lc 10,21');
      expect(texts).toContain('EVANGELHO DIÁRIO');
      expect(texts).toContain('1 de dezembro de 2026');
      // O texto bíblico é desenhado sem alterações (apenas quebrado em linhas).
      const bodyLines = result.layout.lines;
      expect(bodyLines.join(' ')).toBe(SHORT.text);
      for (const line of bodyLines) expect(texts).toContain(line);
    },
  );

  it('mantém o texto dentro das margens de segurança em todos os formatos', () => {
    for (const template of IMAGE_TEMPLATES) {
      for (const format of IMAGE_FORMATS) {
        const ctx = fakeCtx();
        const height = generator.resolveHeight(ctx, { template, format, content: SHORT });
        const box = template.textBox(format.width, height);
        const result = generator.renderTo(ctx, { template, format, content: SHORT }, height);
        expect(box.x).toBeGreaterThanOrEqual(format.width * 0.08);
        expect(box.x + box.width).toBeLessThanOrEqual(format.width * 0.92);
        expect(result.layout.height).toBeLessThanOrEqual(box.height);
        expect(result.layout.width).toBeLessThanOrEqual(box.width);
      }
    }
  });

  it('usa fonte menor para trechos mais longos', () => {
    const template = templateById('marinho-dourado');
    const format = formatById('feed');
    const short = generator.measure(fakeCtx(), { template, format, content: SHORT }, 1350);
    const medium = generator.measure(
      fakeCtx(),
      { template, format, content: { ...SHORT, text: SHORT.text.repeat(3) } },
      1350,
    );
    expect(medium.fontSize).toBeLessThan(short.fontSize);
  });

  it('não desenha texto que ultrapassaria os limites (trecho longo demais)', () => {
    const ctx = fakeCtx();
    const result = generator.renderTo(
      ctx,
      { template: templateById('marinho-dourado'), format: formatById('square'), content: LONG },
      1080,
    );
    expect(result.fits).toBe(false);
    expect(ctx.texts().some((t) => t.includes('palavra'))).toBe(false);
  });

  it('adapta a altura no formato livre', () => {
    const template = templateById('branco-minimalista');
    const format = formatById('free');
    const shortH = generator.resolveHeight(fakeCtx(), { template, format, content: SHORT });
    const longH = generator.resolveHeight(fakeCtx(), {
      template,
      format,
      content: { ...SHORT, text: SHORT.text.repeat(4) },
    });
    expect(shortH).toBeGreaterThanOrEqual(FREE_MIN_HEIGHT);
    expect(longH).toBeGreaterThan(shortH);
    expect(longH).toBeLessThanOrEqual(FREE_MAX_HEIGHT);
  });

  it('valida as dimensões do canvas e exporta PNG', async () => {
    const ctx = fakeCtx();
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ctx,
      toBlob: (cb: (b: Blob | null) => void, type: string) => cb(new Blob(['png'], { type })),
    } as unknown as HTMLCanvasElement;
    const story = generator.render(canvas, {
      template: templateById('por-do-sol'),
      format: formatById('story'),
      content: SHORT,
    });
    expect([canvas.width, canvas.height]).toEqual([1080, 1920]);
    expect(story.fits).toBe(true);
    const blob = await generator.toBlob(canvas, 'image/png', 'high');
    expect(blob.type).toBe('image/png');
  });
});
