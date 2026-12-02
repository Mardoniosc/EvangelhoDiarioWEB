// Gera as configurações de hospedagem (Firebase, Vercel, Netlify, Cloudflare Pages)
// a partir de deploy/security-headers.json — fonte única dos cabeçalhos de segurança.
// Se ED_PUSH_API_URL estiver no .env, sua origem é liberada no connect-src da CSP.
// Uso: npm run hosting:config
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');
const headers = JSON.parse(readFileSync('deploy/security-headers.json', 'utf8'));

const extraOrigins = [process.env.ED_PUSH_API_URL, process.env.ED_GOSPEL_API_URL]
  .filter(Boolean)
  .map((url) => new URL(url).origin)
  .filter((origin) => !headers['Content-Security-Policy'].includes(origin));
if (extraOrigins.length) {
  headers['Content-Security-Policy'] = headers['Content-Security-Policy'].replace(
    "connect-src 'self'",
    `connect-src 'self' ${extraOrigins.join(' ')}`,
  );
}

const OUT = 'dist/evangelho-diario/browser';
const noCache = 'no-cache';
const immutable = 'public, max-age=31536000, immutable';
const cacheRules = [
  { source: '/index.html', value: noCache },
  { source: '/sw.js', value: noCache },
  { source: '/ngsw-worker.js', value: noCache },
  { source: '/ngsw.json', value: noCache },
  { source: '/manifest.webmanifest', value: noCache },
];
const list = Object.entries(headers).map(([key, value]) => ({ key, value }));

// Firebase Hosting
writeFileSync(
  'firebase.json',
  JSON.stringify(
    {
      hosting: {
        public: OUT,
        ignore: ['firebase.json', '**/.*'],
        cleanUrls: false,
        rewrites: [{ source: '**', destination: '/index.html' }],
        headers: [
          { source: '**', headers: list },
          ...cacheRules.map((r) => ({
            source: r.source,
            headers: [{ key: 'Cache-Control', value: r.value }],
          })),
          { source: '**/*-*.@(js|css)', headers: [{ key: 'Cache-Control', value: immutable }] },
          {
            source: '/fonts/**',
            headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000' }],
          },
        ],
      },
    },
    null,
    2,
  ) + '\n',
);

// Vercel
writeFileSync(
  'vercel.json',
  JSON.stringify(
    {
      $schema: 'https://openapi.vercel.sh/vercel.json',
      buildCommand: 'npm run build',
      outputDirectory: OUT,
      rewrites: [{ source: '/((?!.*\\.).*)', destination: '/index.html' }],
      headers: [
        { source: '/(.*)', headers: list },
        ...cacheRules.map((r) => ({
          source: r.source,
          headers: [{ key: 'Cache-Control', value: r.value }],
        })),
        {
          source: '/(.*)-([A-Za-z0-9_-]{8}).(js|css)',
          headers: [{ key: 'Cache-Control', value: immutable }],
        },
      ],
    },
    null,
    2,
  ) + '\n',
);

// Netlify (netlify.toml) e Cloudflare Pages/Netlify (_headers, _redirects em public/)
const toml = [
  '# Gerado por scripts/generate-hosting-config.mjs — não edite à mão.',
  '[build]',
  '  command = "npm run build"',
  `  publish = "${OUT}"`,
  '',
  '[build.environment]',
  '  NODE_VERSION = "24"',
  '',
  '[[redirects]]',
  '  from = "/*"',
  '  to = "/index.html"',
  '  status = 200',
  '',
].join('\n');
writeFileSync('netlify.toml', toml);

const headerLines = ['# Gerado por scripts/generate-hosting-config.mjs — não edite à mão.', '/*'];
for (const [key, value] of Object.entries(headers)) headerLines.push(`  ${key}: ${value}`);
for (const r of cacheRules) headerLines.push(r.source, `  Cache-Control: ${r.value}`);
// Arquivos com hash usam o cache padrão da plataforma (revalidação por ETag).
writeFileSync('public/_headers', headerLines.join('\n') + '\n');
writeFileSync('public/_redirects', '/*  /index.html  200\n');

console.log(
  'Configurações geradas: firebase.json, vercel.json, netlify.toml, public/_headers, public/_redirects',
);
if (extraOrigins.length)
  console.log('Origens adicionadas ao connect-src:', extraOrigins.join(', '));
