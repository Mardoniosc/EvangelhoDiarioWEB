import { Injectable } from '@angular/core';
import Dexie, { Table } from 'dexie';
import { Gospel } from '../../../core/models/gospel.model';
import { ReadingRecord } from '../../../core/models/reading-history.model';
import { UserPreferences } from '../../../core/models/preferences.model';

/** Inscrição Web Push registrada (Modo B). Só é usada quando há backend configurado. */
export interface StoredPushSubscription {
  /** Igual ao installationId das preferências. */
  id: string;
  endpoint: string;
  subscriptionKeys: { p256dh: string; auth: string };
  timezone: string;
  preferredHour: number;
  preferredMinute: number;
  createdAt: string;
  updatedAt: string;
}

/** Registro de lembretes locais já exibidos (evita duplicidade entre abas). */
export interface NotificationLogEntry {
  /** Data local (YYYY-MM-DD) do lembrete. */
  id: string;
  shownAt: string;
  channel: 'local';
}

export const DATABASE_NAME = 'evangelho-diario';

/**
 * Banco IndexedDB do aplicativo.
 *
 * Migrations: cada `version(n)` declara o schema completo daquela versão.
 * Nunca altere uma versão já publicada — crie uma nova com `upgrade()` quando
 * for preciso transformar dados. O Dexie aplica as versões em sequência.
 */
export class AppDatabase extends Dexie {
  gospels!: Table<Gospel, string>;
  readingHistory!: Table<ReadingRecord, string>;
  preferences!: Table<UserPreferences, string>;
  pushSubscriptions!: Table<StoredPushSubscription, string>;
  notificationLog!: Table<NotificationLogEntry, string>;

  constructor(name = DATABASE_NAME) {
    super(name);

    // v1 — schema inicial.
    this.version(1).stores({
      // Índice composto único por data + fonte; índice simples por data.
      gospels: 'id, &[readingDate+source], readingDate, downloadedAt',
      // Unicidade por data: chave primária = data, e índice único readingDate.
      readingHistory: 'id, &readingDate, completedAt',
      preferences: 'id',
      pushSubscriptions: 'id, &endpoint',
    });

    // v2 — registro de lembretes exibidos e novos campos de preferências.
    this.version(2)
      .stores({
        notificationLog: 'id, shownAt',
      })
      .upgrade(async (tx) => {
        await tx
          .table<UserPreferences, string>('preferences')
          .toCollection()
          .modify((prefs) => {
            prefs.imageQuality ??= 'high';
            prefs.imageExportType ??= 'image/png';
            prefs.pushEnabled ??= false;
          });
      });
  }
}

/** Instância única do banco, injetável (substituível em testes). */
@Injectable({ providedIn: 'root' })
export class AppDatabaseService {
  readonly db = new AppDatabase();
}
