import { Injectable, computed, signal } from '@angular/core';
import { isIos, isStandalone } from './platform';

/** Evento não padronizado do Chromium para instalação de PWAs. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type InstallMode = 'installed' | 'prompt' | 'ios-instructions' | 'unsupported';

/**
 * Instalação da PWA:
 * - Chromium (Android/desktop): captura `beforeinstallprompt` e oferece o botão.
 * - iOS/iPadOS: não há prompt; mostramos instruções ("Compartilhar → Adicionar à Tela de Início").
 * - Demais navegadores: informamos que a instalação não é suportada.
 */
@Injectable({ providedIn: 'root' })
export class PwaInstallService {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private readonly canPrompt = signal(false);
  private readonly installed = signal(false);
  private readonly ios = signal(false);

  readonly mode = computed<InstallMode>(() => {
    if (this.installed()) return 'installed';
    if (this.canPrompt()) return 'prompt';
    if (this.ios()) return 'ios-instructions';
    return 'unsupported';
  });

  init(): void {
    if (typeof window === 'undefined') return;
    this.installed.set(isStandalone());
    this.ios.set(isIos());
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.deferredPrompt = event as BeforeInstallPromptEvent;
      this.canPrompt.set(true);
    });
    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.canPrompt.set(false);
      this.installed.set(true);
    });
    window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', (e) => {
      this.installed.set(e.matches || isStandalone());
    });
  }

  /** Abre o diálogo nativo de instalação. Retorna true se o usuário aceitou. */
  async promptInstall(): Promise<boolean> {
    const prompt = this.deferredPrompt;
    if (!prompt) return false;
    await prompt.prompt();
    const choice = await prompt.userChoice;
    this.deferredPrompt = null;
    this.canPrompt.set(false);
    if (choice.outcome === 'accepted') this.installed.set(true);
    return choice.outcome === 'accepted';
  }
}
