import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReadingStats } from '../../../core/models/reading-history.model';
import { IconComponent } from '../../../shared/components/icon/icon.component';

/** Indicadores de constância, sem gamificação excessiva. */
@Component({
  selector: 'app-stats-overview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <section aria-label="Indicadores de leitura">
      <div
        class="card mb-3 flex items-center gap-4 bg-gradient-to-br from-gold-soft/60 to-surface p-5"
      >
        <span
          class="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-surface text-gold shadow-soft"
        >
          <app-icon name="flame" [size]="28" />
        </span>
        <div>
          <p class="text-sm text-muted">Dias consecutivos</p>
          <p
            class="font-display text-4xl leading-none font-semibold text-ink"
            data-testid="current-streak"
          >
            {{ stats().currentStreak }}
            <span class="font-sans text-base font-normal text-muted">{{
              stats().currentStreak === 1 ? 'dia' : 'dias'
            }}</span>
          </p>
          <p class="mt-1 text-sm text-ink-soft">{{ encouragement() }}</p>
        </div>
      </div>
      <dl class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div class="card p-4">
          <dt class="text-xs text-muted">Total de leituras</dt>
          <dd class="mt-1 text-2xl font-semibold text-ink" data-testid="total-readings">
            {{ stats().totalReadings }}
          </dd>
        </div>
        <div class="card p-4">
          <dt class="text-xs text-muted">Maior sequência</dt>
          <dd class="mt-1 text-2xl font-semibold text-ink" data-testid="longest-streak">
            {{ stats().longestStreak }}
          </dd>
        </div>
        <div class="card p-4">
          <dt class="text-xs text-muted">Leituras no mês</dt>
          <dd class="mt-1 text-2xl font-semibold text-ink" data-testid="month-readings">
            {{ stats().readingsThisMonth }}
          </dd>
        </div>
        <div class="card p-4">
          <dt class="text-xs text-muted">Dias lidos no mês</dt>
          <dd class="mt-1 text-2xl font-semibold text-ink" data-testid="month-percentage">
            {{ stats().monthPercentage }}%
          </dd>
        </div>
      </dl>
    </section>
  `,
})
export class StatsOverviewComponent {
  readonly stats = input.required<ReadingStats>();

  protected encouragement(): string {
    const { currentStreak, totalReadings } = this.stats();
    if (totalReadings === 0) return 'Cada caminhada começa com um passo. Que tal hoje?';
    if (currentStreak === 0) return 'Retome hoje: a Palavra está à sua espera.';
    if (currentStreak < 7) return 'Bom começo! Continue reservando esse tempo com Deus.';
    if (currentStreak < 30) return 'Que bela constância. Siga firme!';
    return 'Um hábito que dá frutos. Deus abençoe sua perseverança!';
  }
}
