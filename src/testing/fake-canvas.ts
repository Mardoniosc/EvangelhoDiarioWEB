/**
 * Contexto 2D falso para testes (jsdom não implementa Canvas).
 * Registra as chamadas e mede texto de forma determinística:
 * largura = nº de caracteres × tamanho da fonte × 0,5.
 */
export interface RecordedCall {
  method: string;
  args: unknown[];
  font?: string;
  fillStyle?: unknown;
}

export class FakeGradient {
  readonly stops: [number, string][] = [];
  constructor(readonly kind: 'linear' | 'radial') {}
  addColorStop(offset: number, color: string): void {
    this.stops.push([offset, color]);
  }
}

export class FakeContext2D {
  font = '10px sans-serif';
  fillStyle: unknown = '#000';
  strokeStyle: unknown = '#000';
  lineWidth = 1;
  lineCap = 'butt';
  globalAlpha = 1;
  textAlign = 'start';
  textBaseline = 'alphabetic';
  shadowColor = 'transparent';
  shadowBlur = 0;
  letterSpacing = '0px';
  readonly calls: RecordedCall[] = [];
  readonly gradients: FakeGradient[] = [];
  private readonly stack: Record<string, unknown>[] = [];

  private record(method: string, args: unknown[]): void {
    this.calls.push({ method, args, font: this.font, fillStyle: this.fillStyle });
  }

  fontSize(): number {
    const match = /(\d+(?:\.\d+)?)px/.exec(this.font);
    return match ? Number(match[1]) : 10;
  }

  measureText(text: string): { width: number } {
    return { width: text.length * this.fontSize() * 0.5 };
  }

  createLinearGradient(...args: number[]): FakeGradient {
    this.record('createLinearGradient', args);
    const g = new FakeGradient('linear');
    this.gradients.push(g);
    return g;
  }

  createRadialGradient(...args: number[]): FakeGradient {
    this.record('createRadialGradient', args);
    const g = new FakeGradient('radial');
    this.gradients.push(g);
    return g;
  }

  save(): void {
    this.stack.push({
      font: this.font,
      fillStyle: this.fillStyle,
      strokeStyle: this.strokeStyle,
      globalAlpha: this.globalAlpha,
      textAlign: this.textAlign,
      letterSpacing: this.letterSpacing,
    });
    this.record('save', []);
  }

  restore(): void {
    Object.assign(this, this.stack.pop() ?? {});
    this.record('restore', []);
  }

  fillText(...args: unknown[]): void {
    this.record('fillText', args);
  }

  /** Textos desenhados, na ordem. */
  texts(): string[] {
    return this.calls.filter((c) => c.method === 'fillText').map((c) => String(c.args[0]));
  }
}

// Métodos sem retorno que apenas registram a chamada.
for (const method of [
  'fillRect',
  'strokeRect',
  'clearRect',
  'beginPath',
  'closePath',
  'moveTo',
  'lineTo',
  'arc',
  'ellipse',
  'quadraticCurveTo',
  'bezierCurveTo',
  'fill',
  'stroke',
  'translate',
  'scale',
  'rotate',
  'setTransform',
]) {
  (FakeContext2D.prototype as unknown as Record<string, (...args: unknown[]) => void>)[method] =
    function (this: FakeContext2D, ...args: unknown[]) {
      (this as unknown as { record(m: string, a: unknown[]): void }).record(method, args);
    };
}

export function fakeCtx(): FakeContext2D & CanvasRenderingContext2D {
  return new FakeContext2D() as FakeContext2D & CanvasRenderingContext2D;
}
