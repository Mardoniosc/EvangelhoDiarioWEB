import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled';

/**
 * Compartilhamento de imagens:
 * 1. Web Share API com arquivos (navigator.canShare + navigator.share), quando suportada;
 * 2. caso contrário, download do arquivo (fallback honesto, com aviso na interface).
 *
 * A Web Share API exige contexto seguro (HTTPS) e um gesto do usuário.
 */
@Injectable({ providedIn: 'root' })
export class ImageShareService {
  private readonly document = inject(DOCUMENT);

  canShareFiles(sample?: File): boolean {
    const nav = this.document.defaultView?.navigator;
    if (!nav || typeof nav.share !== 'function' || typeof nav.canShare !== 'function') return false;
    const file = sample ?? new File([new Uint8Array([0])], 'teste.png', { type: 'image/png' });
    try {
      return nav.canShare({ files: [file] });
    } catch {
      return false;
    }
  }

  async share(blob: Blob, filename: string, title: string, text: string): Promise<ShareOutcome> {
    const file = new File([blob], filename, { type: blob.type || 'image/png' });
    const nav = this.document.defaultView?.navigator;
    if (nav && this.canShareFiles(file)) {
      try {
        await nav.share({ files: [file], title, text });
        return 'shared';
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
        // NotAllowedError (ex.: gesto expirou) ou outro erro: oferecemos o download.
      }
    }
    this.download(blob, filename);
    return 'downloaded';
  }

  download(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const anchor = this.document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    this.document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
