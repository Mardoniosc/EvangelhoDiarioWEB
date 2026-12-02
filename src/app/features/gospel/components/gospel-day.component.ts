import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Gospel, GospelPassage, GospelResult } from '../../../core/models/gospel.model';
import { ClockService } from '../../../core/services/clock.service';
import { PreferencesService } from '../../../core/services/preferences.service';
import { ToastService } from '../../../core/services/toast.service';
import { FontSizeControlComponent } from '../../../shared/components/font-size-control/font-size-control.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { LiturgicalColorDotComponent } from '../../../shared/components/liturgical-color-dot/liturgical-color-dot.component';
import {
  formatLongDate,
  formatWeekdayDayMonth,
  greetingFor,
} from '../../../shared/utils/date.utils';
import { splitVerses } from '../../../shared/utils/gospel-text.utils';
import { ReadingHistoryService } from '../../history/services/reading-history.service';
import { GospelService } from '../services/gospel.service';
import { GospelTextComponent } from './gospel-text.component';
import { SEASON_LABELS } from '../../../core/models/liturgy.model';

/**
 * Leitura do Evangelho de uma data: cabeçalho litúrgico, texto integral,
 * navegação entre dias e ações (compartilhar, marcar como lido).
 */
@Component({
  selector: 'app-gospel-day',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    IconComponent,
    GospelTextComponent,
    FontSizeControlComponent,
    LiturgicalColorDotComponent,
  ],
  templateUrl: './gospel-day.component.html',
})
export class GospelDayComponent {
  readonly date = input.required<string>();

  private readonly gospelService = inject(GospelService);
  private readonly history = inject(ReadingHistoryService);
  private readonly prefs = inject(PreferencesService);
  private readonly toast = inject(ToastService);
  private readonly clock = inject(ClockService);

  private readonly refreshToken = signal(0);
  protected readonly busy = signal(false);
  protected readonly showAlternative = signal<number | null>(null);

  protected readonly result = resource({
    params: () => ({ date: this.date(), refresh: this.refreshToken() }),
    loader: ({ params }) =>
      this.gospelService.getGospel(params.date, params.refresh > 0).catch((): GospelResult => ({
        status: 'unavailable',
        reason: 'error',
        message: 'Não foi possível carregar a leitura.',
      })),
  });

  protected readonly isToday = computed(() => this.gospelService.isToday(this.date()));
  protected readonly greeting = computed(() => greetingFor(this.clock.now()));
  protected readonly dateLabel = computed(() => formatWeekdayDayMonth(this.date()));
  protected readonly longDate = computed(() => formatLongDate(this.date()));
  protected readonly liturgical = computed(() => this.gospelService.liturgicalDay(this.date()));
  protected readonly fontSize = this.prefs.fontSize;
  protected readonly lineHeight = this.prefs.lineHeight;

  protected readonly gospel = computed<Gospel | null>(() => {
    const value = this.result.hasValue() ? this.result.value() : undefined;
    return value?.status === 'ok' && value.gospel.readingDate === this.date() ? value.gospel : null;
  });
  protected readonly unavailable = computed(() => {
    const value = this.result.hasValue() ? this.result.value() : undefined;
    return value?.status === 'unavailable' ? value : null;
  });
  protected readonly fromCache = computed(() => {
    const value = this.result.hasValue() ? this.result.value() : undefined;
    return value?.status === 'ok' && value.origin === 'cache';
  });
  protected readonly verses = computed(() => {
    const g = this.gospel();
    return g ? splitVerses(g.gospelText, g.biblicalReference) : [];
  });
  protected readonly isRead = computed(() => this.history.readDates().has(this.date()));
  protected readonly readAt = computed(() => {
    const record = this.history.allRecords().find((r) => r.readingDate === this.date());
    if (!record) return null;
    return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(
      new Date(record.completedAt),
    );
  });
  protected readonly seasonLabel = computed(() => {
    const g = this.gospel();
    return SEASON_LABELS[g ? g.liturgicalSeason : this.liturgical().season];
  });
  protected readonly color = computed(
    () => this.gospel()?.liturgicalColor ?? this.liturgical().color,
  );
  protected readonly previousDate = computed(() => this.gospelService.previousDate(this.date()));
  protected readonly nextDate = computed(() => this.gospelService.nextDate(this.date()));

  protected linkFor(date: string): string {
    return this.gospelService.isToday(date) ? '/hoje' : `/leitura/${date}`;
  }

  protected alternativeVerses(passage: GospelPassage) {
    return splitVerses(passage.text, passage.biblicalReference);
  }

  protected toggleAlternative(index: number): void {
    this.showAlternative.update((current) => (current === index ? null : index));
  }

  protected retry(): void {
    this.refreshToken.update((n) => n + 1);
  }

  protected async toggleRead(): Promise<void> {
    const gospel = this.gospel();
    if (!gospel || this.busy()) return;
    this.busy.set(true);
    try {
      if (this.isRead()) {
        await this.history.unmark(gospel.readingDate);
        this.toast.show('Leitura desmarcada.');
      } else {
        await this.history.markAsRead(gospel);
        this.toast.success('Leitura concluída. Que a Palavra ilumine o seu dia!');
      }
    } catch {
      this.toast.error('Não foi possível salvar. Tente novamente.');
    } finally {
      this.busy.set(false);
    }
  }
}
