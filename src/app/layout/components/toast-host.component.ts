import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-toast-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div
      class="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4 lg:bottom-8"
      role="status"
      aria-live="polite"
    >
      @for (toast of toasts(); track toast.id) {
        <div
          class="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl px-4 py-3 text-sm shadow-soft"
          [class]="
            toast.kind === 'error'
              ? 'bg-danger-soft text-danger'
              : toast.kind === 'success'
                ? 'bg-success-soft text-success'
                : 'bg-navy text-navy-contrast'
          "
        >
          <app-icon [name]="toast.kind === 'error' ? 'info' : 'check-circle'" [size]="20" />
          <span class="flex-1">{{ toast.message }}</span>
          @if (toast.action; as action) {
            <button
              type="button"
              class="font-semibold underline"
              (click)="action.run(); service.dismiss(toast.id)"
            >
              {{ action.label }}
            </button>
          }
          <button
            type="button"
            class="opacity-70 hover:opacity-100"
            (click)="service.dismiss(toast.id)"
            aria-label="Fechar mensagem"
          >
            <app-icon name="x" [size]="18" />
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastHostComponent {
  protected readonly service = inject(ToastService);
  protected readonly toasts = this.service.toasts;
}
