import { Injectable, signal } from '@angular/core';

export type ToastKind = 'info' | 'success' | 'error';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  action?: { label: string; run: () => void };
}

/** Mensagens breves exibidas na parte inferior da tela (anunciadas a leitores de tela). */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly state = signal<Toast[]>([]);
  readonly toasts = this.state.asReadonly();

  show(
    message: string,
    kind: ToastKind = 'info',
    options: { durationMs?: number; action?: Toast['action'] } = {},
  ): number {
    const id = this.nextId++;
    this.state.update((list) => [...list.slice(-2), { id, kind, message, action: options.action }]);
    const duration = options.durationMs ?? (kind === 'error' ? 6000 : 3500);
    if (duration > 0) {
      setTimeout(() => this.dismiss(id), duration);
    }
    return id;
  }

  success(message: string): number {
    return this.show(message, 'success');
  }

  error(message: string): number {
    return this.show(message, 'error');
  }

  dismiss(id: number): void {
    this.state.update((list) => list.filter((t) => t.id !== id));
  }
}
