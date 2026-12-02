import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClockService } from '../../../core/services/clock.service';
import { NetworkStatusService } from '../../../core/services/network-status.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { addMonths, formatLongDate, monthKey } from '../../../shared/utils/date.utils';
import { GospelCacheService } from '../../gospel/services/gospel-cache.service';
import { MonthCalendarComponent } from '../components/month-calendar.component';
import { StatsOverviewComponent } from '../components/stats-overview.component';
import { buildMonthGrid } from '../services/history-stats';
import { ReadingHistoryService } from '../services/reading-history.service';

/** Meu Histórico: indicadores, calendário mensal e leituras recentes. */
@Component({
  selector: 'app-history-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MonthCalendarComponent, StatsOverviewComponent, RouterLink, IconComponent],
  template: `
    <header class="mb-6">
      <p class="eyebrow">Construindo o hábito</p>
      <h1 class="mt-1 font-display text-[2.2rem] leading-tight font-semibold text-ink">
        Meu Histórico
      </h1>
    </header>

    <app-stats-overview [stats]="history.stats()" />

    <div class="mt-6">
      <app-month-calendar
        [month]="month()"
        [days]="grid()"
        [canGoNext]="canGoNext()"
        (previous)="changeMonth(-1)"
        (next)="changeMonth(1)"
      />
    </div>

    <section class="mt-6" aria-labelledby="recent-title">
      <h2 id="recent-title" class="section-title mb-3">Leituras recentes</h2>
      @if (recent().length === 0) {
        <p class="card p-5 text-ink-soft">
          Você ainda não marcou nenhuma leitura. Ao terminar o Evangelho do dia, toque em
          <strong class="text-ink">Marcar como lido</strong>.
        </p>
      } @else {
        <ul class="card divide-y divide-line" data-testid="recent-list">
          @for (record of recent(); track record.id) {
            <li>
              <a
                [routerLink]="
                  record.readingDate === today ? '/hoje' : '/leitura/' + record.readingDate
                "
                class="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-surface-2"
              >
                <span
                  class="flex size-9 items-center justify-center rounded-full bg-success-soft text-success"
                >
                  <app-icon name="check" [size]="18" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block font-medium text-ink">{{ record.biblicalReference }}</span>
                  <span class="block text-sm text-muted">{{ longDate(record.readingDate) }}</span>
                </span>
                <app-icon name="chevron-right" class="text-muted" [size]="18" />
              </a>
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class HistoryPage {
  protected readonly history = inject(ReadingHistoryService);
  private readonly cache = inject(GospelCacheService);
  private readonly network = inject(NetworkStatusService);
  private readonly clock = inject(ClockService);

  protected readonly today = this.clock.today();
  protected readonly month = signal(monthKey(this.today));
  protected readonly canGoNext = computed(() => this.month() < monthKey(this.today));

  private readonly cachedDates = resource({
    params: () => this.month(),
    loader: ({ params }) =>
      this.cache.availableOffline(`${params}-01`, `${params}-31`).catch(() => new Set<string>()),
  });

  protected readonly grid = computed(() =>
    buildMonthGrid(this.month(), {
      today: this.today,
      readDates: this.history.readDates(),
      cachedDates: this.cachedDates.hasValue() ? this.cachedDates.value() : new Set<string>(),
      online: this.network.online(),
    }),
  );

  protected readonly recent = computed(() =>
    [...this.history.allRecords()]
      .sort((a, b) => b.readingDate.localeCompare(a.readingDate))
      .slice(0, 10),
  );

  protected changeMonth(delta: number): void {
    this.month.update((m) => addMonths(m, delta));
  }

  protected longDate(date: string): string {
    return formatLongDate(date);
  }
}
