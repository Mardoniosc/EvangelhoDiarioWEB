import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { formatLongDate } from '../../../shared/utils/date.utils';
import { GospelDayComponent } from '../components/gospel-day.component';

/** Leitura de uma data específica: /leitura/:date (YYYY-MM-DD). A data é validada pela rota. */
@Component({
  selector: 'app-reading-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GospelDayComponent],
  template: `<app-gospel-day [date]="date()" />`,
})
export class ReadingPage {
  readonly date = input.required<string>();
  private readonly title = inject(Title);

  constructor() {
    effect(() =>
      this.title.setTitle(`Evangelho de ${formatLongDate(this.date())} — Evangelho Diário`),
    );
  }
}
