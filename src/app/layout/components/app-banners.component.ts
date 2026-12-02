import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NetworkStatusService } from '../../core/services/network-status.service';
import { PwaUpdateService } from '../../pwa/services/pwa-update.service';
import { IconComponent } from '../../shared/components/icon/icon.component';

/** Avisos globais: nova versão disponível e modo offline. */
@Component({
  selector: 'app-banners',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    @if (update.updateAvailable()) {
      <div class="card mb-4 flex flex-wrap items-center gap-3 border-gold/40 p-4" role="alert">
        <app-icon name="sparkle" class="text-gold" />
        <p class="min-w-0 flex-1 text-sm text-ink">
          Uma nova versão do aplicativo está pronta. Seu histórico e suas preferências serão
          mantidos.
        </p>
        <button
          type="button"
          class="btn-primary min-h-10 px-4 text-sm"
          (click)="update.applyUpdate()"
        >
          Atualizar agora
        </button>
      </div>
    }
    @if (update.unrecoverable()) {
      <div class="card mb-4 flex flex-wrap items-center gap-3 p-4" role="alert">
        <p class="min-w-0 flex-1 text-sm text-ink">
          O aplicativo precisa ser recarregado para continuar funcionando corretamente.
        </p>
        <button
          type="button"
          class="btn-primary min-h-10 px-4 text-sm"
          (click)="update.applyUpdate()"
        >
          Recarregar
        </button>
      </div>
    }
    @if (!network.online()) {
      <div
        class="mb-4 flex items-center gap-2 rounded-full bg-surface-2 px-4 py-2 text-sm text-ink-soft"
        role="status"
        data-testid="offline-banner"
      >
        <app-icon name="wifi-off" [size]="18" />
        Você está offline. Leituras já baixadas, histórico e imagens continuam disponíveis.
      </div>
    }
  `,
})
export class AppBannersComponent {
  protected readonly update = inject(PwaUpdateService);
  protected readonly network = inject(NetworkStatusService);
}
