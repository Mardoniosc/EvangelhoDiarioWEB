import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PwaInstallService } from '../services/pwa-install.service';

const DISMISS_KEY = 'ed-install-dismissed';

/** Convite para instalar o app (Chromium) ou instruções para iOS. */
@Component({
  selector: 'app-install-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    @if (visible()) {
      @switch (install.mode()) {
        @case ('prompt') {
          <section
            class="card flex items-center gap-4 p-4"
            aria-label="Instalar aplicativo"
            data-testid="install-card"
          >
            <span
              class="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gold-soft text-navy"
            >
              <app-icon name="install" />
            </span>
            <p class="min-w-0 flex-1 text-sm text-ink-soft">
              Instale o <strong class="text-ink">Evangelho Diário</strong> e abra a leitura com um
              toque, mesmo offline.
            </p>
            <div class="flex shrink-0 items-center gap-1">
              <button
                type="button"
                class="btn-primary min-h-10 px-4 text-sm"
                (click)="installNow()"
              >
                Instalar
              </button>
              @if (dismissible()) {
                <button
                  type="button"
                  class="icon-btn size-10"
                  (click)="dismiss()"
                  aria-label="Agora não"
                >
                  <app-icon name="x" [size]="18" />
                </button>
              }
            </div>
          </section>
        }
        @case ('ios-instructions') {
          <section
            class="card p-4"
            aria-label="Como instalar no iPhone ou iPad"
            data-testid="install-ios"
          >
            <div class="flex items-start gap-3">
              <span
                class="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gold-soft text-navy"
              >
                <app-icon name="install" />
              </span>
              <div class="min-w-0 flex-1 text-sm text-ink-soft">
                <p class="font-semibold text-ink">Instale no iPhone ou iPad</p>
                <ol class="mt-1 list-decimal space-y-0.5 pl-5">
                  <li>
                    No Safari, toque em <strong>Compartilhar</strong>
                    <app-icon name="share" [size]="14" class="align-[-2px]" />.
                  </li>
                  <li>Escolha <strong>Adicionar à Tela de Início</strong>.</li>
                  <li>Abra o app pelo novo ícone (necessário para receber lembretes no iOS).</li>
                </ol>
              </div>
              @if (dismissible()) {
                <button
                  type="button"
                  class="icon-btn size-10"
                  (click)="dismiss()"
                  aria-label="Fechar instruções"
                >
                  <app-icon name="x" [size]="18" />
                </button>
              }
            </div>
          </section>
        }
        @case ('installed') {
          @if (!dismissible()) {
            <p class="flex items-center gap-2 text-sm text-success">
              <app-icon name="check-circle" [size]="18" /> Aplicativo instalado neste aparelho.
            </p>
          }
        }
        @default {
          @if (!dismissible()) {
            <p class="text-sm text-muted">
              Este navegador não oferece instalação de aplicativos web. Experimente o Chrome ou o
              Edge (Android e computador) ou o Safari (iPhone e iPad).
            </p>
          }
        }
      }
    }
  `,
})
export class InstallCardComponent {
  /** Na tela inicial o convite pode ser dispensado; nas configurações, sempre aparece. */
  readonly dismissible = input(true);
  protected readonly install = inject(PwaInstallService);
  private readonly toast = inject(ToastService);
  protected readonly visible = signal(!this.wasDismissed());

  protected async installNow(): Promise<void> {
    const accepted = await this.install.promptInstall();
    if (accepted) this.toast.success('Aplicativo instalado!');
  }

  protected dismiss(): void {
    this.visible.set(false);
    try {
      localStorage.setItem(DISMISS_KEY, new Date().toISOString());
    } catch {
      // ignore
    }
  }

  private wasDismissed(): boolean {
    if (!this.dismissible()) return false;
    try {
      return localStorage.getItem(DISMISS_KEY) !== null;
    } catch {
      return false;
    }
  }
}
