import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';

/**
 * Atualizações do aplicativo (Angular Service Worker).
 *
 * Estratégia segura: a nova versão é baixada em segundo plano e só é ativada
 * quando o usuário confirma. Histórico e preferências ficam no IndexedDB, que
 * não é afetado pela troca de versão do cache.
 */
@Injectable({ providedIn: 'root' })
export class PwaUpdateService {
  private readonly swUpdate = inject(SwUpdate);
  private readonly document = inject(DOCUMENT);
  private readonly available = signal(false);
  private readonly broken = signal(false);

  readonly updateAvailable = this.available.asReadonly();
  readonly unrecoverable = this.broken.asReadonly();

  init(): void {
    if (!this.swUpdate.isEnabled) return;

    this.swUpdate.versionUpdates
      .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
      .subscribe(() => this.available.set(true));

    this.swUpdate.unrecoverable.subscribe(() => this.broken.set(true));

    // Logo no primeiro acesso: "acorda" o Service Worker para que ele baixe e
    // guarde o app shell imediatamente (caso contrário o ngsw só inicializa na
    // primeira requisição interceptada e o app poderia não abrir offline).
    void this.check();

    // Verifica atualizações quando o app volta ao primeiro plano (sem timers).
    this.document.addEventListener('visibilitychange', () => {
      if (this.document.visibilityState === 'visible') {
        void this.check();
      }
    });
  }

  async check(): Promise<boolean> {
    if (!this.swUpdate.isEnabled) return false;
    try {
      return await this.swUpdate.checkForUpdate();
    } catch {
      return false;
    }
  }

  /** Ativa a nova versão e recarrega a página. */
  async applyUpdate(): Promise<void> {
    try {
      if (this.swUpdate.isEnabled) await this.swUpdate.activateUpdate();
    } finally {
      this.document.location.reload();
    }
  }
}
