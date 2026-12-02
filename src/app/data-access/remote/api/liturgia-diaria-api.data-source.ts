import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { TimeoutError, firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AppError } from '../../../core/models/app-error.model';
import { Gospel, GospelPassage } from '../../../core/models/gospel.model';
import {
  LiturgicalCalendarService,
  parseLiturgicalColor,
} from '../../../core/services/liturgical-calendar.service';
import { ClockService } from '../../../core/services/clock.service';
import { brDateToIso, isIsoDate } from '../../../shared/utils/date.utils';
import { sanitizePlainText } from '../../../shared/utils/gospel-text.utils';
import { LiturgiaDiariaDto, LiturgiaDiariaLeituraDto } from '../dto/liturgia-diaria.dto';
import { GospelDataSource } from './gospel-data-source';

export const LITURGIA_DIARIA_SOURCE_ID = 'liturgia-diaria-api-v2';

/**
 * Fonte de dados: API pública "Liturgia Diária" (projeto aberto de Dancrf),
 * que publica as leituras da Missa segundo o calendário litúrgico do Brasil.
 *
 * Os textos pertencem aos seus detentores de direitos (Lecionário / tradução
 * oficial da CNBB). Ver docs/DATA-SOURCE.md antes de uso comercial.
 */
@Injectable({ providedIn: 'root' })
export class LiturgiaDiariaApiDataSource implements GospelDataSource {
  readonly id = LITURGIA_DIARIA_SOURCE_ID;
  readonly displayName = 'API Liturgia Diária (github.com/Dancrf/liturgia-diaria)';
  readonly translation = 'Lecionário da Missa — tradução oficial da CNBB';

  private readonly http = inject(HttpClient);
  private readonly calendar = inject(LiturgicalCalendarService);
  private readonly clock = inject(ClockService);
  private readonly baseUrl = environment.gospelApi.baseUrl;
  private readonly timeoutMs = environment.gospelApi.timeoutMs;

  async fetchByDate(date: string): Promise<Gospel> {
    if (!isIsoDate(date)) {
      throw new AppError('invalid-data', `Data inválida: ${date}`);
    }
    const [year, month, day] = date.split('-');
    const params = new HttpParams().set('dia', day).set('mes', month).set('ano', year);
    const body = await this.request(params);
    return this.toGospel(body, date);
  }

  async fetchUpcoming(days: number): Promise<Gospel[]> {
    const period = Math.max(1, Math.min(7, Math.floor(days)));
    const params = new HttpParams().set('periodo', String(period));
    const body = await this.request(params);
    const items: unknown[] = Array.isArray(body) ? body : [body];
    const gospels: Gospel[] = [];
    for (const item of items) {
      try {
        gospels.push(this.toGospel(item, null));
      } catch {
        // Item inválido: descartado. Nunca exibimos dados que não passaram na validação.
      }
    }
    return gospels;
  }

  private async request(params: HttpParams): Promise<unknown> {
    try {
      return await firstValueFrom(
        this.http.get<unknown>(this.baseUrl, { params }).pipe(timeout(this.timeoutMs)),
      );
    } catch (error) {
      throw this.toAppError(error);
    }
  }

  private toAppError(error: unknown): AppError {
    if (AppError.is(error)) return error;
    if (error instanceof TimeoutError) {
      return new AppError(
        'timeout',
        'A fonte das leituras demorou demais para responder.',
        undefined,
        error,
      );
    }
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return new AppError('offline', 'Não foi possível conectar à fonte das leituras.', 0, error);
      }
      return new AppError(
        'http',
        `A fonte das leituras respondeu com erro ${error.status}.`,
        error.status,
        error,
      );
    }
    return new AppError('unknown', 'Erro inesperado ao buscar a leitura.', undefined, error);
  }

  /**
   * Valida e converte a resposta. Se `expectedDate` for informado, a data
   * devolvida pela fonte precisa ser exatamente a solicitada.
   */
  toGospel(raw: unknown, expectedDate: string | null): Gospel {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new AppError('invalid-data', 'Resposta vazia ou em formato inesperado.');
    }
    const dto = raw as LiturgiaDiariaDto;
    const readingDate = typeof dto.data === 'string' ? brDateToIso(dto.data) : null;
    if (!readingDate) {
      throw new AppError('invalid-data', 'A resposta não informa uma data válida.');
    }
    if (expectedDate && readingDate !== expectedDate) {
      throw new AppError(
        'invalid-data',
        `A fonte devolveu a leitura de ${readingDate}, mas foi solicitada ${expectedDate}.`,
      );
    }
    const passages = this.parsePassages(dto.leituras?.evangelho);
    if (passages.length === 0) {
      throw new AppError('invalid-data', 'A resposta não contém o Evangelho do dia.');
    }
    const [main, ...alternatives] = passages;
    const computed = this.calendar.describe(readingDate);
    const celebration =
      typeof dto.liturgia === 'string' && dto.liturgia.trim()
        ? sanitizePlainText(dto.liturgia, 300)
        : computed.celebration;
    return {
      id: `${this.id}:${readingDate}`,
      readingDate,
      celebration,
      liturgicalSeason: computed.season,
      liturgicalColor:
        parseLiturgicalColor(typeof dto.cor === 'string' ? dto.cor : null) ?? computed.color,
      biblicalReference: main.biblicalReference,
      title: main.title,
      gospelText: main.text,
      alternatives,
      translation: this.translation,
      source: this.id,
      downloadedAt: this.clock.now().toISOString(),
    };
  }

  private parsePassages(value: unknown): GospelPassage[] {
    if (!Array.isArray(value)) return [];
    const result: GospelPassage[] = [];
    for (const item of value as LiturgiaDiariaLeituraDto[]) {
      if (!item || typeof item !== 'object') continue;
      const reference =
        typeof item.referencia === 'string' ? sanitizePlainText(item.referencia, 200) : '';
      const text = typeof item.texto === 'string' ? sanitizePlainText(item.texto) : '';
      const title = typeof item.titulo === 'string' ? sanitizePlainText(item.titulo, 300) : '';
      // Exige referência e texto minimamente plausíveis.
      if (reference.length < 3 || text.length < 20) continue;
      result.push({ biblicalReference: reference, title: title || 'Evangelho', text });
    }
    return result;
  }
}
