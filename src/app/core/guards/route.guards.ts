import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { GospelService } from '../../features/gospel/services/gospel.service';

/** Aceita apenas datas YYYY-MM-DD dentro do intervalo navegável; caso contrário, volta para hoje. */
export const validReadingDateGuard: CanActivateFn = (route) => {
  const date = route.paramMap.get('date') ?? '';
  const gospel = inject(GospelService);
  if (gospel.isNavigableDate(date)) return true;
  return inject(Router).createUrlTree(['/hoje']);
};

/** Ativa uma rota somente se a funcionalidade estiver habilitada no ambiente. */
export function featureEnabledGuard(feature: keyof typeof environment.features): CanMatchFn {
  return () => environment.features[feature] === true || inject(Router).createUrlTree(['/hoje']);
}
