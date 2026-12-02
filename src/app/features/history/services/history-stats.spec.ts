import { ReadingRecord } from '../../../core/models/reading-history.model';
import {
  buildMonthGrid,
  computeStats,
  currentStreak,
  dayStatus,
  longestStreak,
} from './history-stats';

function record(date: string): ReadingRecord {
  return {
    id: date,
    readingDate: date,
    gospelId: `x:${date}`,
    biblicalReference: 'Lc 1,1',
    completed: true,
    completedAt: `${date}T10:00:00Z`,
  };
}

describe('history-stats', () => {
  it('calcula a sequência atual terminando hoje ou ontem', () => {
    const dates = new Set(['2026-11-28', '2026-11-29', '2026-11-30']);
    expect(currentStreak(dates, '2026-11-30')).toBe(3);
    expect(currentStreak(dates, '2026-12-01')).toBe(3); // hoje ainda não lido
    expect(currentStreak(dates, '2026-12-02')).toBe(0); // quebrou ontem
  });

  it('calcula a maior sequência, inclusive na virada de mês', () => {
    const dates = new Set([
      '2026-10-01',
      '2026-10-30',
      '2026-10-31',
      '2026-11-01',
      '2026-11-02',
      '2026-11-10',
    ]);
    expect(longestStreak(dates)).toBe(4);
    expect(longestStreak(new Set())).toBe(0);
  });

  it('calcula os indicadores do mês', () => {
    const stats = computeStats(
      ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-04'].map(record),
      '2026-12-04',
    );
    expect(stats.totalReadings).toBe(4);
    expect(stats.readingsThisMonth).toBe(3);
    expect(stats.monthPercentage).toBe(75);
    expect(stats.currentStreak).toBe(1);
    expect(stats.longestStreak).toBe(3);
  });

  it('classifica os dias do calendário', () => {
    const ctx = {
      today: '2026-12-10',
      readDates: new Set(['2026-12-01']),
      cachedDates: new Set(['2026-12-02', '2026-12-12']),
      online: false,
    };
    expect(dayStatus('2026-12-01', ctx)).toBe('read');
    expect(dayStatus('2026-12-02', ctx)).toBe('pending');
    expect(dayStatus('2026-12-03', ctx)).toBe('unavailable');
    expect(dayStatus('2026-12-12', ctx)).toBe('pending');
    expect(dayStatus('2026-12-20', ctx)).toBe('future');
    expect(dayStatus('2026-12-03', { ...ctx, online: true })).toBe('pending');
  });

  it('monta a grade do mês começando no domingo', () => {
    const grid = buildMonthGrid('2026-12', {
      today: '2026-12-01',
      readDates: new Set(),
      cachedDates: new Set(),
      online: true,
    });
    expect(grid.length % 7).toBe(0);
    expect(grid.slice(0, 2)).toEqual([null, null]); // 1/12/2026 é terça-feira
    expect(grid[2]?.date).toBe('2026-12-01');
    expect(grid[2]?.isToday).toBe(true);
    expect(grid.filter(Boolean)).toHaveLength(31);
  });
});
