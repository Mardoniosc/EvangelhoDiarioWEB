# PWA — instalação, cache e funcionamento offline

## Manifest (`public/manifest.webmanifest`)

`name` “Evangelho Diário”, `short_name` “Evangelho”, `display: standalone`, `start_url: /hoje`, `scope: /`,
`orientation: portrait-primary`, `theme_color` e `background_color`, `lang: pt-BR`, atalhos (Hoje,
Histórico) e ícones `any` (72–512 px) e `maskable` (192 e 512 px, com zona segura). Também: `favicon.ico`,
`icons/favicon.svg` e `apple-touch-icon.png` (180 px). Os ícones são gerados por
`npm run icons` (`scripts/generate-icons.mjs`, a partir de SVG).

## Service Worker

`public/sw.js` importa o **Angular Service Worker** (`ngsw-worker.js`) e acrescenta o tratamento de
`pushsubscriptionchange`. É registrado por `provideServiceWorker('sw.js')` (somente em produção).

Logo na abertura, o app chama `SwUpdate.checkForUpdate()`, o que faz o ngsw inicializar e guardar o app
imediatamente — sem isso, ele só inicializaria na primeira requisição interceptada e o app poderia não
abrir offline se a conexão caísse logo após o primeiro acesso (problema encontrado e corrigido nos testes E2E).

## Estratégias de cache (`ngsw-config.json`)

| Recurso | Estratégia |
| --- | --- |
| App shell (`index.html`, JS, CSS, manifest, theme-init) | **Cache first** — `prefetch`, atualizado por versão (hash) |
| Fontes locais (`/fonts/*.woff2`) | Cache first — `prefetch` (necessárias offline e no Canvas) |
| Ícones essenciais | Cache first — `prefetch` |
| Demais imagens/arquivos estáticos | Cache first — `lazy`, atualização controlada (`updateMode: prefetch`) |
| API de leituras | **Network first** (`freshness`, timeout 10 s, máx. 30 dias) como reserva |
| Leituras bíblicas | **IndexedDB** é a fonte offline (cache primeiro no `GospelRepository`) |
| Imagens geradas | Geradas localmente, sem rede |

Navegações usam `navigationRequestStrategy: performance` (serve o `index.html` em cache).

## Offline

- Após o primeiro acesso, o app abre sem internet (testado em E2E: recarregar offline e reabrir em nova aba).
- Ao abrir com internet, as leituras de hoje + 6 dias são baixadas (`?periodo=7`).
- Leituras abertas ou baixadas ficam disponíveis; antigas (> 120 dias e não lidas) são removidas.
- Sem internet e sem cache para a data: mensagem clara + dia litúrgico calculado localmente.
  **Nunca** uma leitura de outro dia.
- No **primeiro acesso já offline**, nada pode funcionar (o app ainda não foi baixado) — limitação inerente
  à web. O app não promete leituras que nunca foram baixadas.

## Instalação

`PwaInstallService`:

- **Chrome/Edge (Android e desktop):** captura `beforeinstallprompt` e mostra o botão “Instalar”
  (cartão na tela inicial, dispensável, e em Configurações).
- **iOS/iPadOS:** não há prompt; são mostradas instruções (Compartilhar → Adicionar à Tela de Início).
- **Já instalado:** detecta `display-mode: standalone` / `navigator.standalone` e o evento `appinstalled`.
- **Sem suporte:** Configurações informa quais navegadores permitem instalar.

## Atualizações

`PwaUpdateService`: a nova versão é baixada em segundo plano (`VERSION_READY`) e um aviso oferece
“Atualizar agora”; só então `activateUpdate()` + recarregamento. Também verifica atualizações ao voltar ao
primeiro plano (sem timers) e trata estado irrecuperável (`unrecoverable`). Histórico e preferências estão
no IndexedDB, que não é afetado pela troca de versão; mudanças de schema usam migrations do Dexie.

## Validação

- E2E: manifest e ícones, registro do SW, cache, offline, reabertura offline, push recebido pelo SW, CSP.
- Lighthouse 12 (build de produção servido com compressão; ver README): Desktop — Performance 96,
  Acessibilidade 100, Boas práticas 100, SEO 100. Mobile (simulação de 4G lento + CPU 4×) — Performance
  ~70, Acessibilidade 100, Boas práticas 100, SEO 100. O LCP móvel (~3,7 s) é dominado pela latência da API
  externa no primeiro acesso; acessos seguintes usam o cache local.
- O Lighthouse 12 não tem mais a categoria “PWA”; a instalabilidade foi verificada pelos testes acima.
