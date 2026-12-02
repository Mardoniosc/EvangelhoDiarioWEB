export const REMINDER_TITLE = 'Está na hora de ler o Evangelho! 🙏';
export const REMINDER_BODY =
  'Reserve alguns minutos do seu dia para a Palavra de Deus. O Evangelho de hoje está esperando por você.';
/** Tag única: o sistema substitui (em vez de empilhar) lembretes repetidos. */
export const REMINDER_TAG = 'evangelho-diario-lembrete';
/** Rota do Evangelho do dia no app (Router). */
export const REMINDER_URL = '/hoje';
/**
 * URL usada nas notificações, RELATIVA ao escopo do Service Worker — funciona
 * tanto na raiz do domínio quanto em subcaminho (ex.: GitHub Pages /repositorio/).
 */
export const REMINDER_NOTIFICATION_URL = 'hoje';

export type NotificationPermissionState = NotificationPermission | 'unsupported';

export interface NotificationSupport {
  notifications: boolean;
  serviceWorker: boolean;
  push: boolean;
  /** iOS só permite notificações para PWAs adicionadas à Tela de Início (iOS 16.4+). */
  requiresInstallOnIos: boolean;
}

export interface ReminderTime {
  hour: number;
  minute: number;
}

/**
 * Dados anexados à notificação. `onActionClick` é interpretado pelo Angular
 * Service Worker (ngsw) para abrir/focar o app na rota indicada ao clicar.
 */
export function reminderNotificationOptions(icon = 'icons/icon-192x192.png'): NotificationOptions {
  return {
    body: REMINDER_BODY,
    icon,
    badge: 'icons/badge-96x96.png',
    tag: REMINDER_TAG,
    lang: 'pt-BR',
    data: {
      url: REMINDER_NOTIFICATION_URL,
      onActionClick: {
        default: { operation: 'navigateLastFocusedOrOpen', url: REMINDER_NOTIFICATION_URL },
      },
    },
  };
}

/** Payload no formato esperado pelo Angular Service Worker (usado pelo backend do Modo B). */
export function reminderPushPayload(): { notification: NotificationOptions & { title: string } } {
  return { notification: { title: REMINDER_TITLE, ...reminderNotificationOptions() } };
}

export function formatReminderTime({ hour, minute }: ReminderTime): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function parseReminderTime(value: string): ReminderTime | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  return match ? { hour: Number(match[1]), minute: Number(match[2]) } : null;
}

/** Próximo instante (local) em que o lembrete deve disparar, a partir de `now`. */
export function nextReminderDate(now: Date, time: ReminderTime): Date {
  const next = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    time.hour,
    time.minute,
    0,
    0,
  );
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}
