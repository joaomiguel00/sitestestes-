// Gera capa de Reels (1080x1920) e post de carrossel (1080x1350) a partir de videos/<slug>/capa.json.
// Uso: node scripts/capa.mjs <slug>
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import { servir } from './servidor.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2] || 'mare-gigante';
const cfg = JSON.parse(fs.readFileSync(path.join(raiz, 'videos', slug, 'capa.json'), 'utf8'));
const saida = path.join(raiz, 'capas', slug); fs.mkdirSync(saida, { recursive: true });
const { servidor, url } = await servir();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

// 1) ilustração: quadro da cena, sem interface
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await pg.goto(`${url}/cenas/player.html?video=${slug}&limpo=1`); await pg.waitForFunction('window.__pronto === true');
await pg.evaluate((i) => window.carregar(i), cfg.quadro.cena); await pg.evaluate((t) => window.quadro(t), cfg.quadro.segundo);
await pg.screenshot({ path: path.join(saida, 'ilustracao.png') }); await pg.close();

// 2) peças
const pecas = [{ nome: 'capa-reels', w: 1080, h: 1920 }, { nome: 'post-carrossel-1', w: 1080, h: 1350, altura: 1350 }];
for (const pc of pecas) {
  const p = await b.newPage({ viewport: { width: pc.w, height: pc.h }, deviceScaleFactor: 1 });
  await p.goto(`${url}/capas/modelo.html`);
  await p.evaluate((d) => window.montar(d), { ...cfg, imagem: `/capas/${slug}/ilustracao.png`, altura: pc.altura });
  await p.screenshot({ path: path.join(saida, `${pc.nome}.png`) }); await p.close();
  console.log('ok', pc.nome);
}
await b.close(); servidor.close();
