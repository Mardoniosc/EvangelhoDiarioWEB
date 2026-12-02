import { Injectable, inject } from '@angular/core';
import { ReadingRecord } from '../../../core/models/reading-history.model';
import { AppDatabaseService } from '../database/app-database';

/** Acesso ao histórico de leituras (tabela `readingHistory`). */
@Injectable({ providedIn: 'root' })
export class ReadingHistoryRepository {
  private readonly db = inject(AppDatabaseService).db;

  findByDate(readingDate: string): Promise<ReadingRecord | undefined> {
    return this.db.readingHistory.get(readingDate);
  }

  /** Grava (ou atualiza) o registro da data. A chave primária é a própria data. */
  async upsert(record: ReadingRecord): Promise<void> {
    if (record.id !== record.readingDate) {
      throw new Error('O id do registro de leitura deve ser igual à data.');
    }
    await this.db.readingHistory.put(record);
  }

  async remove(readingDate: string): Promise<void> {
    await this.db.readingHistory.delete(readingDate);
  }

  all(): Promise<ReadingRecord[]> {
    return this.db.readingHistory.orderBy('id').toArray();
  }

  between(start: string, end: string): Promise<ReadingRecord[]> {
    return this.db.readingHistory.where('id').between(start, end, true, true).toArray();
  }

  async allDates(): Promise<Set<string>> {
    const keys = await this.db.readingHistory.toCollection().primaryKeys();
    return new Set(keys.map(String));
  }
}
