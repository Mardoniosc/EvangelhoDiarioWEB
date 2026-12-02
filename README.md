# Evangelho Diário

PWA para ler **o Evangelho do dia** segundo a liturgia católica no Brasil, acompanhar o **histórico de
leitura**, criar **imagens** com trechos para compartilhar e receber **lembretes** diários. Funciona
offline, não exige cadastro e guarda os dados apenas no aparelho. Instalável no Android, iOS e desktop.

## Funcionalidades

- **Evangelho do dia**: saudação, data, dia da semana, celebração, tempo e cor litúrgica, referência,
  texto integral com versículos, tradução identificada, ajuste de fonte e espaçamento, opções alternativas
  de Evangelho, navegação para dias anteriores/seguintes.
- **Marcar como lido** (e desmarcar), sem duplicidade por data.
- **Meu Histórico**: total, dias consecutivos, maior sequência, leituras e % de dias lidos no mês,
  calendário mensal (lida / pendente / futura / sem leitura offline) com acesso à leitura de cada dia.
- **Compartilhar**: 8 modelos visuais distintos, 4 formatos (Feed 1080×1350, Stories 1080×1920,
  Quadrado 1080×1080, Livre), seleção de trecho, prévia imediata, Web Share API com arquivo e
  download como alternativa. Gerado localmente com Canvas (offline).
- **Lembrete diário** (padrão 07:00): Modo A local e Modo B com Web Push via backend opcional.
- **Configurações**: lembrete, tema claro/escuro/sistema, leitura, compartilhamento, sobre, privacidade, termos.
- **PWA**: instalação (com orientação para iOS), offline, atualização segura com aviso.

## Tecnologias

Angular 22 (standalone, zoneless, Signals, Router, Reactive Forms, Service Worker) · TypeScript 6 (strict)
· Tailwind CSS 4 · Dexie 4 (IndexedDB) · Canvas API · Web Share API · Notification/Push API · Vitest 5 ·
Playwright · Node.js (backend opcional com `web-push`). Fontes locais: Inter, Lora, Cormorant Garamond,
Playfair Display (SIL OFL).

## Requisitos

- Node.js 22.22+, 24.15+ ou 26+ (testado com Node 26.13) e npm 11.
- Para E2E: `npm run e2e:install` (baixa o Chromium do Playwright).

## Instalação e execução

```bash
npm install
npm start               # desenvolvimento em http://localhost:4200 (Service Worker desligado)
npm run build           # produção em dist/evangelho-diario/browser (lê .env, se existir)
npm run serve:dist      # serve o build em http://localhost:4300 com os cabeçalhos de produção
```

## Configuração

Copie `.env.example` para `.env` (apenas valores públicos):

| Variável | Padrão | Uso |
| --- | --- | --- |
| `ED_GOSPEL_API_URL` | `https://liturgia.up.railway.app/v2/` | Fonte das leituras |
| `ED_PUSH_API_URL` | vazio | Backend de Web Push (Modo B) |
| `ED_VAPID_PUBLIC_KEY` | vazio | Chave pública VAPID (Modo B) |

## Testes

```bash
npm test                    # 128 testes unitários e de componentes (Vitest)
npm run e2e                 # build + 36 execuções E2E (Playwright: Pixel 7 e desktop)
npm run push-backend:test   # 6 testes do backend opcional (node --test)
E2E_LIVE=1 npx playwright test e2e/live-source.spec.ts   # confere a fonte real (rede externa)
```

Os E2E rodam contra o **build de produção**, com Service Worker real e a API simulada com dados de
teste (marcados “[TESTE]”), cobrindo: abrir o app, consultar o Evangelho, navegar entre dias, marcar e
desmarcar leitura, histórico e sequência, gerar imagens em todos os modelos nos três formatos fixos, baixar PNG e validar
dimensões, Web Share API, aviso de trecho longo, tema e fonte, lembrete (permissão, 07:00, troca de
horário), manifest e ícones, funcionamento offline e reabertura offline, push recebido pelo Service Worker
e CSP sem violações.

