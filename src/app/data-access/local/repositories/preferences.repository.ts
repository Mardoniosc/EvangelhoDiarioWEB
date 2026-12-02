import { Injectable, inject } from '@angular/core';
import { UserPreferences } from '../../../core/models/preferences.model';
import { AppDatabaseService } from '../database/app-database';

/** Acesso às preferências do usuário (tabela `preferences`, registro único). */
@Injectable({ providedIn: 'root' })
export class PreferencesRepository {
  private readonly db = inject(AppDatabaseService).db;

  get(): Promise<UserPreferences | undefined> {
    return this.db.preferences.get('user');
  }

  async save(preferences: UserPreferences): Promise<void> {
    await this.db.preferences.put(preferences);
  }
}
