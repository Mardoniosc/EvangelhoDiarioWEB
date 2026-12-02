import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { GospelImageGenerator } from '../services/gospel-image-generator.service';
import { ImageFormat } from '../services/image-formats';
import { ImageContent, ImageTemplate } from '../services/image-templates';

/** Miniatura real de um modelo, desenhada com o trecho escolhido. */
@Component({
  selector: 'app-template-thumbnail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <canvas
      #canvas
      class="block h-auto w-full rounded-xl"
      [style.background]="
        'linear-gradient(135deg,' + template().swatch[0] + ',' + template().swatch[1] + ')'
      "
      aria-hidden="true"
    ></canvas>
  `,
})
export class TemplateThumbnailComponent {
  readonly template = input.required<ImageTemplate>();
  readonly format = input.required<ImageFormat>();
  readonly content = input.required<ImageContent>();
  readonly fontsReady = input(false);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly generator = inject(GospelImageGenerator);

  constructor() {
    effect(() => {
      const request = { template: this.template(), format: this.format(), content: this.content() };
      this.fontsReady(); // redesenha quando as fontes terminam de carregar
      try {
        this.generator.renderThumbnail(this.canvas().nativeElement, request, 132);
      } catch {
        // Canvas indisponível: a miniatura mostra apenas o degradê de fundo.
      }
    });
  }
}
