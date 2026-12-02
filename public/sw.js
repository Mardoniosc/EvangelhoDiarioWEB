/*
 * Service Worker do Evangelho Diário.
 *
 * Carrega o Angular Service Worker (ngsw-worker.js), responsável por:
 *  - cache do app shell e dos arquivos estáticos (ngsw-config.json);
 *  - atualizações de versão;
 *  - recebimento de mensagens Web Push (payload { notification: {...} });
 *  - clique em notificações (data.onActionClick → abre /hoje).
 *
 * Aqui acrescentamos apenas o tratamento de `pushsubscriptionchange`
 * (inscrição expirada/renovada pelo navegador), usado no Modo B.
 */
importScripts('./ngsw-worker.js');

const CONFIG_CACHE = 'ed-sw-config';
const CONFIG_URL = '/__ed-push-config';

async function readPushConfig() {
  const cache = await caches.open(CONFIG_CACHE);
  const response = await cache.match(CONFIG_URL);
  return response ? response.json() : null;
}

async function savePushConfig(config) {
  const cache = await caches.open(CONFIG_CACHE);
  await cache.put(
    CONFIG_URL,
    new Response(JSON.stringify(config), { headers: { 'Content-Type': 'application/json' } }),
  );
}

function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

function isValidConfig(config) {
  return (
    config &&
    config.type === 'ED_PUSH_CONFIG' &&
    typeof config.apiUrl === 'string' &&
    /^https?:\/\//.test(config.apiUrl) &&
    typeof config.installationId === 'string' &&
    typeof config.vapidPublicKey === 'string'
  );
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (isValidConfig(data)) {
    event.waitUntil(savePushConfig(data));
  }
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      const config = await readPushConfig();
      if (!isValidConfig(config)) return;
      let subscription = event.newSubscription;
      if (!subscription) {
        subscription = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(config.vapidPublicKey),
        });
      }
      const json = subscription.toJSON();
      const base = config.apiUrl.endsWith('/') ? config.apiUrl : config.apiUrl + '/';
      await fetch(base + 'subscriptions/' + encodeURIComponent(config.installationId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: { endpoint: json.endpoint, keys: json.keys },
          timezone: config.timezone,
          hour: config.hour,
          minute: config.minute,
        }),
      });
      // Avisa as abas abertas para atualizarem o registro local.
      const clientList = await self.clients.matchAll({ type: 'window' });
      for (const client of clientList) {
        client.postMessage({ type: 'ED_PUSH_SUBSCRIPTION_CHANGED' });
      }
    })().catch((error) => console.warn('[sw] pushsubscriptionchange falhou', error)),
  );
});
