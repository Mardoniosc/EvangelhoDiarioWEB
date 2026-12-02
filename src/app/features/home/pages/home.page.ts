import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ClockService } from '../../../core/services/clock.service';
import { InstallCardComponent } from '../../../pwa/components/install-card.component';
import { GospelDayComponent } from '../../gospel/components/gospel-day.component';

/** Tela inicial: o Evangelho do dia atual. */
@Component({
  selector: 'app-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GospelDayComponent, InstallCardComponent],
  template: `
    <app-gospel-day [date]="today()" />
    <div class="mt-6">
      <app-install-card />
    </div>
  `,
})
export class HomePage {
  private readonly clock = inject(ClockService);
  protected readonly today = signal(this.clock.today());

  constructor() {
    inject(Title).setTitle('Evangelho do Dia — Evangelho Diário');
    // Se o app ficar aberto durante a virada do dia, atualiza ao voltar ao primeiro plano.
    const document = inject(DOCUMENT);
    const onVisible = () => {
      if (document.visibilityState === 'visible') this.today.set(this.clock.today());
    };
    document.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', onVisible));
  }
}
