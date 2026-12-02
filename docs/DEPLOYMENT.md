# Publicação

O app é estático (HTML/JS/CSS) e roda em qualquer hospedagem **HTTPS** com suporte a SPA.
Não há backend obrigatório.

## Passo a passo

```bash
npm ci
cp .env.example .env          # opcional: ajuste ED_* (valores públicos)
npm run hosting:config        # gera firebase.json, vercel.json, netlify.toml, public/_headers, public/_redirects
npm run build                 # saída: dist/evangelho-diario/browser
npm run serve:dist            # opcional: confere o build em http://localhost:4300
```

Os cabeçalhos de segurança têm uma única fonte: `deploy/security-headers.json`
(CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`, HSTS).
Ao alterar, rode `npm run hosting:config`. Se ativar o Modo B, o comando adiciona automaticamente a
origem de `ED_PUSH_API_URL` ao `connect-src` da CSP.

Regras de cache aplicadas: `index.html`, `sw.js`, `ngsw-worker.js`, `ngsw.json` e o manifest com
`no-cache` (atualizações chegam rápido); arquivos com hash podem ter cache longo.

## GitHub Pages (publicação automática a cada `git push`)

O workflow [`.github/workflows/deploy-github-pages.yml`](../.github/workflows/deploy-github-pages.yml)
roda a cada push nos branches `main` ou `master` (e manualmente em **Actions → Run workflow**):

1. `npm ci` e testes unitários (`TZ=America/Sao_Paulo`);
2. build de produção com `--base-href /` (domínio próprio: o app fica na raiz);
3. `scripts/prepare-github-pages.mjs`, que:
   - insere a CSP como `<meta http-equiv>` (o Pages não aceita cabeçalhos HTTP próprios);
   - cria `404.html` para as rotas da SPA (ex.: `/historico`) e `.nojekyll`;
   - regenera o `ngsw.json`, porque o hash do `index.html` mudou;
4. publicação com `actions/upload-pages-artifact` e `actions/deploy-pages`.

**Configuração única no GitHub:** *Settings → Pages → Build and deployment → Source:*
**GitHub Actions**; em *Custom domain*, `evangelho.servicosmsc.com.br`; depois que o certificado for emitido,
marque *Enforce HTTPS* (o Service Worker e as notificações exigem HTTPS). No DNS, `evangelho` é um
`CNAME` para `mardoniosc.github.io`. Endereço: <https://evangelho.servicosmsc.com.br>.

Para publicar sem domínio próprio, troque `BASE_HREF` no workflow para `/<nome-do-repositorio>/`.

Variáveis públicas opcionais (Modo B, outra fonte de leituras): *Settings → Secrets and variables →
Actions → Variables* → `ED_GOSPEL_API_URL`, `ED_PUSH_API_URL`, `ED_VAPID_PUBLIC_KEY`.

Testar localmente exatamente o que será publicado:

```bash
npm run build:github-pages    # build com base / + preparação
npm run serve:github-pages    # http://localhost:4301/ (simula o Pages: sem cabeçalhos, 404.html)
```

Limitações do GitHub Pages em relação às outras opções: sem cabeçalhos HTTP próprios (CSP só via
`<meta>`, que ignora `frame-ancestors`; sem `X-Frame-Options`/`Permissions-Policy`), rotas profundas
respondem com status 404 no primeiro acesso sem Service Worker (o conteúdo é exibido normalmente) e
cache controlado pelo GitHub (~10 min). Para remover essas limitações, use um domínio próprio com
Cloudflare na frente ou uma das hospedagens abaixo.

O app funciona em qualquer subcaminho: fontes são empacotadas pelo build (`media/`), o manifest usa
URLs relativas (`./hoje`, `./`) e as notificações usam URLs relativas ao escopo do Service Worker.

## Outras opções avaliadas

| Hospedagem | Prós | Observações | Comando |
| --- | --- | --- | --- |
| **Cloudflare Pages** (recomendada) | CDN global, gratuito generoso, Brotli, `_headers`/`_redirects` | Build: `npm run build`; saída `dist/evangelho-diario/browser`; Node 24 | via painel (Git) ou `npx wrangler pages deploy dist/evangelho-diario/browser` |
| **Firebase Hosting** | Simples, CDN do Google; combina com Cloud Functions/Scheduler para o Modo B | Usa `firebase.json` gerado | `npx firebase-tools deploy --only hosting` |
| **Vercel** | Deploy por Git, previews | Usa `vercel.json` gerado | `npx vercel --prod` |
| **Netlify** | Deploy por Git, previews | Usa `netlify.toml` + `_headers` | `npx netlify-cli deploy --prod --dir dist/evangelho-diario/browser` |

Todas servem HTTPS automaticamente (obrigatório para Service Worker, Web Share API e notificações).

## Ambientes

| Ambiente | Arquivo | Uso |
| --- | --- | --- |
| Development | `src/environments/environment.development.ts` | `npm start` (`ng serve`), SW desligado |
| Production | `src/environments/environment.ts` + `.env` via `scripts/build.mjs` | `npm run build` |

O `.env` (não versionado) aceita apenas valores **públicos**: `ED_GOSPEL_API_URL`, `ED_PUSH_API_URL`,
`ED_VAPID_PUBLIC_KEY`. O script recusa variáveis com `PRIVATE`/`SECRET` e URLs sem HTTPS.
Nenhuma credencial é versionada.

## Backend opcional de Web Push

`server/push-backend` (Node ≥ 22, dependência única `web-push`):

```bash
cd server/push-backend
npm install
npm run vapid                 # gera o par de chaves VAPID
cp .env.example .env          # preencha as chaves, VAPID_SUBJECT e ALLOWED_ORIGIN (URL do app)
npm start                     # http://localhost:8787
```

Publique em qualquer serviço Node com HTTPS e disco persistente para `DATA_FILE` (ex.: Railway, Render,
Fly.io, VM própria) ou adapte o armazenamento para um banco gerenciado. Depois, preencha
`ED_PUSH_API_URL` e `ED_VAPID_PUBLIC_KEY` no `.env` do app, rode `npm run hosting:config` e
`npm run build`. Detalhes em `NOTIFICATIONS.md`.

## Checklist pós-publicação

- [ ] Abrir em HTTPS; conferir o Evangelho do dia e a data.
- [ ] Instalar no Android (Chrome), no iPhone (Safari → Tela de Início) e no desktop (Chrome/Edge).
- [ ] Modo avião: reabrir o app instalado; conferir leitura, histórico e geração de imagens.
- [ ] Compartilhar uma imagem pelo WhatsApp/Instagram (Web Share API) num celular real.
- [ ] Ativar o lembrete e validar o comportamento descrito em `NOTIFICATIONS.md`.
- [ ] Publicar uma nova versão e verificar o aviso “Atualizar agora”, preservando o histórico.
- [ ] Revisar a situação de direitos autorais dos textos (`DATA-SOURCE.md`) antes de divulgar amplamente.
