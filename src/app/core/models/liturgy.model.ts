/** Tempos do ano litúrgico (rito romano). */
export type LiturgicalSeason = 'advent' | 'christmas' | 'lent' | 'triduum' | 'easter' | 'ordinary';

/** Cores litúrgicas usadas no Brasil. */
export type LiturgicalColor = 'green' | 'purple' | 'white' | 'red' | 'rose';

/** Grau da celebração. */
export type CelebrationRank =
  'solemnity' | 'feast' | 'memorial' | 'optional-memorial' | 'sunday' | 'weekday';

export type SundayCycle = 'A' | 'B' | 'C';
export type WeekdayCycle = 'I' | 'II';

/** Informações litúrgicas calculadas localmente para uma data. */
export interface LiturgicalDay {
  /** Data no formato ISO YYYY-MM-DD. */
  date: string;
  season: LiturgicalSeason;
  seasonLabel: string;
  /** Semana dentro do tempo litúrgico (quando aplicável). */
  week: number | null;
  color: LiturgicalColor;
  /** Nome calculado (ex.: "3ª feira da 1ª Semana do Advento"). */
  celebration: string;
  rank: CelebrationRank;
  sundayCycle: SundayCycle;
  weekdayCycle: WeekdayCycle;
}

export const SEASON_LABELS: Record<LiturgicalSeason, string> = {
  advent: 'Tempo do Advento',
  christmas: 'Tempo do Natal',
  lent: 'Tempo da Quaresma',
  triduum: 'Tríduo Pascal',
  easter: 'Tempo Pascal',
  ordinary: 'Tempo Comum',
};

export const COLOR_LABELS: Record<LiturgicalColor, string> = {
  green: 'Verde',
  purple: 'Roxo',
  white: 'Branco',
  red: 'Vermelho',
  rose: 'Rosa',
};
