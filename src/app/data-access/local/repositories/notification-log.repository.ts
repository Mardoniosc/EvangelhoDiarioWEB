import { Injectable, inject } from '@angular/core';
import { AppDatabaseService } from '../database/app-database';

/** Registro de lembretes locais exibidos — garante no máximo um por dia. */
@Injectable({ providedIn: 'root' })
export class NotificationLogRepository {
  private readonly db = inject(AppDatabaseService).db;

  /**
   * Tenta reservar o lembrete do dia. Retorna false se já existir registro
   * (inclusive criado por outra aba), pois `add` falha com chave duplicada.
   */
  async tryReserve(date: string, shownAt: string): Promise<boolean> {
    try {
      await this.db.notificationLog.add({ id: date, shownAt, channel: 'local' });
      return true;
    } catch (error) {
      if (error instanceof Error && error.name === 'ConstraintError') return false;
      throw error;
    }
  }

  async wasShown(date: string): Promise<boolean> {
    return (await this.db.notificationLog.get(date)) !== undefined;
  }

  async pruneBefore(date: string): Promise<void> {
    await this.db.notificationLog.where('id').below(date).delete();
  }
}
