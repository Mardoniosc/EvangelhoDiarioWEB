import { Injectable, computed, inject, signal } from '@angular/core';
import { Gospel } from '../../../core/models/gospel.model';
import { ReadingRecord, ReadingStats } from '../../../core/models/reading-history.model';
import { ClockService } from '../../../core/services/clock.service';
import { ReadingHistoryRepository } from '../../../data-access/local/repositories/reading-history.repository';
import { computeStats } from './history-stats';

/**
 * Histórico de leitura: marcação, desmarcação e indicadores.
 * Todo o estado fica apenas no IndexedDB deste aparelho.
 */
@Injectable({ providedIn: 'root' })
export class ReadingHistoryService {
  private readonly repository = inject(ReadingHistoryRepository);
  private readonly clock = inject(ClockService);
  private readonly records = signal<ReadingRecord[]>([]);
  private readonly loadedState = signal(false);

  readonly loaded = this.loadedState.asReadonly();
  readonly allRecords = this.records.asReadonly();
  readonly readDates = computed(
    () =>
      new Set(
        this.records()
          .filter((r) => r.completed)
          .map((r) => r.readingDate),
      ),
  );
  readonly stats = computed<ReadingStats>(() => computeStats(this.records(), this.clock.today()));

  async load(): Promise<void> {
    try {
      this.records.set(await this.repository.all());
    } catch (error) {
      console.warn('[History] Não foi possível carregar o histórico.', error);
    } finally {
      this.loadedState.set(true);
    }
  }

  isRead(date: string): boolean {
    return this.readDates().has(date);
  }

  /** Marca a leitura como concluída. Idempotente: nunca cria registros duplicados. */
  async markAsRead(gospel: Gospel): Promise<ReadingRecord> {
    const existing = await this.repository.findByDate(gospel.readingDate);
    if (existing?.completed) return existing;
    const record: ReadingRecord = {
      id: gospel.readingDate,
      readingDate: gospel.readingDate,
      gospelId: gospel.id,
      biblicalReference: gospel.biblicalReference,
      completed: true,
      completedAt: this.clock.now().toISOString(),
    };
    await this.repository.upsert(record);
    this.records.update((list) =>
      [...list.filter((r) => r.readingDate !== record.readingDate), record].sort((a, b) =>
        a.readingDate.localeCompare(b.readingDate),
      ),
    );
    return record;
  }

  async unmark(date: string): Promise<void> {
    await this.repository.remove(date);
    this.records.update((list) => list.filter((r) => r.readingDate !== date));
  }

  recordFor(date: string): ReadingRecord | undefined {
    return this.records().find((r) => r.readingDate === date);
  }
}
