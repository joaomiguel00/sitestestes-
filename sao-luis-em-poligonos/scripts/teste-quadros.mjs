// Gera quadros de teste em tamanho real: node scripts/teste-quadros.mjs <slug> [cena:segundo ...]
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import { servir } from './servidor.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2] || 'mare-gigante';
const pedidos = process.argv.slice(3).map(s => s.split(':').map(Number));
const saida = path.join(raiz, 'videos', slug, 'testes'); fs.mkdirSync(saida, { recursive: true });
const { servidor, url } = await servir();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
pg.on('console', m => console.log('[pg]', m.text())); pg.on('pageerror', e => console.log('[erro]', e.message));
await pg.goto(`${url}/cenas/player.html?video=${slug}`); await pg.waitForFunction('window.__pronto === true', null, { timeout: 30000 });
for (const [cena, seg] of pedidos) {
  const t0 = Date.now(); await pg.evaluate((i) => window.carregar(i), cena);
  await pg.evaluate((t) => window.quadro(t), seg);
  const f = path.join(saida, `c${cena}_${seg}.png`); await pg.screenshot({ path: f });
  console.log(f, Date.now() - t0, 'ms');
}
await b.close(); servidor.close();
