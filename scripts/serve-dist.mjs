// Servidor estático mínimo para validar o build de produção localmente
// (Service Worker, modo offline, CSP e fallback de rotas SPA).
// Uso: node scripts/serve-dist.mjs [--port 4300] [--github-pages /repositorio/]
//   --github-pages simula o GitHub Pages: app em subcaminho, sem cabeçalhos
//   HTTP próprios e rotas desconhecidas respondidas com 404.html (status 404).
// Não é usado em produção — veja docs/DEPLOYMENT.md.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { brotliCompressSync, constants as zlib, gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist', 'evangelho-diario', 'browser');
const portArg = process.argv.indexOf('--port');
const port = Number(process.env.PORT || (portArg > -1 ? process.argv[portArg + 1] : 4300));
const securityHeaders = JSON.parse(
  await readFile(join(root, 'deploy', 'security-headers.json'), 'utf8'),
);
// HSTS não se aplica a http://localhost.
delete securityHeaders['Strict-Transport-Security'];
const ghIndex = process.argv.indexOf('--github-pages');
const ghBase = ghIndex > -1 ? process.argv[ghIndex + 1] : null;
if (ghBase) {
  for (const key of Object.keys(securityHeaders)) delete securityHeaders[key];
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

/** Respostas comprimidas em memória (chave: arquivo + data de modificação + codificação). */
const compressed = new Map();
function compress(file, mtime, body, encoding) {
  const key = `${file}:${mtime}:${encoding}`;
  let result = compressed.get(key);
  if (!result) {
    result =
      encoding === 'br'
        ? brotliCompressSync(body, { params: { [zlib.BROTLI_PARAM_QUALITY]: 9 } })
        : gzipSync(body, { level: 9 });
    compressed.set(key, result);
  }
  return result;
}

async function tryFile(path) {
  try {
    const info = await stat(path);
    return info.isFile() ? path : null;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${port}`);
  let pathname = decodeURIComponent(url.pathname);
  let status = 200;
  if (ghBase) {
    if (!pathname.startsWith(ghBase)) {
      res.writeHead(404).end('Not found');
      return;
    }
    pathname = '/' + pathname.slice(ghBase.length);
  }
  const requested = normalize(join(dist, pathname));
  if (!requested.startsWith(dist)) {
    res.writeHead(403).end();
    return;
  }
  let file = await tryFile(requested);
  if (!file && pathname.endsWith('/')) file = await tryFile(join(requested, 'index.html'));
  if (!file && ghBase) {
    // Comportamento do GitHub Pages: qualquer caminho inexistente recebe o 404.html.
    file = await tryFile(join(dist, '404.html'));
    status = 404;
  }
  // Rotas da SPA (sem extensão) caem no index.html.
  if (!file && !extname(pathname)) file = join(dist, 'index.html');
  if (!file) {
    res.writeHead(404, securityHeaders).end('Not found');
    return;
  }
  const ext = extname(file);
  const headers = { ...securityHeaders, 'Content-Type': TYPES[ext] ?? 'application/octet-stream' };
  // Arquivos com hash podem ficar em cache longo; index, manifest e SW nunca.
  headers['Cache-Control'] = /-[A-Za-z0-9_-]{8}\.(js|css)$/.test(file)
    ? 'public, max-age=31536000, immutable'
    : 'no-cache';
  let body = await readFile(file);
  // Compressão como nas hospedagens reais (Brotli ou gzip) para textos.
  const accept = String(req.headers['accept-encoding'] ?? '');
  if (['.html', '.js', '.css', '.json', '.webmanifest', '.svg', '.txt'].includes(ext)) {
    headers['Vary'] = 'Accept-Encoding';
    const mtime = (await stat(file)).mtimeMs;
    if (accept.includes('br')) {
      body = compress(file, mtime, body, 'br');
      headers['Content-Encoding'] = 'br';
    } else if (accept.includes('gzip')) {
      body = compress(file, mtime, body, 'gzip');
      headers['Content-Encoding'] = 'gzip';
    }
  }
  res.writeHead(status, headers);
  res.end(body);
}).listen(port, () => {
  console.log(`Evangelho Diário (produção) em http://localhost:${port}${ghBase ?? '/'}`);
});
