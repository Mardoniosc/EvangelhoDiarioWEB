import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject } from '@angular/core';
import { ClockService } from '../../core/services/clock.service';
import { ToastService } from '../../core/services/toast.service';
import { NotificationLogRepository } from '../../data-access/local/repositories/notification-log.repository';
import { ReadingHistoryService } from '../../features/history/services/reading-history.service';
import { addDays, toIsoDate } from '../../shared/utils/date.utils';
import { nextReminderDate } from '../models/notification.model';
import { NotificationService } from './notification.service';
import { ReminderPreferencesService } from './reminder-preferences.service';

/**
 * Modo A — lembrete local, SEM backend.
 *
 * Limitação real: só funciona enquanto o aplicativo estiver aberto (em
 * primeiro ou segundo plano, conforme o navegador permitir). Não há API web
 * universal para alarmes com o navegador fechado. Para isso, use o Modo B.
 *
 * Não é um "timer em segundo plano": agenda apenas o próximo disparo enquanto
 * a página existe, e reavalia ao voltar ao primeiro plano.
 */
@Injectable({ providedIn: 'root' })
export class LocalReminderScheduler {
  private readonly document = inject(DOCUMENT);
  private readonly clock = inject(ClockService);
  private readonly reminder = inject(ReminderPreferencesService);
  private readonly notifications = inject(NotificationService);
  private readonly history = inject(ReadingHistoryService);
  private readonly log = inject(NotificationLogRepository);
  private readonly toast = inject(ToastService);
  private handle: ReturnType<typeof setTimeout> | null = null;
  private started = false;

  constructor() {
    effect(() => {
      // Reagenda quando o usuário ativa/desativa ou troca o horário.
      const enabled = this.reminder.enabled();
      const time = this.reminder.time();
      if (!this.started) return;
      this.schedule(enabled, time.hour, time.minute);
    });
  }

  start(): void {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;
    this.document.addEventListener('visibilitychange', () => {
      if (this.document.visibilityState === 'visible') this.reschedule();
    });
    this.reschedule();
  }

  private reschedule(): void {
    const time = this.reminder.time();
    this.schedule(this.reminder.enabled(), time.hour, time.minute);
  }

  private schedule(enabled: boolean, hour: number, minute: number): void {
    if (this.handle) {
      clearTimeout(this.handle);
      this.handle = null;
    }
    // Quando o Modo B está ativo, o servidor envia o lembrete; evitamos duplicidade.
    if (!enabled || this.reminder.pushActive()) return;
    const now = this.clock.now();
    const next = nextReminderDate(now, { hour, minute });
    // Limita a espera: navegadores podem atrasar timers longos; reavaliamos a cada hora no máximo.
    const delay = Math.min(next.getTime() - now.getTime(), 60 * 60 * 1000);
    this.handle = setTimeout(() => void this.onTimer(next), Math.max(1000, delay));
  }

  private async onTimer(target: Date): Promise<void> {
    this.handle = null;
    const now = this.clock.now();
    if (now.getTime() + 1000 >= target.getTime()) {
      await this.fire(toIsoDate(target));
    }
    this.reschedule();
  }

  /** Dispara o lembrete do dia, no máximo uma vez, e apenas se ainda não houve leitura. */
  async fire(date: string): Promise<'shown' | 'in-app' | 'skipped'> {
    if (this.history.isRead(date)) return 'skipped';
    const reserved = await this.log.tryReserve(date, this.clock.now().toISOString());
    if (!reserved) return 'skipped';
    void this.log.pruneBefore(addDays(date, -60));
    if (this.document.visibilityState === 'visible') {
      this.toast.show('Está na hora de ler o Evangelho! 🙏', 'info', { durationMs: 8000 });
      return 'in-app';
    }
    return (await this.notifications.showReminder()) ? 'shown' : 'skipped';
  }
}
