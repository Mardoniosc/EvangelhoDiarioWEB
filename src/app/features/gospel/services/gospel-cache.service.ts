import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { ClockService } from '../../../core/services/clock.service';
import { GospelRepository } from '../../../data-access/gospel.repository';
import { ReadingHistoryRepository } from '../../../data-access/local/repositories/reading-history.repository';
import { addDays } from '../../../shared/utils/date.utils';

/** Leituras mais antigas que isso (e não marcadas como lidas) são removidas. */
const RETENTION_DAYS = 120;

/**
 * Manutenção do cache de leituras para uso offline:
 * baixa os próximos dias e remove leituras antigas.
 */
@Injectable({ providedIn: 'root' })
export class GospelCacheService {
  private readonly repository = inject(GospelRepository);
  private readonly history = inject(ReadingHistoryRepository);
  private readonly clock = inject(ClockService);
  private lastPrefetchDate: string | null = null;

  /** Executa no máximo uma vez por dia (por sessão). */
  async prefetchUpcoming(): Promise<number> {
    const today = this.clock.today();
    if (this.lastPrefetchDate === today) return 0;
    const saved = await this.repository.prefetchUpcoming(environment.gospelApi.prefetchDays);
    if (saved > 0) this.lastPrefetchDate = today;
    return saved;
  }

  /** Remove leituras antigas, preservando as que constam no histórico. */
  async prune(): Promise<number> {
    try {
      const keep = await this.history.allDates();
      return await this.repository.pruneBefore(addDays(this.clock.today(), -RETENTION_DAYS), keep);
    } catch {
      return 0;
    }
  }

  /** Datas com leitura disponível offline no intervalo. */
  availableOffline(start: string, end: string): Promise<Set<string>> {
    return this.repository.cachedDatesBetween(start, end);
  }
}
