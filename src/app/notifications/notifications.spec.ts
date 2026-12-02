import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SwPush } from '@angular/service-worker';
import { BehaviorSubject, NEVER } from 'rxjs';
import { environment } from '../../environments/environment';
import { PreferencesService } from '../core/services/preferences.service';
import { makeGospel, provideClock, provideTestDatabase } from '../../testing/test-helpers';
import { AppDatabase } from '../data-access/local/database/app-database';
import { ReadingHistoryService } from '../features/history/services/reading-history.service';
import {
  REMINDER_TAG,
  REMINDER_TITLE,
  formatReminderTime,
  nextReminderDate,
  parseReminderTime,
  reminderPushPayload,
} from './models/notification.model';
import { LocalReminderScheduler } from './services/local-reminder-scheduler.service';
import { NotificationService } from './services/notification.service';
import {
  PushSubscriptionService,
  buildRegistrationRequest,
} from './services/push-subscription.service';
import { ReminderPreferencesService } from './services/reminder-preferences.service';

class FakeNotification {
  static permission: NotificationPermission = 'default';
  static requestPermission = vi.fn(async () => FakeNotification.permission);
  constructor(
    readonly title: string,
    readonly options?: NotificationOptions,
  ) {}
}

function fakeSubscription(endpoint = 'https://push.exemplo.com/abc') {
  return {
    endpoint,
    toJSON: () => ({ endpoint, keys: { p256dh: 'chave-p256dh', auth: 'chave-auth' } }),
  } as unknown as PushSubscription;
}

