import { Injectable, inject } from '@angular/core';
import { Gospel } from '../../../core/models/gospel.model';
import { AppDatabaseService } from '../database/app-database';

/** Acesso às leituras armazenadas no IndexedDB (tabela `gospels`). */
@Injectable({ providedIn: 'root' })
export class GospelLocalRepository {
  private readonly db = inject(AppDatabaseService).db;

  findByDate(readingDate: string, source: string): Promise<Gospel | undefined> {
    return this.db.gospels.where('[readingDate+source]').equals([readingDate, source]).first();
  }

  /** Insere ou substitui a leitura de uma data/fonte (índice único evita duplicidade). */
  async save(gospel: Gospel): Promise<void> {
    await this.db.transaction('rw', this.db.gospels, async () => {
      const existing = await this.findByDate(gospel.readingDate, gospel.source);
      if (existing && existing.id !== gospel.id) {
        await this.db.gospels.delete(existing.id);
      }
      await this.db.gospels.put(gospel);
    });
  }

  async saveMany(gospels: readonly Gospel[]): Promise<void> {
    for (const gospel of gospels) {
      await this.save(gospel);
    }
  }

  /** Datas (YYYY-MM-DD) com leitura armazenada no intervalo, inclusive. */
  async datesBetween(start: string, end: string): Promise<Set<string>> {
    const keys = await this.db.gospels.where('readingDate').between(start, end, true, true).keys();
    return new Set(keys.map(String));
  }

  /** Remove leituras anteriores a `before`, preservando as datas informadas. */
  async pruneBefore(before: string, keepDates: ReadonlySet<string>): Promise<number> {
    const old = await this.db.gospels.where('readingDate').below(before).toArray();
    const ids = old.filter((g) => !keepDates.has(g.readingDate)).map((g) => g.id);
    await this.db.gospels.bulkDelete(ids);
    return ids.length;
  }

  count(): Promise<number> {
    return this.db.gospels.count();
  }
}
