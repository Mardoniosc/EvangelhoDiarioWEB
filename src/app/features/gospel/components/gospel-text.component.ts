import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { GospelVerse } from '../../../core/models/gospel.model';

/**
 * Texto integral do Evangelho com números de versículo discretos.
 * Renderizado por interpolação (escapada pelo Angular) — nunca innerHTML.
 */
@Component({
  selector: 'app-gospel-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="font-serif text-ink [hyphens:auto] [overflow-wrap:break-word]"
      [style.font-size.px]="fontSize()"
      [style.line-height]="lineHeight()"
      lang="pt-BR"
      data-testid="gospel-text"
    >
      <p>
        @for (verse of verses(); track $index) {
          @if (verse.number !== null) {
            <sup
              class="mr-0.5 ml-1 align-super font-sans text-[0.6em] font-semibold text-gold select-none first:ml-0"
              ><span class="sr-only">versículo </span>{{ verse.number }}</sup
            >
          }
          <span>{{ verse.text }} </span>
        }
      </p>
    </div>
  `,
})
export class GospelTextComponent {
  readonly verses = input.required<GospelVerse[]>();
  readonly fontSize = input(19);
  readonly lineHeight = input(1.8);
}
