# Notificações e lembretes diários

Objetivo: lembrar o usuário de ler o Evangelho no horário escolhido (padrão **07:00**).

- **Título:** Está na hora de ler o Evangelho! 🙏
- **Mensagem:** Reserve alguns minutos do seu dia para a Palavra de Deus. O Evangelho de hoje está esperando por você.
- **Ao tocar:** abre `/hoje` (Evangelho do dia).

## A limitação real das PWAs

Não existe API web universal para “despertar” uma página em horário exato com o navegador fechado.
Por isso o app **não** usa `setInterval`/`setTimeout` como solução de lembrete em segundo plano, **não**
depende de Background Sync/Periodic Background Sync e **não promete** entrega com o app fechado no Modo A.

## Modo A — sem backend (padrão)

`LocalReminderScheduler` (em `src/app/notifications/services`):

- funciona **somente enquanto o app está aberto** (aba em primeiro ou segundo plano, conforme o navegador);
- agenda apenas o próximo disparo enquanto a página existe (no máximo 1 h por vez) e reavalia ao voltar ao
  primeiro plano (`visibilitychange`);
- se o app está visível, mostra um aviso dentro do app; se está em segundo plano, mostra a notificação do
  sistema via Service Worker (`registration.showNotification`);
- não lembra quem **já leu** o Evangelho do dia;
- **no máximo um lembrete por dia**, mesmo com várias abas: a reserva é atômica no IndexedDB
  (`notificationLog`, chave = data; `add` falha se já existir).

## Modo B — Web Push com backend opcional

Fluxo:

1. O usuário ativa o lembrete (gesto do usuário → `Notification.requestPermission()`).
2. O navegador cria a `PushSubscription` com a chave pública **VAPID** (`SwPush.requestSubscription`).
3. O app envia ao backend: `PUT {ED_PUSH_API_URL}subscriptions/{installationId}` com
   `{ subscription: { endpoint, keys }, timezone, hour, minute }`.
4. O backend armazena a inscrição e o horário.
5. Um agendador (a cada minuto) verifica quem está no horário, **no fuso de cada usuário**.
6. O servidor envia a mensagem Web Push (protocolo Web Push + VAPID).
7. O Service Worker (Angular `ngsw`) recebe o *push* e exibe a notificação.
8. Isso funciona com o app fechado **se** navegador, sistema e permissões permitirem.

Quando o Modo B está ativo, o agendador local é desligado para evitar notificações duplicadas.

### Prevenção de duplicidade e manutenção

| Problema | Tratamento |
| --- | --- |
| Inscrição duplicada | `installationId` aleatório (UUID) como chave; `PUT` idempotente; o backend remove outros registros com o mesmo endpoint; no IndexedDB, índice único em `endpoint`. |
| Horário / fuso | Horário e fuso IANA (`Intl…timeZone`) são enviados; ao mudar, o app reenvia (`updateSchedule`/`sync`). |
| Dois envios no mesmo dia | `lastSentDate` (data local do usuário) é gravada **antes** do envio; `isDue` exige que não seja hoje. |
| Atraso do agendador | Janela de tolerância de 30 min; fora dela, o lembrete do dia é pulado. |
| Inscrição expirada | Backend remove ao receber **404/410**; o SW trata `pushsubscriptionchange` (re-inscreve e reenvia); ao abrir, o app compara o endpoint atual com o salvo e re-registra (`PushSubscriptionService.sync`). |
| Inscrições antigas | Ao desativar: `DELETE` no backend + `unsubscribe()` + remoção local. |
| Mensagens acumuladas | `TTL` de 4 h, `topic` e `tag` fixos (o sistema substitui em vez de empilhar). |

### Como ativar o Modo B

1. Backend: `cd server/push-backend && npm install && npm run vapid` → copie as chaves para `.env`
   (modelo em `.env.example`), defina `ALLOWED_ORIGIN` com a URL do app e publique o serviço com HTTPS.
2. App: no `.env` da raiz, preencha `ED_PUSH_API_URL` e `ED_VAPID_PUBLIC_KEY` (**somente a pública**).
3. `npm run hosting:config` (libera a origem do backend no `connect-src` da CSP) e `npm run build`.

O backend de referência (`server/push-backend`) é Node.js sem framework, com armazenamento em arquivo JSON
— adequado para começar. Para escala, troque o `JsonStore` por um banco e rode o agendador como *cron job*
(ex.: Cloud Scheduler, cron do servidor) chamando `runScheduler()`.

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `notifications/services/notification.service.ts` | Suporte, permissão e exibição (prefere o Service Worker). |
| `notifications/services/reminder-preferences.service.ts` | Ativar/desativar, horário (persistido no IndexedDB). |
| `notifications/services/local-reminder-scheduler.service.ts` | Modo A. |
| `notifications/services/push-subscription.service.ts` | Modo B (inscrição, sincronização, cancelamento). |
| `notifications/services/service-worker-notification-handler.service.ts` | Cliques em notificações e avisos do SW. |
| `public/sw.js` | Importa o `ngsw-worker.js` e trata `pushsubscriptionchange`. |
| `server/push-backend/` | Backend opcional (VAPID, agendamento por fuso, limpeza de expiradas). |

## Compatibilidade (estado conhecido em 12/2026)

| Plataforma | Modo A (app aberto) | Modo B (Web Push) |
| --- | --- | --- |
| Chrome Android | Sim | Sim (economia de bateria pode atrasar) |
| Edge Android | Sim | Sim, quando o navegador suporta Push |
| Chrome / Edge desktop | Sim | Sim, com o navegador em execução (pode estar minimizado) |
| Safari iOS/iPadOS 16.4+ | Só com a PWA **adicionada à Tela de Início** | Só com a PWA instalada, aberta pela Tela de Início e com permissão concedida |
| Safari iOS no navegador | Não | Não |
| Firefox | Sim | Sim (desktop/Android) |

## O que foi testado — e o que não foi

**Automatizado:** permissão (concedida/negada), horário padrão 07:00, salvar/alterar horário, desativar,
registro e re-registro da inscrição no backend (HTTP simulado), inscrição expirada, um lembrete por dia,
exibição via Service Worker (unitários); ativação do lembrete no navegador e **entrega de uma mensagem
push ao Service Worker real** com exibição da notificação, via protocolo DevTools do Chromium (E2E);
agendamento por fuso, janela, deduplicação e validação no backend (`node --test`).

**Não validado ainda:** entrega real em segundo plano em **aparelhos físicos** (Android, iPhone) e com
serviços de push reais (FCM, Mozilla autopush, Apple). Passar nos testes automatizados **não** comprova a
entrega com o app fechado. Roteiro sugerido para validação manual:

1. Publicar app + backend em HTTPS; instalar a PWA (no iOS, pela Tela de Início).
2. Ativar o lembrete para daqui a 2–3 minutos; fechar o app.
3. Conferir chegada, horário, texto e que o toque abre o Evangelho do dia.
4. Repetir com o aparelho bloqueado e em economia de bateria; trocar o horário e o fuso; desativar.
