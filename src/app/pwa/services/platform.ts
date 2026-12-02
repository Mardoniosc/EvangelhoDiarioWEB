/** Detecção de plataforma — usada apenas para orientar o usuário (instalação, notificações). */

export function isIos(nav: Navigator = navigator): boolean {
  const ua = nav.userAgent || '';
  const iPadOs = nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1;
  return /iPad|iPhone|iPod/.test(ua) || iPadOs;
}

export function isAndroid(nav: Navigator = navigator): boolean {
  return /Android/i.test(nav.userAgent || '');
}

/** O app está aberto como PWA instalada (janela própria)? */
export function isStandalone(win: Window = window): boolean {
  const iosStandalone = (win.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || win.matchMedia?.('(display-mode: standalone)').matches === true;
}
