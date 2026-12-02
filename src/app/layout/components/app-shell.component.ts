import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppBannersComponent } from './app-banners.component';
import { BottomNavComponent } from './bottom-nav.component';
import { SideNavComponent } from './side-nav.component';
import { ToastHostComponent } from './toast-host.component';

/** Estrutura geral: navegação lateral (desktop) ou inferior (celular). */
@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    BottomNavComponent,
    SideNavComponent,
    ToastHostComponent,
    AppBannersComponent,
  ],
  template: `
    <a
      href="#conteudo"
      class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-navy focus:px-4 focus:py-2 focus:text-navy-contrast"
    >
      Pular para o conteúdo
    </a>
    <div class="flex min-h-dvh">
      <app-side-nav class="hidden lg:block" />
      <main
        id="conteudo"
        tabindex="-1"
        class="mx-auto w-full max-w-3xl flex-1 px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(6.5rem+env(safe-area-inset-bottom))] outline-none sm:px-6 lg:px-10 lg:pt-10 lg:pb-12"
      >
        <app-banners />
        <router-outlet />
      </main>
    </div>
    <app-bottom-nav class="lg:hidden" />
    <app-toast-host />
  `,
})
export class AppShellComponent {}
