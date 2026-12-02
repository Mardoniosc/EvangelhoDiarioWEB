import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  isDue,
  isValidId,
  localParts,
  parseRegistration,
  reminderPayload,
} from '../src/schedule.mjs';
import { JsonStore } from '../src/store.mjs';

const sub = { timezone: 'America/Sao_Paulo', hour: 7, minute: 0, lastSentDate: null };

test('calcula data e minutos no fuso do usuário', () => {
  // 10:05 UTC = 07:05 em São Paulo (UTC-3).
  assert.deepEqual(localParts(new Date('2026-12-01T10:05:00Z'), 'America/Sao_Paulo'), {
    date: '2026-12-01',
    minutes: 425,
  });
  // 02:00 UTC de 2/12 ainda é 1/12 em São Paulo.
  assert.equal(
    localParts(new Date('2026-12-02T02:00:00Z'), 'America/Sao_Paulo').date,
    '2026-12-01',
  );
});

test('envia no horário escolhido, uma vez por dia, dentro da janela', () => {
  assert.equal(isDue(sub, new Date('2026-12-01T09:59:00Z')), false); // 06:59
  assert.equal(isDue(sub, new Date('2026-12-01T10:00:00Z')), true); // 07:00
  assert.equal(isDue(sub, new Date('2026-12-01T10:20:00Z')), true); // 07:20 (atraso tolerado)
  assert.equal(isDue(sub, new Date('2026-12-01T10:40:00Z')), false); // 07:40 (fora da janela)
  assert.equal(
    isDue({ ...sub, lastSentDate: '2026-12-01' }, new Date('2026-12-01T10:01:00Z')),
    false,
  ); // já enviado
  assert.equal(
    isDue({ ...sub, lastSentDate: '2026-11-30' }, new Date('2026-12-01T10:01:00Z')),
    true,
  );
});

test('respeita fusos diferentes', () => {
  const manaus = { ...sub, timezone: 'America/Manaus' }; // UTC-4
  assert.equal(isDue(manaus, new Date('2026-12-01T10:00:00Z')), false); // 06:00 em Manaus
  assert.equal(isDue(manaus, new Date('2026-12-01T11:00:00Z')), true);
});

test('valida o corpo de registro', () => {
  const valid = {
    subscription: {
      endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
      keys: { p256dh: 'p', auth: 'a' },
    },
    timezone: 'America/Sao_Paulo',
    hour: 7,
    minute: 0,
  };
  assert.ok(parseRegistration(valid));
  assert.equal(parseRegistration({ ...valid, timezone: 'Lua/Base' }), null);
  assert.equal(parseRegistration({ ...valid, hour: 24 }), null);
  assert.equal(
    parseRegistration({
      ...valid,
      subscription: { ...valid.subscription, endpoint: 'http://inseguro' },
    }),
    null,
  );
  assert.equal(isValidId('4f1c2b9e-0000-4000-8000-123456789abc'), true);
  assert.equal(isValidId('../etc'), false);
});

test('payload no formato do Angular Service Worker', () => {
  const payload = JSON.parse(reminderPayload());
  assert.equal(payload.notification.title, 'Está na hora de ler o Evangelho! 🙏');
  assert.equal(payload.notification.data.onActionClick.default.url, '/hoje');
});

test('armazenamento evita duplicidade por endpoint e reinicia envio ao mudar horário', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ed-push-'));
  const file = join(dir, 'subs.json');
  const store = new JsonStore(file);
  const reg = {
    endpoint: 'https://push/1',
    keys: { p256dh: 'p', auth: 'a' },
    timezone: 'America/Sao_Paulo',
    hour: 7,
    minute: 0,
  };
  await store.upsert('instalacao-antiga-1', reg);
  await store.upsert('instalacao-nova-02', reg); // mesmo endpoint, outro id
  assert.deepEqual(
    store.all().map((s) => s.id),
    ['instalacao-nova-02'],
  );
  await store.patch('instalacao-nova-02', { lastSentDate: '2026-12-01' });
  await store.upsert('instalacao-nova-02', { ...reg, hour: 8 });
  assert.equal(store.get('instalacao-nova-02').lastSentDate, null);
  const reloaded = new JsonStore(file);
  await reloaded.load();
  assert.equal(reloaded.all().length, 1);
  assert.ok(JSON.parse(await readFile(file, 'utf8'))['instalacao-nova-02']);
});
