/**
 * Regras de agendamento do lembrete diário (funções puras, testáveis).
 */

/** Data (YYYY-MM-DD) e minutos do dia no fuso horário informado. */
export function localParts(now, timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

export function isValidTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format();
    return true;
  } catch {
    return false;
  }
}

/**
 * O lembrete está "vencido" se já passou do horário escolhido no fuso do
 * usuário, dentro de uma janela de tolerância, e ainda não foi enviado hoje.
 * A janela cobre atrasos do agendador sem enviar lembretes muito tardios.
 */
export function isDue(subscription, now, windowMinutes = 30) {
  const { date, minutes } = localParts(now, subscription.timezone);
  if (subscription.lastSentDate === date) return false;
  const target = subscription.hour * 60 + subscription.minute;
  return minutes >= target && minutes < target + windowMinutes;
}

/** Valida e normaliza o corpo enviado pelo aplicativo. Retorna null se inválido. */
export function parseRegistration(body) {
  if (!body || typeof body !== 'object') return null;
  const { subscription, timezone, hour, minute } = body;
  const endpoint = subscription?.endpoint;
  const p256dh = subscription?.keys?.p256dh;
  const auth = subscription?.keys?.auth;
  if (
    typeof endpoint !== 'string' ||
    !/^https:\/\/[^\s]+$/.test(endpoint) ||
    endpoint.length > 2048
  )
    return null;
  if (
    typeof p256dh !== 'string' ||
    typeof auth !== 'string' ||
    p256dh.length > 512 ||
    auth.length > 512
  )
    return null;
  if (typeof timezone !== 'string' || !isValidTimeZone(timezone)) return null;
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return null;
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) return null;
  return { endpoint, keys: { p256dh, auth }, timezone, hour, minute };
}

export function isValidId(id) {
  return typeof id === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(id);
}

/** Payload no formato do Angular Service Worker. */
export function reminderPayload() {
  return JSON.stringify({
    notification: {
      title: 'Está na hora de ler o Evangelho! 🙏',
      body: 'Reserve alguns minutos do seu dia para a Palavra de Deus. O Evangelho de hoje está esperando por você.',
      icon: 'icons/icon-192x192.png', // relativo ao escopo do Service Worker
      badge: 'icons/badge-96x96.png',
      tag: 'evangelho-diario-lembrete',
      lang: 'pt-BR',
      data: {
        url: 'hoje',
        onActionClick: { default: { operation: 'navigateLastFocusedOrOpen', url: 'hoje' } },
      },
    },
  });
}
