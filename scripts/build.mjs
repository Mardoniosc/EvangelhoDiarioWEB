// Build de produção com variáveis públicas do .env (ver .env.example).
// Uso: npm run build   (repassa argumentos extras ao "ng build")
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

if (existsSync('.env')) process.loadEnvFile('.env');

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const vars = {
  ED_GOSPEL_API_URL: process.env.ED_GOSPEL_API_URL ?? '',
  ED_PUSH_API_URL: process.env.ED_PUSH_API_URL ?? '',
  ED_VAPID_PUBLIC_KEY: process.env.ED_VAPID_PUBLIC_KEY ?? '',
  ED_APP_VERSION: pkg.version,
};

for (const [name, value] of Object.entries(vars)) {
  if (/PRIVATE|SECRET/i.test(name))
    throw new Error(`Variável sensível não permitida no frontend: ${name}`);
  if (
    value &&
    name.endsWith('_URL') &&
    !/^https:\/\//.test(value) &&
    !/^http:\/\/localhost/.test(value)
  ) {
    throw new Error(`${name} deve usar HTTPS: ${value}`);
  }
}

const defines = Object.entries(vars).flatMap(([k, v]) => ['--define', `${k}=${JSON.stringify(v)}`]);
// Executa o Angular CLI direto pelo Node (sem shell), preservando as aspas dos valores.
const ngBin = createRequire(import.meta.url).resolve('@angular/cli/bin/ng.js');
const result = spawnSync(process.execPath, [ngBin, 'build', ...defines, ...process.argv.slice(2)], {
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
