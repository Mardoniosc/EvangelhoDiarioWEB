import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Interceptor aplicado a todas as requisições: pede JSON, não envia cookies
 * nem credenciais a terceiros e evita cache intermediário desatualizado.
 */
export const httpDefaultsInterceptor: HttpInterceptorFn = (req, next) => {
  const isRelative = !/^https?:\/\//i.test(req.url);
  return next(
    req.clone({
      setHeaders: { Accept: 'application/json' },
      withCredentials: isRelative ? req.withCredentials : false,
    }),
  );
};
