import { TestBed } from '@angular/core/testing';
import { makeGospel, provideClock, provideTestDatabase } from '../../../../testing/test-helpers';
import { AppDatabase } from '../../../data-access/local/database/app-database';
import { ReadingHistoryService } from './reading-history.service';

describe('ReadingHistoryService', () => {
  let service: ReadingHistoryService;
  let db: AppDatabase;
  let clock: ReturnType<typeof provideClock>['clock'];

  beforeEach(async () => {
    const database = provideTestDatabase();
    const clockProvider = provideClock(new Date(2026, 11, 3, 8, 30));
    db = database.db;
    clock = clockProvider.clock;
    TestBed.configureTestingModule({ providers: [database.provider, clockProvider.provider] });
    service = TestBed.inject(ReadingHistoryService);
    await service.load();
  });

  it('marca a leitura como concluída com data e hora', async () => {
    const record = await service.markAsRead(makeGospel('2026-12-03'));
    expect(record).toMatchObject({
      id: '2026-12-03',
      readingDate: '2026-12-03',
      gospelId: 'test-source:2026-12-03',
      biblicalReference: 'Lc 10,21-24',
      completed: true,
    });
    expect(record.completedAt).toBe(new Date(2026, 11, 3, 8, 30).toISOString());
    expect(service.isRead('2026-12-03')).toBe(true);
  });

  it('não cria registros duplicados para a mesma data', async () => {
    await service.markAsRead(makeGospel('2026-12-03'));
    clock.current = new Date(2026, 11, 3, 20);
    const again = await service.markAsRead(makeGospel('2026-12-03'));
    expect(await db.readingHistory.count()).toBe(1);
    expect(again.completedAt).toBe(new Date(2026, 11, 3, 8, 30).toISOString());
    // O índice único também impede duplicidade direta no banco.
    await expect(db.readingHistory.add({ ...again, id: 'outro-id' })).rejects.toMatchObject({
      name: 'ConstraintError',
    });
  });

  it('desmarca a leitura', async () => {
    await service.markAsRead(makeGospel('2026-12-03'));
    await service.unmark('2026-12-03');
    expect(service.isRead('2026-12-03')).toBe(false);
    expect(await db.readingHistory.count()).toBe(0);
  });

  it('calcula a sequência e recupera o histórico persistido', async () => {
    for (const date of ['2026-12-01', '2026-12-02', '2026-12-03']) {
      await service.markAsRead(makeGospel(date));
    }
    expect(service.stats().currentStreak).toBe(3);

    // Nova instância (ex.: app reaberto) lê o que foi salvo.
    const reopened = TestBed.runInInjectionContext(() => new ReadingHistoryService());
    await reopened.load();
    expect(reopened.allRecords().map((r) => r.readingDate)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ]);
    expect(reopened.stats().totalReadings).toBe(3);
  });
});
