export type AppErrorKind = 'offline' | 'timeout' | 'http' | 'invalid-data' | 'unknown';

/** Erro normalizado da aplicação, independente da origem (HTTP, validação, etc.). */
export class AppError extends Error {
  constructor(
    readonly kind: AppErrorKind,
    message: string,
    readonly status?: number,
    override readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static is(value: unknown): value is AppError {
    return value instanceof AppError;
  }
}
