import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { distinctUntilChanged, filter } from 'rxjs';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { parseReminderTime } from '../../../notifications/models/notification.model';
import { NotificationService } from '../../../notifications/services/notification.service';
import { PushSubscriptionService } from '../../../notifications/services/push-subscription.service';
import { ReminderPreferencesService } from '../../../notifications/services/reminder-preferences.service';

const PERMISSION_LABEL: Record<string, string> = {
  granted: 'Permitidas',
  denied: 'Bloqueadas no navegador',
  default: 'Ainda não solicitadas',
  unsupported: 'Não suportadas neste navegador',
};

/** Lembrete diário: ativação, horário, permissão e limitações. */
@Component({
  selector: 'app-reminder-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, IconComponent],
  template: `
    <section class="card p-5 sm:p-6" aria-labelledby="reminder-title">
      <div class="flex items-start gap-4">
        <span
          class="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gold-soft text-navy"
        >
          <app-icon name="bell" />
        </span>
        <div class="min-w-0 flex-1">
          <h2 id="reminder-title" class="font-display text-xl font-semibold text-ink">
            Lembrete diário
          </h2>
          <p class="text-sm text-muted">
            Um convite gentil para ler o Evangelho sempre no mesmo horário.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          class="relative mt-1 inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors disabled:opacity-50"
          [class]="enabled() ? 'bg-success' : 'bg-line'"
          [attr.aria-checked]="enabled()"
          aria-labelledby="reminder-title"
          [disabled]="busy() || support.notifications === false"
          (click)="toggle()"
          data-testid="reminder-toggle"
        >
          <span
            class="inline-block size-6 rounded-full bg-white shadow transition-transform"
            [class]="enabled() ? 'translate-x-7' : 'translate-x-1'"
          ></span>
        </button>
      </div>

      <div class="mt-5 grid gap-4 sm:grid-cols-2">
        <label class="flex flex-col gap-1.5">
          <span class="field-label">Horário do lembrete</span>
          <input
            type="time"
            step="60"
            [formControl]="timeControl"
            class="min-h-12 rounded-xl border border-line bg-surface px-4 text-lg text-ink tabular-nums"
            data-testid="reminder-time"
          />
          <span class="text-xs text-muted">
            Horário escolhido:
            <strong class="text-ink" data-testid="reminder-time-label">{{
              reminder.timeLabel()
            }}</strong>
          </span>
        </label>
        <div class="flex flex-col gap-1.5">
          <span class="field-label">Permissão de notificações</span>
          <span class="chip self-start" data-testid="permission-status">{{
            permissionLabel()
          }}</span>
          @if (notifications.permission() === 'denied') {
            <span class="text-xs text-danger">
              Para receber lembretes, permita notificações para este site nas configurações do
              navegador ou do sistema.
            </span>
          }
          @if (enabled() && notifications.granted()) {
            <button
              type="button"
              class="btn-ghost min-h-9 self-start px-3 text-sm"
              (click)="test()"
            >
              Enviar notificação de teste
            </button>
          }
        </div>
      </div>

      <details class="mt-5 rounded-2xl bg-surface-2 p-4 text-sm text-ink-soft">
        <summary class="cursor-pointer font-medium text-ink">Como funcionam os lembretes?</summary>
        <div class="mt-3 space-y-2">
          @if (pushAvailable) {
            <p>
              <strong class="text-ink"
                >Lembretes pelo servidor (Web Push) estão disponíveis.</strong
              >
              Ao ativar, seu navegador cria uma inscrição técnica que é enviada ao servidor de
              lembretes junto com o horário e o fuso horário. Assim o lembrete pode chegar mesmo com
              o aplicativo fechado, se o navegador e o sistema permitirem.
            </p>
          } @else {
            <p>
              <strong class="text-ink"
                >Neste momento, os lembretes funcionam apenas com o aplicativo aberto</strong
              >
              (em primeiro ou segundo plano). Aplicativos web não têm um despertador confiável com o
              navegador fechado, por isso não prometemos entrega nessa situação.
            </p>
          }
          <p>
            No <strong class="text-ink">iPhone/iPad (iOS 16.4 ou superior)</strong>, notificações só
            funcionam com o aplicativo adicionado à Tela de Início e aberto por lá.
          </p>
          <p>
            No <strong class="text-ink">Android</strong>, a economia de bateria pode atrasar
            notificações. Mantenha as notificações do navegador permitidas.
          </p>
          @if (support.requiresInstallOnIos) {
            <p class="font-medium text-danger">
              Instale o aplicativo na Tela de Início para habilitar notificações no iOS.
            </p>
          }
        </div>
      </details>
    </section>
  `,
})
export class ReminderSettingsComponent {
  protected readonly reminder = inject(ReminderPreferencesService);
  protected readonly notifications = inject(NotificationService);
  private readonly toast = inject(ToastService);
  protected readonly support = this.notifications.support();
  protected readonly pushAvailable = inject(PushSubscriptionService).isConfigured();
  protected readonly busy = signal(false);
  protected readonly enabled = this.reminder.enabled;
  protected readonly permissionLabel = computed(
    () => PERMISSION_LABEL[this.notifications.permission()],
  );

  protected readonly timeControl = new FormControl(this.reminder.timeLabel(), {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/^([01]\d|2[0-3]):[0-5]\d$/)],
  });

  constructor() {
    this.notifications.refreshPermission();
    this.timeControl.valueChanges
      .pipe(
        filter(() => this.timeControl.valid),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((value) => {
        const time = parseReminderTime(value);
        if (time && value !== this.reminder.timeLabel()) {
          void this.reminder
            .setTime(time)
            .then(() => this.toast.success(`Lembrete ajustado para ${value}.`));
        }
      });
  }

  protected async toggle(): Promise<void> {
    this.busy.set(true);
    try {
      if (this.enabled()) {
        await this.reminder.disable();
        this.toast.show('Lembrete diário desativado.');
        return;
      }
      const result = await this.reminder.enable();
      switch (result) {
        case 'enabled':
          this.toast.success(`Lembrete ativado para ${this.reminder.timeLabel()}.`);
          break;
        case 'denied':
          this.toast.error(
            'As notificações foram bloqueadas. Libere-as nas configurações do navegador.',
          );
          break;
        case 'unsupported':
          this.toast.error('Este navegador não oferece notificações.');
          break;
        case 'dismissed':
          this.toast.show('Permissão não concedida. Você pode tentar novamente quando quiser.');
          break;
      }
    } finally {
      this.busy.set(false);
    }
  }

  protected async test(): Promise<void> {
    const ok = await this.notifications.showReminder();
    if (!ok) this.toast.error('Não foi possível exibir a notificação neste navegador.');
  }
}
