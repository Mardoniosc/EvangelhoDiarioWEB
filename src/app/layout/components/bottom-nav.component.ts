import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { NAV_ITEMS } from './nav-items';

/** Navegação inferior (celulares e tablets em retrato). */
@Component({
  selector: 'app-bottom-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, IconComponent],
  template: `
    <nav
      aria-label="Navegação principal"
      class="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-[backdrop-filter]:bg-surface/85"
    >
      <ul class="mx-auto flex max-w-xl items-stretch justify-around px-2">
        @for (item of items; track item.path) {
          <li class="flex-1">
            <a
              [routerLink]="item.path"
              routerLinkActive="is-active"
              ariaCurrentWhenActive="page"
              class="group flex min-h-16 flex-col items-center justify-center gap-1 text-[0.72rem] font-medium text-muted transition-colors [&.is-active]:text-navy"
            >
              <span
                class="flex h-8 w-14 items-center justify-center rounded-full transition-colors group-[.is-active]:bg-gold-soft"
              >
                <app-icon [name]="item.icon" [size]="22" />
              </span>
              {{ item.label }}
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class BottomNavComponent {
  protected readonly items = NAV_ITEMS;
}
