import { Injectable, computed, inject, signal } from '@angular/core';
import {
  FONT_SIZE_MAX,
  FONT_SIZE_MIN,
  LINE_SPACING_VALUES,
  UserPreferences,
  createDefaultPreferences,
} from '../models/preferences.model';
import { PreferencesRepository } from '../../data-access/local/repositories/preferences.repository';

/** Chave do LocalStorage usada apenas para aplicar o tema antes do Angular iniciar. */
export const THEME_STORAGE_KEY = 'ed-theme';

function randomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Estado das preferências do usuário (Signals) com persistência no IndexedDB.
 * Carregado uma vez na inicialização do app (provideAppInitializer).
 */
@Injectable({ providedIn: 'root' })
export class PreferencesService {
  private readonly repository = inject(PreferencesRepository);
  private readonly state = signal<UserPreferences>(createDefaultPreferences(randomId()));
  private readonly loadedState = signal(false);

  readonly preferences = this.state.asReadonly();
  readonly loaded = this.loadedState.asReadonly();
  readonly fontSize = computed(() => this.state().fontSize);
  readonly lineHeight = computed(() => LINE_SPACING_VALUES[this.state().lineSpacing]);
  readonly theme = computed(() => this.state().preferredTheme);

  async load(): Promise<void> {
    try {
      const stored = await this.repository.get();
      if (stored) {
        this.state.set({
          ...createDefaultPreferences(stored.installationId || randomId()),
          ...stored,
        });
      } else {
        await this.repository.save(this.state());
      }
    } catch (error) {
      console.warn('[Preferences] IndexedDB indisponível; usando padrões em memória.', error);
    } finally {
      this.loadedState.set(true);
      this.mirrorTheme();
    }
  }

  async update(patch: Partial<Omit<UserPreferences, 'id' | 'installationId'>>): Promise<void> {
    const next = this.normalize({ ...this.state(), ...patch });
    this.state.set(next);
    this.mirrorTheme();
    try {
      await this.repository.save(next);
    } catch (error) {
      console.warn('[Preferences] Não foi possível salvar as preferências.', error);
    }
  }

  increaseFontSize(): Promise<void> {
    return this.update({ fontSize: this.state().fontSize + 1 });
  }

  decreaseFontSize(): Promise<void> {
    return this.update({ fontSize: this.state().fontSize - 1 });
  }

  private normalize(prefs: UserPreferences): UserPreferences {
    return {
      ...prefs,
      fontSize: Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, Math.round(prefs.fontSize))),
      notificationHour: Math.min(23, Math.max(0, Math.floor(prefs.notificationHour))),
      notificationMinute: Math.min(59, Math.max(0, Math.floor(prefs.notificationMinute))),
    };
  }

  /** O tema também fica no LocalStorage para evitar "piscar" ao abrir o app. */
  private mirrorTheme(): void {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, this.state().preferredTheme);
    } catch {
      // LocalStorage indisponível (modo privado, etc.): sem problema.
    }
  }
}
