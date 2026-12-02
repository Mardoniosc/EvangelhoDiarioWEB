/**
 * Backend OPCIONAL de Web Push do Evangelho Diário (Modo B).
 *
 * - PUT    /api/subscriptions/:installationId  → cria/atualiza a inscrição e o horário
 * - DELETE /api/subscriptions/:installationId  → remove a inscrição
 * - GET    /api/vapid-public-key               → chave pública VAPID
 * - GET    /api/health                         → verificação de saúde
 *
 * Um agendador verifica a cada minuto quais lembretes estão vencidos no fuso
 * de cada usuário e envia uma notificação Web Push (VAPID). Inscrições
 * expiradas (HTTP 404/410) são removidas automaticamente.
 *
 * Variáveis de ambiente: ver .env.example. A chave PRIVADA VAPID nunca deve
 * ir para o repositório nem para o frontend.
 */
import { createServer } from 'node:http';
import * as webpush from 'web-push';
import { isDue, isValidId, localParts, parseRegistration, reminderPayload } from './schedule.mjs';
import { JsonStore } from './store.mjs';

const {
  PORT = '8787',
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY,
  VAPID_SUBJECT = 'mailto:contato@example.com',
  ALLOWED_ORIGIN = 'http://localhost:4200',
  DATA_FILE = './data/subscriptions.json',
} = process.env;

if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
  console.error('Defina VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY (gere com: npm run vapid).');
  process.exit(1);
}

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
const store = new JsonStore(DATA_FILE);
await store.load();

const allowedOrigins = new Set(
  ALLOWED_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean),
);
const MAX_BODY = 8 * 1024;

function send(res, status, body, origin) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };
  if (origin && allowedOrigins.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
  }
  res.writeHead(status, headers);
  res.end(body === undefined ? '' : JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('payload-too-large'));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('invalid-json'));
      }
    });
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  const origin = req.headers.origin;
  const url = new URL(req.url ?? '/', 'http://localhost');

  if (req.method === 'OPTIONS') {
    if (!origin || !allowedOrigins.has(origin)) return send(res, 403, { error: 'origin' });
    res.writeHead(204, {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'PUT, DELETE, GET',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    });
    return res.end();
  }
  if (origin && !allowedOrigins.has(origin)) return send(res, 403, { error: 'origin' });

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return send(res, 200, { ok: true, subscriptions: store.all().length }, origin);
  }
  if (req.method === 'GET' && url.pathname === '/api/vapid-public-key') {
    return send(res, 200, { publicKey: VAPID_PUBLIC_KEY }, origin);
  }

  const match = /^\/api\/subscriptions\/([^/]+)$/.exec(url.pathname);
  if (match) {
    const id = decodeURIComponent(match[1]);
    if (!isValidId(id)) return send(res, 400, { error: 'id' }, origin);
    if (req.method === 'PUT') {
      try {
        const registration = parseRegistration(await readJson(req));
        if (!registration) return send(res, 422, { error: 'invalid-subscription' }, origin);
        await store.upsert(id, registration);
        return send(res, 200, { ok: true }, origin);
      } catch (error) {
        return send(
          res,
          error.message === 'payload-too-large' ? 413 : 400,
          { error: error.message },
          origin,
        );
      }
    }
    if (req.method === 'DELETE') {
      await store.delete(id);
      return send(res, 200, { ok: true }, origin);
    }
  }
  send(res, 404, { error: 'not-found' }, origin);
});

/** Envia os lembretes vencidos. Exportado para testes manuais. */
export async function runScheduler(now = new Date()) {
  for (const sub of store.all()) {
    if (!isDue(sub, now)) continue;
    const { date } = localParts(now, sub.timezone);
    // Marca antes de enviar: evita envio duplicado se o ciclo se sobrepuser.
    await store.patch(sub.id, { lastSentDate: date });
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: sub.keys },
        reminderPayload(),
        {
          TTL: 60 * 60 * 4, // descarta se não for entregue em 4 horas
          urgency: 'normal',
          topic: 'lembrete-diario', // o serviço de push substitui mensagens pendentes
        },
      );
    } catch (error) {
      if (error.statusCode === 404 || error.statusCode === 410) {
        console.info(`Inscrição expirada removida: ${sub.id}`);
        await store.delete(sub.id);
      } else {
        console.warn(`Falha ao enviar para ${sub.id}:`, error.statusCode ?? error.message);
        await store.patch(sub.id, { lastSentDate: null }); // tenta de novo no próximo ciclo
      }
    }
  }
}

let running = false;
setInterval(async () => {
  if (running) return;
  running = true;
  try {
    await runScheduler();
  } finally {
    running = false;
  }
}, 60_000);

server.listen(Number(PORT), () => {
  console.log(
    `Backend de push do Evangelho Diário em http://localhost:${PORT} (origens: ${[...allowedOrigins].join(', ')})`,
  );
});
