import { ErrorHandler, Injectable, NgZone, inject } from '@angular/core';
import { AppError } from '../models/app-error.model';
import { ToastService } from './toast.service';

/**
 * Tratamento centralizado de erros não capturados.
 * Registra no console (sem enviar dados a terceiros) e informa o usuário de
 * forma discreta, sem expor detalhes técnicos.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly toast = inject(ToastService);
  private readonly zone = inject(NgZone);
  private lastShownAt = 0;

  handleError(error: unknown): void {
    const unwrapped = this.unwrap(error);
    console.error('[Evangelho Diário] Erro não tratado:', unwrapped);

    // Falhas de carregamento de chunks normalmente indicam nova versão publicada.
    if (
      unwrapped instanceof Error &&
      /Loading chunk|dynamically imported module/i.test(unwrapped.message)
    ) {
      this.notify('Uma nova versão está disponível. Recarregue o aplicativo.');
      return;
    }
    const message = AppError.is(unwrapped)
      ? unwrapped.message
      : 'Algo não saiu como esperado. Seus dados continuam salvos neste aparelho.';
    this.notify(message);
  }

  private notify(message: string): void {
    const now = Date.now();
    if (now - this.lastShownAt < 4000) return; // evita avalanche de mensagens
    this.lastShownAt = now;
    this.zone.run(() => this.toast.error(message));
  }

  private unwrap(error: unknown): unknown {
    if (error && typeof error === 'object' && 'rejection' in error) {
      return (error as { rejection: unknown }).rejection;
    }
    return error;
  }
}
