import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { COLOR_LABELS, LiturgicalColor } from '../../../core/models/liturgy.model';

const SWATCH: Record<LiturgicalColor, string> = {
  green: '#3f7d4e',
  purple: '#6a3d8f',
  white: '#f4efe3',
  red: '#b03030',
  rose: '#d58aa5',
};

@Component({
  selector: 'app-liturgical-color-dot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="inline-block size-2.5 rounded-full ring-1 ring-black/15"
      [style.background]="swatch()"
      aria-hidden="true"
    ></span>
    <span class="sr-only">Cor litúrgica: {{ label() }}</span>
  `,
  host: { class: 'inline-flex items-center' },
})
export class LiturgicalColorDotComponent {
  readonly color = input.required<LiturgicalColor>();
  protected readonly swatch = computed(() => SWATCH[this.color()]);
  protected readonly label = computed(() => COLOR_LABELS[this.color()]);
}
