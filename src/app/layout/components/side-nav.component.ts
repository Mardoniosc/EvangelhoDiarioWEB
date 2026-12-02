import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { BrandMarkComponent } from '../../shared/components/brand-mark/brand-mark.component';
import { NAV_ITEMS } from './nav-items';

/** Navegação lateral (telas largas). */
@Component({
  selector: 'app-side-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, IconComponent, BrandMarkComponent],
  template: `
    <nav
      aria-label="Navegação principal"
      class="sticky top-0 flex h-dvh w-64 flex-col gap-8 border-r border-line bg-surface px-5 py-8"
    >
      <a routerLink="/hoje" class="flex items-center gap-3 px-2">
        <app-brand-mark [size]="40" />
        <span class="font-display text-2xl leading-none font-semibold text-ink"
          >Evangelho Diário</span
        >
      </a>
      <ul class="flex flex-col gap-1">
        @for (item of items; track item.path) {
          <li>
            <a
              [routerLink]="item.path"
              routerLinkActive="is-active"
              ariaCurrentWhenActive="page"
              class="flex min-h-12 items-center gap-3 rounded-full px-4 font-medium text-ink-soft transition-colors hover:bg-surface-2 [&.is-active]:bg-gold-soft [&.is-active]:text-navy"
            >
              <app-icon [name]="item.icon" />
              {{ item.label }}
            </a>
          </li>
        }
      </ul>
      <p class="mt-auto px-2 text-xs leading-relaxed text-muted">
        “Lâmpada para os meus passos é a tua palavra.”
        <span class="whitespace-nowrap">— Sl 119(118),105</span>
      </p>
    </nav>
  `,
})
export class SideNavComponent {
  protected readonly items = NAV_ITEMS;
}
