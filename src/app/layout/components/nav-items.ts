import { environment } from '../../../environments/environment';
import { IconName } from '../../shared/components/icon/icon.component';

export interface NavItem {
  label: string;
  path: string;
  icon: IconName;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Início', path: '/hoje', icon: 'home' },
  { label: 'Histórico', path: '/historico', icon: 'calendar' },
  ...(environment.features.bible
    ? [{ label: 'Bíblia', path: '/biblia', icon: 'book' as const }]
    : []),
  { label: 'Ajustes', path: '/configuracoes', icon: 'settings' },
];
