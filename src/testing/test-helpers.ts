import { Provider, signal } from '@angular/core';
import { Gospel } from '../app/core/models/gospel.model';
import { ClockService } from '../app/core/services/clock.service';
import { NetworkStatusService } from '../app/core/services/network-status.service';
import { AppDatabase, AppDatabaseService } from '../app/data-access/local/database/app-database';
import { toIsoDate } from '../app/shared/utils/date.utils';

let dbCounter = 0;

/** Banco IndexedDB isolado (fake-indexeddb) para cada teste. */
export function provideTestDatabase(): { provider: Provider; db: AppDatabase } {
  const db = new AppDatabase(`test-db-${Date.now()}-${dbCounter++}`);
  return { provider: { provide: AppDatabaseService, useValue: { db } }, db };
}

export class FakeClock extends ClockService {
  constructor(public current: Date) {
    super();
  }
  override now(): Date {
    return new Date(this.current);
  }
  override today(): string {
    return toIsoDate(this.current);
  }
}

export function provideClock(date: Date): { provider: Provider; clock: FakeClock } {
  const clock = new FakeClock(date);
  return { provider: { provide: ClockService, useValue: clock }, clock };
}

export function provideNetwork(initial = true): {
  provider: Provider;
  online: ReturnType<typeof signal<boolean>>;
} {
  const online = signal(initial);
  return { provider: { provide: NetworkStatusService, useValue: { online } }, online };
}

export function makeGospel(date: string, overrides: Partial<Gospel> = {}): Gospel {
  return {
    id: `test-source:${date}`,
    readingDate: date,
    celebration: 'Celebração de teste',
    liturgicalSeason: 'advent',
    liturgicalColor: 'purple',
    biblicalReference: 'Lc 10,21-24',
    title: 'Proclamação do Evangelho de Jesus Cristo segundo Lucas',
    gospelText:
      '21Naquele momento, Jesus exultou. 22Tudo me foi entregue. 23Jesus voltou-se. 24Pois eu vos digo.',
    alternatives: [],
    translation: 'Tradução de teste',
    source: 'test-source',
    downloadedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

/** Resposta da API Liturgia Diária v2 (formato real, conteúdo de teste). */
export function apiResponse(
  brDate: string,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    data: brDate,
    liturgia: '3ª feira da 1ª Semana do Advento',
    cor: 'Roxo',
    leituras: {
      primeiraLeitura: [],
      evangelho: [
        {
          referencia: 'Lc 10,21-24',
          titulo: 'Proclamação do evangelho de Jesus Cristo segundo Lucas',
          texto:
            '21Naquele momento, Jesus exultou no Espírito Santo. 22Tudo me foi entregue pelo meu Pai.',
        },
      ],
    },
    ...overrides,
  };
}