**Resultados do Lighthouse 12** (build de produção com compressão):

| | Performance | Acessibilidade | Boas práticas | SEO |
| --- | --- | --- | --- | --- |
| Desktop | 96 | 100 | 100 | 100 |
| Mobile (4G lento + CPU 4×) | ~70 | 100 | 100 | 100 |

No mobile, o LCP (~3,7 s) depende da latência da API externa no primeiro acesso; acessos seguintes leem
do cache local.

## Deploy

**GitHub Pages com publicação automática:** a cada `git push` no branch principal, o workflow
`.github/workflows/deploy-github-pages.yml` testa, gera o build e publica em
<https://evangelho.servicosmsc.com.br>. Configure uma única vez *Settings → Pages → Source: GitHub
Actions*. Para conferir localmente: `npm run build:github-pages && npm run serve:github-pages`.

Também há configurações para Cloudflare Pages, Firebase Hosting, Vercel e Netlify (`npm run
hosting:config`). Passo a passo em [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Funcionamento offline e cache

Após o primeiro acesso o app abre sem internet; as leituras dos próximos 7 dias são baixadas
automaticamente e as já abertas ficam no IndexedDB. Histórico e imagens funcionam offline. Uma leitura
nunca baixada não é inventada nem substituída por outra data. App shell e fontes: cache first; API:
network first como reserva; leituras: IndexedDB. Detalhes em [docs/PWA.md](docs/PWA.md).

## Fonte das leituras e direitos autorais

As leituras vêm da **API Liturgia Diária** (projeto aberto), que segue o calendário litúrgico da CNBB. Os
textos pertencem aos seus detentores (Lecionário/tradução da **CNBB**) e **a API não concede licença sobre
eles**. O app não embute leituras (só duas citações curtas na interface): busca, guarda no aparelho e reproduz sem alterações, identificando
a fonte. **Antes de divulgar amplamente ou de qualquer uso comercial, obtenha autorização da CNBB ou troque
a fonte** (a arquitetura permite isso sem mexer nas telas). A base `biblia-db` (Matos Soares) foi avaliada,
mas **não foi incluída**: não tem licença e a tradução só deve entrar em domínio público em 2028.
Veja [docs/DATA-SOURCE.md](docs/DATA-SOURCE.md).

## Notificações e limitações dos navegadores

- **Modo A (padrão, sem servidor):** lembretes apenas com o app aberto. Nenhuma API web garante alarmes
  com o navegador fechado, e o app não promete isso.
- **Modo B (opcional):** Web Push com o backend em `server/push-backend` (VAPID, fuso de cada usuário,
  sem duplicidade, limpeza de inscrições expiradas).
- **iOS:** notificações só com a PWA adicionada à Tela de Início (iOS 16.4+).
- **Android:** a economia de bateria pode atrasar as notificações.
- **A entrega em segundo plano ainda não foi validada em aparelhos reais.** Há um roteiro em
  [docs/NOTIFICATIONS.md](docs/NOTIFICATIONS.md).
- Os E2E rodaram apenas no Chromium. Safari/WebKit e Firefox ainda precisam de validação manual.

## Estrutura do projeto

```
src/app/{core, shared, features/{home,gospel,share,history,settings,bible}, data-access, notifications, pwa, layout}
public/          sw.js, manifest, ícones, theme-init.js, _headers, _redirects
e2e/             testes Playwright
server/push-backend/  backend opcional de Web Push
scripts/         build, ícones, configs de hospedagem, servidor local
deploy/          cabeçalhos de segurança (fonte única)
docs/            ARCHITECTURE, DATA-SOURCE, PWA, NOTIFICATIONS, DEPLOYMENT, PRIVACY
```

Arquitetura detalhada em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Privacidade e segurança em
[docs/PRIVACY.md](docs/PRIVACY.md).
