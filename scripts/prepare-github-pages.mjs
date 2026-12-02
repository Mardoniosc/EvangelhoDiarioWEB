// Ajusta o build de produção para o GitHub Pages.
// Uso: node scripts/prepare-github-pages.mjs --base-href /nome-do-repositorio/
//
// O GitHub Pages não permite cabeçalhos HTTP próprios nem reescrita de rotas, então:
//  1. a Content Security Policy entra como <meta http-equiv> no index.html;
//  2. o index.html é copiado para 404.html (rotas da SPA, ex.: /repo/historico);
//  3. cria .nojekyll (publica os arquivos como estão);
//  4. regenera o ngsw.json, pois o hash do index.html mudou.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const DIST = 'dist/evangelho-diario/browser';
const argIndex = process.argv.indexOf('--base-href');
const baseHref = argIndex > -1 ? process.argv[argIndex + 1] : '/';
if (!/^\/([A-Za-z0-9._-]+\/)*$/.test(baseHref)) {
  throw new Error(`--base-href inválido: ${baseHref} (ex.: /evangelho-diario/)`);
}
if (!existsSync(join(DIST, 'index.html'))) {
  throw new Error('Build não encontrado. Rode antes: npm run build -- --base-href ' + baseHref);
}
if (existsSync('.env')) process.loadEnvFile('.env');

// 1. CSP via meta. "frame-ancestors" é ignorado em <meta>, por isso é removido.
const headers = JSON.parse(readFileSync('deploy/security-headers.json', 'utf8'));
let csp = headers['Content-Security-Policy']
  .split(';')
  .map((d) => d.trim())
  .filter((d) => d && !d.startsWith('frame-ancestors'))
  .join('; ');
const extraOrigins = [process.env.ED_PUSH_API_URL, process.env.ED_GOSPEL_API_URL]
  .filter(Boolean)
  .map((url) => new URL(url).origin)
  .filter((origin) => !csp.includes(origin));
if (extraOrigins.length) {
  csp = csp.replace("connect-src 'self'", `connect-src 'self' ${extraOrigins.join(' ')}`);
}

const indexPath = join(DIST, 'index.html');
let html = readFileSync(indexPath, 'utf8');
if (!html.includes('http-equiv="Content-Security-Policy"')) {
  const meta =
    `<meta http-equiv="Content-Security-Policy" content="${csp}">` +
    `<meta name="referrer" content="${headers['Referrer-Policy'] ?? 'strict-origin-when-cross-origin'}">`;
  const charset = /<meta charset="utf-8"\s*\/?>/i;
  if (!charset.test(html)) throw new Error('index.html sem <meta charset="utf-8">');
  html = html.replace(charset, (m) => `${m}${meta}`);
  writeFileSync(indexPath, html);
}
if (!html.includes(`<base href="${baseHref}"`)) {
  throw new Error(
    `index.html não usa <base href="${baseHref}">. Gere o build com --base-href ${baseHref}`,
  );
}

// 2 e 3. Fallback da SPA e .nojekyll.
copyFileSync(indexPath, join(DIST, '404.html'));
writeFileSync(join(DIST, '.nojekyll'), '');
// Arquivos de outras hospedagens não se aplicam ao GitHub Pages.
for (const file of ['_headers', '_redirects']) rmSync(join(DIST, file), { force: true });

// 4. Regenera o manifesto do Angular Service Worker com o novo hash do index.html.
// O CLI não está nos "exports" do pacote: localiza pelo diretório do pacote.
const swPackageDir = dirname(
  createRequire(import.meta.url).resolve('@angular/service-worker', { paths: [process.cwd()] }),
);
const ngswConfig = [
  join(swPackageDir, 'ngsw-config.js'),
  join(swPackageDir, '..', 'ngsw-config.js'),
].find((p) => existsSync(p));
if (!ngswConfig) throw new Error('ngsw-config.js não encontrado em @angular/service-worker');
const result = spawnSync(process.execPath, [ngswConfig, DIST, 'ngsw-config.json', baseHref], {
  stdio: 'inherit',
});
if (result.status !== 0) process.exit(result.status ?? 1);

console.log(`Build pronto para o GitHub Pages (base ${baseHref}) em ${DIST}`);
