import { InjectionToken } from '@angular/core';
import { Gospel } from '../../../core/models/gospel.model';

/**
 * Contrato de qualquer origem de leituras do Evangelho.
 *
 * Para trocar a fonte (outra API, arquivo licenciado, backend próprio), basta
 * implementar esta interface e registrá-la no provider GOSPEL_DATA_SOURCE em
 * app.config.ts — nenhuma tela precisa ser alterada.
 */
export interface GospelDataSource {
  /** Identificador estável, gravado no campo `source` das leituras. */
  readonly id: string;
  /** Nome legível da fonte, exibido em "Fonte das leituras". */
  readonly displayName: string;
  /** Identificação da tradução/lecionário utilizado. */
  readonly translation: string;
  /** Busca a leitura de uma data (YYYY-MM-DD). Rejeita com AppError em caso de falha. */
  fetchByDate(date: string): Promise<Gospel>;
  /**
   * Busca as leituras de hoje em diante (para uso offline), quando a fonte
   * suportar. Leituras inválidas são descartadas, nunca "adaptadas".
   */
  fetchUpcoming?(days: number): Promise<Gospel[]>;
}

export const GOSPEL_DATA_SOURCE = new InjectionToken<GospelDataSource>('GOSPEL_DATA_SOURCE');
