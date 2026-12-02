import { Injectable, inject } from '@angular/core';
import { Gospel, GospelResult, GospelVerse } from '../../../core/models/gospel.model';
import { LiturgicalDay } from '../../../core/models/liturgy.model';
import { ClockService } from '../../../core/services/clock.service';
import { LiturgicalCalendarService } from '../../../core/services/liturgical-calendar.service';
import { GospelRepository } from '../../../data-access/gospel.repository';
import { addDays, compareIsoDates, isIsoDate } from '../../../shared/utils/date.utils';
import { splitVerses } from '../../../shared/utils/gospel-text.utils';

/** Até quantos dias à frente o usuário pode navegar (a fonte publica com antecedência). */
export const MAX_DAYS_AHEAD = 30;

/**
 * Fachada de regras de negócio do Evangelho do dia, usada pelas telas.
 * As telas nunca acessam a fonte de dados ou o IndexedDB diretamente.
 */
@Injectable({ providedIn: 'root' })
export class GospelService {
  private readonly repository = inject(GospelRepository);
  private readonly calendar = inject(LiturgicalCalendarService);
  private readonly clock = inject(ClockService);

  today(): string {
    return this.clock.today();
  }

  isToday(date: string): boolean {
    return date === this.clock.today();
  }

  getGospel(date: string, forceRefresh = false): Promise<GospelResult> {
    return this.repository.getByDate(date, { forceRefresh });
  }

  liturgicalDay(date: string): LiturgicalDay {
    return this.calendar.describe(date);
  }

  verses(gospel: Gospel): GospelVerse[] {
    return splitVerses(gospel.gospelText, gospel.biblicalReference);
  }

  previousDate(date: string): string {
    return addDays(date, -1);
  }

  /** Próxima data navegável, ou null se ultrapassar o limite à frente. */
  nextDate(date: string): string | null {
    const next = addDays(date, 1);
    return compareIsoDates(next, addDays(this.clock.today(), MAX_DAYS_AHEAD)) <= 0 ? next : null;
  }

  isNavigableDate(date: string): boolean {
    return (
      isIsoDate(date) &&
      compareIsoDates(date, '2000-01-01') >= 0 &&
      compareIsoDates(date, addDays(this.clock.today(), MAX_DAYS_AHEAD)) <= 0
    );
  }

  get sourceName(): string {
    return this.repository.sourceName;
  }

  get translation(): string {
    return this.repository.translation;
  }
}
