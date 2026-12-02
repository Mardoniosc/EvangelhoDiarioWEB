import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CalendarDay, CalendarDayStatus } from '../../../core/models/reading-history.model';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { formatLongDate, formatMonthYear } from '../../../shared/utils/date.utils';

const STATUS_LABEL: Record<CalendarDayStatus, string> = {
  read: 'leitura concluída',
  pending: 'leitura pendente',
  future: 'dia futuro',
  unavailable: 'sem leitura disponível offline',
};

/** Calendário mensal com o estado de leitura de cada dia. */
@Component({
  selector: 'app-month-calendar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  template: `
    <section class="card p-4 sm:p-6" aria-labelledby="calendar-title">
      <header class="mb-4 flex items-center justify-between">
        <button
          type="button"
          class="icon-btn"
          (click)="previous.emit()"
          aria-label="Mês anterior"
          data-testid="month-prev"
        >
          <app-icon name="chevron-left" />
        </button>
        <h2
          id="calendar-title"
          class="font-display text-xl font-semibold text-ink"
          aria-live="polite"
          data-testid="month-title"
        >
          {{ title() }}
        </h2>
        <button
          type="button"
          class="icon-btn"
          (click)="next.emit()"
          [disabled]="!canGoNext()"
          aria-label="Próximo mês"
          data-testid="month-next"
        >
          <app-icon name="chevron-right" />
        </button>
      </header>

      <div
        class="grid grid-cols-7 gap-1 text-center"
        role="grid"
        [attr.aria-label]="'Leituras de ' + title()"
      >
        <div class="contents" role="row">
          @for (weekday of weekdays; track $index) {
            <span
              class="pb-1 text-xs font-semibold text-muted"
              role="columnheader"
              [attr.aria-label]="weekday.full"
            >
              {{ weekday.short }}
            </span>
          }
        </div>
        @for (week of weeks(); track $index) {
          <div class="contents" role="row">
            @for (cell of week; track $index) {
              @if (cell) {
                <span role="gridcell" class="flex aspect-square items-center justify-center">
                  @if (cell.status === 'future' || cell.status === 'unavailable') {
                    <span
                      class="flex size-10 items-center justify-center rounded-full text-sm sm:size-11"
                      [class]="cellClass(cell)"
                      [attr.aria-label]="ariaLabel(cell)"
                      [attr.data-status]="cell.status"
                      >{{ cell.day }}</span
                    >
                  } @else {
                    <a
                      [routerLink]="cell.isToday ? '/hoje' : '/leitura/' + cell.date"
                      class="flex size-10 items-center justify-center rounded-full text-sm font-medium transition-transform hover:scale-105 sm:size-11"
                      [class]="cellClass(cell)"
                      [attr.aria-label]="ariaLabel(cell)"
                      [attr.aria-current]="cell.isToday ? 'date' : null"
                      [attr.data-status]="cell.status"
                      [attr.data-date]="cell.date"
                    >
                      @if (cell.status === 'read') {
                        <app-icon name="check" [size]="18" [strokeWidth]="2.4" />
                      } @else {
                        {{ cell.day }}
                      }
                    </a>
                  }
                </span>
              } @else {
                <span role="gridcell" aria-hidden="true"></span>
              }
            }
          </div>
        }
      </div>

      <ul class="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted" aria-label="Legenda">
        <li class="flex items-center gap-1.5">
          <span class="size-3 rounded-full bg-success"></span> Lida
        </li>
        <li class="flex items-center gap-1.5">
          <span class="size-3 rounded-full border border-gold"></span> Pendente
        </li>
        <li class="flex items-center gap-1.5">
          <span class="size-3 rounded-full bg-surface-2"></span> Futuro
        </li>
        <li class="flex items-center gap-1.5">
          <span class="size-3 rounded-full border border-dashed border-muted"></span> Sem leitura
          offline
        </li>
      </ul>
    </section>
  `,
})
export class MonthCalendarComponent {
  readonly month = input.required<string>();
  readonly days = input.required<(CalendarDay | null)[]>();
  readonly canGoNext = input(true);
  readonly previous = output<void>();
  readonly next = output<void>();

  protected readonly weekdays = [
    { short: 'D', full: 'Domingo' },
    { short: 'S', full: 'Segunda-feira' },
    { short: 'T', full: 'Terça-feira' },
    { short: 'Q', full: 'Quarta-feira' },
    { short: 'Q', full: 'Quinta-feira' },
    { short: 'S', full: 'Sexta-feira' },
    { short: 'S', full: 'Sábado' },
  ];

  protected readonly title = computed(() => formatMonthYear(this.month()));
  protected readonly weeks = computed(() => {
    const cells = this.days();
    const rows: (CalendarDay | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
  });

  protected cellClass(cell: CalendarDay): string {
    const today = cell.isToday ? ' ring-2 ring-navy ring-offset-2 ring-offset-surface' : '';
    switch (cell.status) {
      case 'read':
        return 'bg-success text-white' + today;
      case 'pending':
        return 'border border-gold/60 text-ink hover:bg-gold-soft' + today;
      case 'future':
        return 'bg-surface-2 text-muted' + today;
      case 'unavailable':
        return 'border border-dashed border-line text-muted' + today;
    }
  }

  protected ariaLabel(cell: CalendarDay): string {
    return `${formatLongDate(cell.date)}: ${STATUS_LABEL[cell.status]}${cell.isToday ? ' (hoje)' : ''}`;
  }
}
