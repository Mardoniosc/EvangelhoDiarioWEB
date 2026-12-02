import { Injectable, inject } from '@angular/core';
import { AppDatabaseService, StoredPushSubscription } from '../database/app-database';

/** Inscrições Web Push (Modo B). */
@Injectable({ providedIn: 'root' })
export class PushSubscriptionRepository {
  private readonly db = inject(AppDatabaseService).db;

  get(id: string): Promise<StoredPushSubscription | undefined> {
    return this.db.pushSubscriptions.get(id);
  }

  async save(subscription: StoredPushSubscription): Promise<void> {
    await this.db.transaction('rw', this.db.pushSubscriptions, async () => {
      // Remove registros antigos com o mesmo endpoint e outro id (evita duplicidade).
      await this.db.pushSubscriptions
        .where('endpoint')
        .equals(subscription.endpoint)
        .filter((s) => s.id !== subscription.id)
        .delete();
      await this.db.pushSubscriptions.put(subscription);
    });
  }

  async remove(id: string): Promise<void> {
    await this.db.pushSubscriptions.delete(id);
  }
}
