import { Injectable } from '@angular/core';
import { toIsoDate } from '../../shared/utils/date.utils';

/**
 * Fonte única de "agora" no aplicativo. Centralizar facilita os testes
 * (basta substituir o provider) e garante que toda a aplicação use o
 * fuso horário local do dispositivo.
 */
@Injectable({ providedIn: 'root' })
export class ClockService {
  now(): Date {
    return new Date();
  }

  /** Data local de hoje no formato YYYY-MM-DD. */
  today(): string {
    return toIsoDate(this.now());
  }
}
