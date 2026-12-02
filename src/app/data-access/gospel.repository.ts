import { Injectable, inject } from '@angular/core';
import { AppError } from '../core/models/app-error.model';
import { Gospel, GospelResult } from '../core/models/gospel.model';
import { NetworkStatusService } from '../core/services/network-status.service';
import { isIsoDate } from '../shared/utils/date.utils';
import { GospelLocalRepository } from './local/repositories/gospel-local.repository';
import { GOSPEL_DATA_SOURCE } from './remote/api/gospel-data-source';

export interface GetGospelOptions {
  /** Ignora o cache e busca novamente na fonte (mantém o cache se a rede falhar). */
  forceRefresh?: boolean;
}

/**
 * Repositório de leituras: combina o armazenamento local (IndexedDB) com a
 * fonte remota. Estratégia "cache primeiro": leituras já baixadas não mudam,
 * então são servidas localmente e funcionam offline.
 *
 * Garantia: o resultado sempre corresponde exatamente à data solicitada.
 * Nunca é devolvida a leitura de outro dia.
 */
@Injectable({ providedIn: 'root' })
export class GospelRepository {
  private readonly local = inject(GospelLocalRepository);
  private readonly remote = inject(GOSPEL_DATA_SOURCE);
  private readonly network = inject(NetworkStatusService);

  get sourceId(): string {
    return this.remote.id;
  }

  get sourceName(): string {
    return this.remote.displayName;
  }

  get translation(): string {
    return this.remote.translation;
  }

  async getByDate(date: string, options: GetGospelOptions = {}): Promise<GospelResult> {
    if (!isIsoDate(date)) {
      return { status: 'unavailable', reason: 'invalid-data', message: 'Data inválida.' };
    }

    const cached = await this.local.findByDate(date, this.remote.id).catch(() => undefined);
    if (cached && cached.readingDate === date && !options.forceRefresh) {
      return { status: 'ok', gospel: cached, origin: 'cache' };
    }

    if (!this.network.online()) {
      return cached
        ? { status: 'ok', gospel: cached, origin: 'cache' }
        : {
            status: 'unavailable',
            reason: 'offline',
            message:
              'Você está sem internet e a leitura desta data ainda não foi baixada neste aparelho.',
          };
    }

    try {
      const gospel = await this.remote.fetchByDate(date);
      if (gospel.readingDate !== date) {
        throw new AppError('invalid-data', 'A fonte devolveu a leitura de outra data.');
      }
      await this.local.save(gospel).catch((error: unknown) => {
        console.warn('[GospelRepository] Falha ao salvar leitura no IndexedDB', error);
      });
      return { status: 'ok', gospel, origin: 'network' };
    } catch (error) {
      if (cached) return { status: 'ok', gospel: cached, origin: 'cache' };
      return this.toUnavailable(error);
    }
  }

  /**
   * Baixa as próximas leituras para uso offline. Retorna quantas foram salvas.
   * Falhas são silenciosas: é uma otimização, não um requisito.
   */
  async prefetchUpcoming(days: number): Promise<number> {
    if (!this.network.online() || !this.remote.fetchUpcoming) return 0;
    try {
      const gospels: Gospel[] = await this.remote.fetchUpcoming(days);
      await this.local.saveMany(gospels);
      return gospels.length;
    } catch {
      return 0;
    }
  }

  cachedDatesBetween(start: string, end: string): Promise<Set<string>> {
    return this.local.datesBetween(start, end);
  }

  pruneBefore(date: string, keep: ReadonlySet<string>): Promise<number> {
    return this.local.pruneBefore(date, keep);
  }

  private toUnavailable(error: unknown): GospelResult {
    if (AppError.is(error)) {
      switch (error.kind) {
        case 'offline':
        case 'timeout':
          return {
            status: 'unavailable',
            reason: 'offline',
            message: 'Não foi possível conectar à fonte das leituras. Verifique sua conexão.',
          };
        case 'http':
          if (error.status === 404) {
            return {
              status: 'unavailable',
              reason: 'not-found',
              message: 'A fonte ainda não publicou a leitura desta data.',
            };
          }
          return {
            status: 'unavailable',
            reason: 'error',
            message:
              'A fonte das leituras está indisponível no momento. Tente novamente mais tarde.',
          };
        case 'invalid-data':
          return {
            status: 'unavailable',
            reason: 'invalid-data',
            message: 'A leitura recebida não passou na validação e não será exibida.',
          };
      }
    }
    return {
      status: 'unavailable',
      reason: 'error',
      message: 'Não foi possível carregar a leitura.',
    };
  }
}
