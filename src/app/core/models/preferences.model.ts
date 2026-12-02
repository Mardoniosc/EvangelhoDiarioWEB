export type ThemePreference = 'light' | 'dark' | 'system';
export type LineSpacing = 'compact' | 'normal' | 'relaxed';
export type ImageFormatId = 'feed' | 'story' | 'square' | 'free';
export type ImageQuality = 'high' | 'medium';
export type ImageExportType = 'image/png' | 'image/jpeg';

/** Preferências do usuário (tabela `preferences`, registro único com id = "user"). */
export interface UserPreferences {
  id: 'user';
  notificationEnabled: boolean;
  notificationHour: number;
  notificationMinute: number;
  /** Modo B (Web Push com backend) habilitado pelo usuário. */
  pushEnabled: boolean;
  preferredTheme: ThemePreference;
  preferredImageTemplate: string;
  preferredImageFormat: ImageFormatId;
  imageQuality: ImageQuality;
  imageExportType: ImageExportType;
  /** Tamanho da fonte de leitura, em pixels. */
  fontSize: number;
  lineSpacing: LineSpacing;
  /** Identificador aleatório da instalação (usado apenas no Modo B para evitar inscrições duplicadas). */
  installationId: string;
}

export const FONT_SIZE_MIN = 15;
export const FONT_SIZE_MAX = 28;
export const FONT_SIZE_STEP = 1;

export const LINE_SPACING_VALUES: Record<LineSpacing, number> = {
  compact: 1.55,
  normal: 1.8,
  relaxed: 2.05,
};

export function createDefaultPreferences(installationId: string): UserPreferences {
  return {
    id: 'user',
    notificationEnabled: false,
    notificationHour: 7,
    notificationMinute: 0,
    pushEnabled: false,
    preferredTheme: 'system',
    preferredImageTemplate: 'marinho-dourado',
    preferredImageFormat: 'feed',
    imageQuality: 'high',
    imageExportType: 'image/png',
    fontSize: 19,
    lineSpacing: 'normal',
    installationId,
  };
}
