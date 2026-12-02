import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/components/icon/icon.component';

/** Estrutura comum das páginas de texto (Sobre, Privacidade, Termos). */
@Component({
  selector: 'app-content-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  template: `
    <a
      routerLink="/configuracoes"
      class="inline-flex items-center gap-1 text-sm font-medium text-gold hover:underline"
    >
      <app-icon name="arrow-left" [size]="16" /> Configurações
    </a>
    <h1 class="mt-1 mb-6 font-display text-[2.2rem] leading-tight font-semibold text-ink">
      {{ heading() }}
    </h1>
    <article
      class="card space-y-4 p-6 leading-relaxed text-ink-soft sm:p-8 [&_a]:text-navy [&_a]:underline [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5"
    >
      <ng-content />
    </article>
  `,
})
export class ContentPageComponent {
  readonly heading = input.required<string>();
}
