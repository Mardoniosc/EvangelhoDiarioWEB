import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FONT_SIZE_MAX, FONT_SIZE_MIN } from '../../../core/models/preferences.model';
import { PreferencesService } from '../../../core/services/preferences.service';
import { IconComponent } from '../icon/icon.component';

/** Botões A− / A+ para ajustar o tamanho do texto de leitura. */
@Component({
  selector: 'app-font-size-control',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div
      class="flex items-center gap-1 rounded-full border border-line bg-surface-2 p-1"
      role="group"
      aria-label="Tamanho do texto"
    >
      <button
        type="button"
        class="icon-btn size-10"
        (click)="prefs.decreaseFontSize()"
        [disabled]="size() <= min"
        aria-label="Diminuir texto"
        data-testid="font-decrease"
      >
        <span class="font-serif text-sm font-semibold">A</span><app-icon name="minus" [size]="14" />
      </button>
      <span
        class="min-w-8 text-center text-xs font-medium text-muted tabular-nums"
        aria-live="polite"
      >
        {{ size() }}<span class="sr-only"> pixels</span>
      </span>
      <button
        type="button"
        class="icon-btn size-10"
        (click)="prefs.increaseFontSize()"
        [disabled]="size() >= max"
        aria-label="Aumentar texto"
        data-testid="font-increase"
      >
        <span class="font-serif text-lg font-semibold">A</span><app-icon name="plus" [size]="14" />
      </button>
    </div>
  `,
})
export class FontSizeControlComponent {
  protected readonly prefs = inject(PreferencesService);
  protected readonly size = computed(() => this.prefs.fontSize());
  protected readonly min = FONT_SIZE_MIN;
  protected readonly max = FONT_SIZE_MAX;
}
