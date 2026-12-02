import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { AppError } from '../core/models/app-error.model';
import { Gospel } from '../core/models/gospel.model';
import { makeGospel, provideNetwork, provideTestDatabase } from '../../testing/test-helpers';
import { GospelRepository } from './gospel.repository';
import { GospelLocalRepository } from './local/repositories/gospel-local.repository';
import { GOSPEL_DATA_SOURCE, GospelDataSource } from './remote/api/gospel-data-source';

describe('GospelRepository', () => {
  let repository: GospelRepository;
  let local: GospelLocalRepository;
  let remote: GospelDataSource & {
    fetchByDate: Mock<GospelDataSource['fetchByDate']>;
    fetchUpcoming: Mock<NonNullable<GospelDataSource['fetchUpcoming']>>;
  };
  let network: ReturnType<typeof provideNetwork>;

  beforeEach(() => {
    remote = {
      id: 'test-source',
      displayName: 'Fonte de teste',
      translation: 'Tradução de teste',
      fetchByDate: vi.fn<GospelDataSource['fetchByDate']>(),
      fetchUpcoming: vi.fn<NonNullable<GospelDataSource['fetchUpcoming']>>(),
    };
    network = provideNetwork(true);
    TestBed.configureTestingModule({
      providers: [
        provideTestDatabase().provider,
        network.provider,
        { provide: GOSPEL_DATA_SOURCE, useValue: remote },
      ],
    });
    repository = TestBed.inject(GospelRepository);
    local = TestBed.inject(GospelLocalRepository);
  });

  it('busca na fonte e salva para uso offline', async () => {
    remote.fetchByDate.mockResolvedValue(makeGospel('2026-12-01'));
    const result = await repository.getByDate('2026-12-01');
    expect(result).toMatchObject({ status: 'ok', origin: 'network' });
    expect(await local.findByDate('2026-12-01', 'test-source')).toBeDefined();
  });

  it('usa o cache local sem acessar a rede (cache primeiro)', async () => {
    await local.save(makeGospel('2026-12-01'));
    const result = await repository.getByDate('2026-12-01');
    expect(result).toMatchObject({ status: 'ok', origin: 'cache' });
    expect(remote.fetchByDate).not.toHaveBeenCalled();
  });

  it('recupera a leitura offline quando já baixada', async () => {
    await local.save(makeGospel('2026-12-01'));
    network.online.set(false);
    const result = await repository.getByDate('2026-12-01', { forceRefresh: true });
    expect(result).toMatchObject({ status: 'ok', origin: 'cache' });
  });

  it('informa indisponibilidade offline e NUNCA devolve a leitura de outro dia', async () => {
    await local.save(makeGospel('2026-11-30'));
    network.online.set(false);
    const result = await repository.getByDate('2026-12-01');
    expect(result).toMatchObject({ status: 'unavailable', reason: 'offline' });
  });

  it('rejeita resultado da fonte com data diferente', async () => {
    remote.fetchByDate.mockResolvedValue(makeGospel('2026-11-30'));
    const result = await repository.getByDate('2026-12-01');
    expect(result).toMatchObject({ status: 'unavailable', reason: 'invalid-data' });
    expect(await local.findByDate('2026-11-30', 'test-source')).toBeUndefined();
  });

  it('atualiza o conteúdo quando solicitado e mantém o cache se a rede falhar', async () => {
    await local.save(makeGospel('2026-12-01', { celebration: 'Antiga' }));
    remote.fetchByDate.mockResolvedValueOnce(makeGospel('2026-12-01', { celebration: 'Nova' }));
    const refreshed = await repository.getByDate('2026-12-01', { forceRefresh: true });
    expect(refreshed.status === 'ok' && refreshed.gospel.celebration).toBe('Nova');

    remote.fetchByDate.mockRejectedValueOnce(new AppError('timeout', 'lento'));
    const fallback = await repository.getByDate('2026-12-01', { forceRefresh: true });
    expect(fallback).toMatchObject({ status: 'ok', origin: 'cache' });
  });

  it.each([
    [new AppError('http', 'x', 404), 'not-found'],
    [new AppError('http', 'x', 500), 'error'],
    [new AppError('offline', 'x', 0), 'offline'],
    [new Error('qualquer'), 'error'],
  ])('trata erros da fonte (%s)', async (error, reason) => {
    remote.fetchByDate.mockRejectedValue(error);
    const result = await repository.getByDate('2026-12-01');
    expect(result).toMatchObject({ status: 'unavailable', reason });
  });

  it('valida a data solicitada', async () => {
    expect(await repository.getByDate('2026-13-01')).toMatchObject({
      status: 'unavailable',
      reason: 'invalid-data',
    });
  });

  it('não duplica leituras da mesma data e fonte', async () => {
    await local.save(makeGospel('2026-12-01'));
    await local.save(makeGospel('2026-12-01', { celebration: 'Atualizada' }));
    expect(await local.count()).toBe(1);
  });

  it('baixa as próximas leituras e remove antigas preservando o histórico', async () => {
    const upcoming: Gospel[] = ['2026-12-01', '2026-12-02'].map((d) => makeGospel(d));
    remote.fetchUpcoming.mockResolvedValue(upcoming);
    expect(await repository.prefetchUpcoming(7)).toBe(2);
    await local.save(makeGospel('2026-01-01'));
    await local.save(makeGospel('2026-01-02'));
    expect(await repository.pruneBefore('2026-06-01', new Set(['2026-01-02']))).toBe(1);
    expect([...(await repository.cachedDatesBetween('2026-01-01', '2026-12-31'))].sort()).toEqual([
      '2026-01-02',
      '2026-12-01',
      '2026-12-02',
    ]);
  });
});
