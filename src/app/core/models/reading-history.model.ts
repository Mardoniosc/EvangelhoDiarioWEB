/** Registro de leitura concluída (tabela `readingHistory`). Um registro por data. */
export interface ReadingRecord {
  /** Igual a `readingDate` — garante unicidade por data. */
  id: string;
  readingDate: string;
  gospelId: string;
  biblicalReference: string;
  completed: boolean;
  /** Data e hora de conclusão, ISO 8601. */
  completedAt: string;
}

export interface ReadingStats {
  totalReadings: number;
  currentStreak: number;
  longestStreak: number;
  readingsThisMonth: number;
  /** Percentual (0–100) de dias lidos no mês corrente, considerando até hoje. */
  monthPercentage: number;
}

export type CalendarDayStatus = 'read' | 'pending' | 'future' | 'unavailable';

export interface CalendarDay {
  date: string;
  day: number;
  status: CalendarDayStatus;
  isToday: boolean;
}
