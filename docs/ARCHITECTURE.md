# Arquitetura

## Visão geral

PWA em **Angular 22** (standalone, zoneless, Signals, TypeScript estrito), sem backend obrigatório.
Leituras vêm de uma fonte remota substituível e ficam no **IndexedDB** (Dexie) para uso offline.
Histórico, preferências, geração de imagens e lembretes locais funcionam inteiramente no aparelho.

```
┌──────────────────────── Telas (features/*/pages) ────────────────────────┐
│ Início · Leitura por data · Compartilhar · Histórico · Configurações     │
└───────────────┬───────────────────────────────────────────┬─────────────┘
                │ componentes (apresentação, Signals)        │
┌───────────────▼──────────── Serviços de negócio ───────────▼─────────────┐
│ GospelService · ReadingHistoryService (+ history-stats puras)            │
│ GospelImageGenerator (+ text-layout, image-templates) · ImageShareService │
│ ReminderPreferencesService · LocalReminderScheduler · PushSubscription…  │
│ LiturgicalCalendarService · PreferencesService · ThemeService            │
└───────────────┬──────────────────────────────────────────────────────────┘
┌───────────────▼──────────── data-access ─────────────────────────────────┐
│ GospelRepository (cache primeiro, valida a data)                         │
│   ├─ local/repositories/* ── AppDatabase (Dexie / IndexedDB)             │
│   └─ remote/api/GospelDataSource ── LiturgiaDiariaApiDataSource (HTTP)   │
│ bible/BibleDataSource (preparado, desativado)                            │
└──────────────────────────────────────────────────────────────────────────┘
Service Worker: public/sw.js → ngsw-worker.js (cache, atualização, push, cliques)
```

## Estrutura de pastas

```
src/app/
  core/            models, services (relógio, calendário litúrgico, preferências, tema, erros, toasts),
                   guards (data válida, feature flag), interceptors (padrões HTTP)
  shared/          components (ícones, marca, controle de fonte, cor litúrgica), utils (datas, texto)
  features/
    home/          página inicial (Evangelho do dia)
    gospel/        leitura por data, componentes de texto, GospelService, GospelCacheService
    share/         GospelImageGenerator, modelos, formatos, seleção de versículos, compartilhamento
    history/       Meu Histórico, calendário mensal, indicadores (funções puras)
    settings/      configurações, Sobre, Privacidade, Termos
    bible/         consulta livre (desativada por feature flag)
  data-access/     local (Dexie + repositórios), remote (DTO + fonte), bible, gospel.repository.ts
  notifications/   modelos e serviços dos Modos A e B
  pwa/             instalação, atualização, plataforma
  layout/          shell, navegação inferior (celular) e lateral (desktop), banners, toasts
src/environments/  development/produção (valores públicos; produção recebe .env no build)
src/testing/       utilitários de teste (contexto Canvas falso, relógio, banco isolado)
public/            sw.js, manifest, ícones, theme-init.js, _headers/_redirects
e2e/               testes Playwright
server/push-backend/  backend opcional de Web Push
scripts/           build com .env, geração de ícones e de configs de hospedagem, servidor local de teste
```

## Decisões principais

- **Zoneless + Signals + OnPush**: estado local em `signal`/`computed`; dados assíncronos com `resource()`.
- **Regras de negócio fora dos componentes**: cálculo de sequência/calendário (`history-stats.ts`),
  layout de texto (`text-layout.ts`), seleção de versículos (`verse-selection.ts`), calendário litúrgico e
  agendamento são funções/serviços puros e testados.
- **Fonte substituível**: `GOSPEL_DATA_SOURCE` (InjectionToken). Ver `DATA-SOURCE.md`.
- **Nunca mostrar leitura de outro dia**: validação na fonte e no repositório; telas exibem estado de
  indisponibilidade explícito.
- **Lazy loading**: todas as rotas, exceto a inicial (que entra no bundle principal para o Evangelho do dia
  aparecer mais rápido).
- **Tratamento de erros centralizado**: `GlobalErrorHandler` (mensagem discreta ao usuário, sem enviar
  dados a terceiros); erros HTTP normalizados em `AppError`.
- **Sem bibliotecas pesadas de UI**: componentes próprios acessíveis + Tailwind CSS 4 com tokens de tema.
- **Fontes locais** (Inter, Lora, Cormorant Garamond, Playfair Display — SIL OFL, subconjunto latino),
  sem requisições a terceiros e disponíveis offline e no Canvas.

## Banco local (IndexedDB / Dexie)

| Tabela | Chave / índices | Conteúdo |
| --- | --- | --- |
| `gospels` | `id` (`fonte:data`), **único `[readingDate+source]`**, `readingDate`, `downloadedAt` | readingDate, celebration, liturgicalSeason, liturgicalColor, biblicalReference, title, gospelText, alternatives, translation, source, downloadedAt |
| `readingHistory` | `id` = data, **único `readingDate`**, `completedAt` | readingDate, gospelId, biblicalReference, completed, completedAt |
| `preferences` | `id` = `"user"` | notificationEnabled, notificationHour, notificationMinute, pushEnabled, preferredTheme, preferredImageTemplate, preferredImageFormat, imageQuality, imageExportType, fontSize, lineSpacing, installationId |
| `pushSubscriptions` | `id` = installationId, **único `endpoint`** | endpoint, subscriptionKeys, timezone, preferredHour, preferredMinute, createdAt, updatedAt (só Modo B) |
| `notificationLog` | `id` = data | shownAt — evita lembrete local duplicado |

**Migrations:** `AppDatabase` declara `version(1)` (schema inicial) e `version(2)` (nova tabela
`notificationLog` + `upgrade()` que completa novos campos de preferências). Regras: nunca alterar uma
versão publicada; criar `version(n+1)` com `upgrade()` quando houver transformação. Há teste que cria um
banco v1 e verifica a migração para v2 sem perda de dados.

O LocalStorage guarda apenas o tema (`ed-theme`, para aplicar antes do Angular iniciar) e o aviso de
instalação dispensado.

## Gerador de imagens

`GospelImageGenerator` desenha em `HTMLCanvasElement` (mesmo FontFaceSet do documento, garantindo as
fontes locais; `OffscreenCanvas` não foi usado porque o suporte a fontes web nele varia entre navegadores).
Cada um dos 8 modelos define caixa de texto (margens de segurança), tipografia, composição, fundo e
ornamentos próprios. O texto é quebrado em linhas e a fonte é reduzida até caber; se não couber no
tamanho mínimo, o texto **não é desenhado** e a interface pede um trecho menor — o texto bíblico nunca é
cortado nem alterado. Formatos: Feed 1080×1350, Stories 1080×1920, Quadrado 1080×1080 e Livre (1080 de
largura, altura adaptada ao trecho entre 810 e 2400). Exportação PNG ou JPEG.

## Testes

- **Unitários/componentes** (Vitest + jsdom, `npm test`): 128 testes — calendário litúrgico (conferido com
  a fonte), parsing de versículos/referências, datas, fonte de dados (HTTP simulado), repositório (cache,
  offline, nunca outro dia, erros), histórico (Dexie com fake-indexeddb), migração do banco, gerador de
  imagens (contexto Canvas falso), compartilhamento, notificações e Web Push, componentes.
- **E2E** (Playwright, `npm run e2e`): 36 execuções (18 cenários × Pixel 7 e desktop) contra o build de
  produção com Service Worker real e API simulada com dados de teste.
- **Backend** (`npm run push-backend:test`): 6 testes com `node --test`.
