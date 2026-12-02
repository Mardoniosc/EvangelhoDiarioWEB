import Dexie from 'dexie';
import { AppDatabase } from './app-database';

describe('AppDatabase (migrations)', () => {
  it('migra um banco v1 existente para v2 preservando dados e completando preferências', async () => {
    const name = `migration-test-${Date.now()}`;
    // Simula um banco criado pela versão 1 do aplicativo.
    const v1 = new Dexie(name);
    v1.version(1).stores({
      gospels: 'id, &[readingDate+source], readingDate, downloadedAt',
      readingHistory: 'id, &readingDate, completedAt',
      preferences: 'id',
      pushSubscriptions: 'id, &endpoint',
    });
    await v1
      .table('preferences')
      .put({
        id: 'user',
        notificationEnabled: true,
        notificationHour: 6,
        notificationMinute: 30,
        installationId: 'abc',
      });
    await v1
      .table('readingHistory')
      .put({ id: '2026-12-01', readingDate: '2026-12-01', completed: true });
    v1.close();

    const db = new AppDatabase(name);
    await db.open();
    expect(db.verno).toBe(2);
    const prefs = await db.preferences.get('user');
    expect(prefs).toMatchObject({
      notificationHour: 6,
      notificationMinute: 30,
      imageQuality: 'high',
      imageExportType: 'image/png',
      pushEnabled: false,
    });
    expect(await db.readingHistory.count()).toBe(1);
    expect(await db.notificationLog.count()).toBe(0);
    db.close();
  });
});