describe('Notificações', () => {
  describe('modelo do lembrete', () => {
    it('usa o título e a mensagem definidos e abre o Evangelho do dia', () => {
      const payload = reminderPushPayload();
      expect(payload.notification.title).toBe('Está na hora de ler o Evangelho! 🙏');
      expect(payload.notification.body).toBe(
        'Reserve alguns minutos do seu dia para a Palavra de Deus. O Evangelho de hoje está esperando por você.',
      );
      expect(payload.notification.tag).toBe(REMINDER_TAG);
      expect(payload.notification.data).toMatchObject({
        onActionClick: { default: { operation: 'navigateLastFocusedOrOpen', url: '/hoje' } },
      });
    });

    it('calcula o próximo disparo', () => {
      const before = nextReminderDate(new Date(2026, 11, 1, 6, 0), { hour: 7, minute: 0 });
      expect(before).toEqual(new Date(2026, 11, 1, 7, 0));
      const after = nextReminderDate(new Date(2026, 11, 1, 7, 0), { hour: 7, minute: 0 });
      expect(after).toEqual(new Date(2026, 11, 2, 7, 0));
      const yearEnd = nextReminderDate(new Date(2026, 11, 31, 22), { hour: 7, minute: 30 });
      expect(yearEnd).toEqual(new Date(2027, 0, 1, 7, 30));
    });

    it('valida e formata horários', () => {
      expect(parseReminderTime('07:00')).toEqual({ hour: 7, minute: 0 });
      expect(parseReminderTime('24:00')).toBeNull();
      expect(parseReminderTime('7:5')).toBeNull();
      expect(formatReminderTime({ hour: 7, minute: 5 })).toBe('07:05');
    });

    it('monta a inscrição para o backend só com dados válidos', () => {
      const json = fakeSubscription().toJSON();
      expect(buildRegistrationRequest(json, { hour: 7, minute: 0 }, 'America/Sao_Paulo')).toEqual({
        subscription: {
          endpoint: 'https://push.exemplo.com/abc',
          keys: { p256dh: 'chave-p256dh', auth: 'chave-auth' },
        },
        timezone: 'America/Sao_Paulo',
        hour: 7,
        minute: 0,
      });
      expect(
        buildRegistrationRequest({ endpoint: 'http://inseguro' }, { hour: 7, minute: 0 }, 'UTC'),
      ).toBeNull();
    });
  });

  describe('serviços', () => {
    let swPush: {
      isEnabled: boolean;
      subscription: BehaviorSubject<PushSubscription | null>;
      requestSubscription: ReturnType<typeof vi.fn>;
      unsubscribe: ReturnType<typeof vi.fn>;
      notificationClicks: typeof NEVER;
    };
    let db: AppDatabase;

    beforeEach(async () => {
      FakeNotification.permission = 'default';
      FakeNotification.requestPermission.mockClear();
      vi.stubGlobal('Notification', FakeNotification);
      swPush = {
        isEnabled: true,
        subscription: new BehaviorSubject<PushSubscription | null>(null),
        requestSubscription: vi.fn(async () => fakeSubscription()),
        unsubscribe: vi.fn(async () => undefined),
        notificationClicks: NEVER,
      };
      const database = provideTestDatabase();
      db = database.db;
      TestBed.configureTestingModule({
        providers: [
          database.provider,
          provideClock(new Date(2026, 11, 1, 7, 0, 5)).provider,
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: SwPush, useValue: swPush },
        ],
      });
      await TestBed.inject(PreferencesService).load();
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      environment.push = { enabled: false, apiUrl: '', vapidPublicKey: '' };
    });

    it('usa 07:00 como horário padrão', () => {
      expect(TestBed.inject(ReminderPreferencesService).timeLabel()).toBe('07:00');
    });

    it('solicita permissão e ativa o lembrete quando concedida', async () => {
      FakeNotification.permission = 'granted';
      const reminder = TestBed.inject(ReminderPreferencesService);
      expect(await reminder.enable()).toBe('enabled');
      expect(FakeNotification.requestPermission).toHaveBeenCalled();
      expect(reminder.enabled()).toBe(true);
      expect((await db.preferences.get('user'))?.notificationEnabled).toBe(true);
    });

    it('não ativa quando a permissão é negada', async () => {
      FakeNotification.permission = 'denied';
      const reminder = TestBed.inject(ReminderPreferencesService);
      expect(await reminder.enable()).toBe('denied');
      expect(reminder.enabled()).toBe(false);
      expect(TestBed.inject(NotificationService).permission()).toBe('denied');
    });

    it('salva e altera o horário, e desativa o lembrete', async () => {
      FakeNotification.permission = 'granted';
      const reminder = TestBed.inject(ReminderPreferencesService);
      await reminder.enable();
      await reminder.setTime({ hour: 6, minute: 45 });
      expect(await db.preferences.get('user')).toMatchObject({
        notificationHour: 6,
        notificationMinute: 45,
      });
      await reminder.setTime({ hour: 21, minute: 15 });
      expect(reminder.timeLabel()).toBe('21:15');
      await reminder.disable();
      expect((await db.preferences.get('user'))?.notificationEnabled).toBe(false);
    });

    it('registra a inscrição push no backend (Modo B) e evita duplicidade', async () => {
      environment.push = {
        enabled: true,
        apiUrl: 'https://push.exemplo.com/api/',
        vapidPublicKey: 'BPublica',
      };
      FakeNotification.permission = 'granted';
      const reminder = TestBed.inject(ReminderPreferencesService);
      const http = TestBed.inject(HttpTestingController);
      const installationId = TestBed.inject(PreferencesService).preferences().installationId;

      const enabling = reminder.enable();
      await vi.waitFor(() =>
        expect(swPush.requestSubscription).toHaveBeenCalledWith({ serverPublicKey: 'BPublica' }),
      );
      const req = await vi.waitFor(() =>
        http.expectOne(`https://push.exemplo.com/api/subscriptions/${installationId}`),
      );
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toMatchObject({
        hour: 7,
        minute: 0,
        subscription: { endpoint: 'https://push.exemplo.com/abc' },
      });
      req.flush({});
      expect(await enabling).toBe('enabled');
      expect(reminder.pushActive()).toBe(true);
      expect(await db.pushSubscriptions.count()).toBe(1);

      // Inscrição expirada: o navegador entrega um novo endpoint → reenvia e substitui o registro.
      swPush.subscription.next(fakeSubscription('https://push.exemplo.com/novo'));
      const syncing = TestBed.inject(PushSubscriptionService).sync({ hour: 7, minute: 0 });
      const resync = await vi.waitFor(() =>
        http.expectOne(`https://push.exemplo.com/api/subscriptions/${installationId}`),
      );
      resync.flush({});
      await syncing;
      expect(await db.pushSubscriptions.count()).toBe(1);
      expect((await db.pushSubscriptions.get(installationId))?.endpoint).toBe(
        'https://push.exemplo.com/novo',
      );

      // Desativar remove a inscrição no backend e localmente.
      const disabling = reminder.disable();
      const del = await vi.waitFor(() => http.expectOne((r) => r.method === 'DELETE'));
      del.flush({});
      await disabling;
      expect(swPush.unsubscribe).toHaveBeenCalled();
      expect(await db.pushSubscriptions.count()).toBe(0);
      http.verify();
    });

    it('re-inscreve quando a inscrição sumiu (expirada/revogada)', async () => {
      environment.push = {
        enabled: true,
        apiUrl: 'https://push.exemplo.com/api/',
        vapidPublicKey: 'BPublica',
      };
      FakeNotification.permission = 'granted';
      await TestBed.inject(PreferencesService).update({
        pushEnabled: true,
        notificationEnabled: true,
      });
      const http = TestBed.inject(HttpTestingController);
      const syncing = TestBed.inject(PushSubscriptionService).sync({ hour: 7, minute: 0 });
      await vi.waitFor(() => expect(swPush.requestSubscription).toHaveBeenCalled());
      (await vi.waitFor(() => http.expectOne((r) => r.method === 'PUT'))).flush({});
      await syncing;
      expect(await db.pushSubscriptions.count()).toBe(1);
    });

    it('exibe no máximo um lembrete local por dia e não lembra quem já leu', async () => {
      FakeNotification.permission = 'granted';
      const scheduler = TestBed.inject(LocalReminderScheduler);
      const notifications = TestBed.inject(NotificationService);
      const show = vi.spyOn(notifications, 'showReminder').mockResolvedValue(true);
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');

      expect(await scheduler.fire('2026-12-01')).toBe('shown');
      expect(await scheduler.fire('2026-12-01')).toBe('skipped');
      expect(show).toHaveBeenCalledTimes(1);

      const history = TestBed.inject(ReadingHistoryService);
      await history.markAsRead(makeGospel('2026-12-02'));
      expect(await scheduler.fire('2026-12-02')).toBe('skipped');
      expect(show).toHaveBeenCalledTimes(1);
    });

    it('exibe a notificação pelo Service Worker quando disponível', async () => {
      FakeNotification.permission = 'granted';
      const showNotification = vi.fn(async () => undefined);
      Object.defineProperty(navigator, 'serviceWorker', {
        configurable: true,
        value: { getRegistration: async () => ({ active: {}, showNotification }) },
      });
      const ok = await TestBed.inject(NotificationService).showReminder();
      expect(ok).toBe(true);
      expect(showNotification).toHaveBeenCalledWith(
        REMINDER_TITLE,
        expect.objectContaining({ tag: REMINDER_TAG }),
      );
      Reflect.deleteProperty(navigator, 'serviceWorker');
    });
  });
});
