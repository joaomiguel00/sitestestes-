// Renderiza um vídeo: um mp4 por cena (mesmas configurações) e junta com o concat demuxer (-c copy).
// Uso: node scripts/render.mjs <slug> [--cenas 0,2] [--paralelo 3]
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import { servir } from './servidor.mjs';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const slug = args[0] || 'mare-gigante';
const opc = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const paralelo = +opc('--paralelo', 3);
const dir = path.join(raiz, 'videos', slug), saida = path.join(dir, 'saida', 'cenas');
fs.mkdirSync(saida, { recursive: true });
const tempos = JSON.parse(fs.readFileSync(path.join(dir, 'tempos.json'), 'utf8'));
const lista = opc('--cenas', null) ? opc('--cenas').split(',').map(Number) : tempos.cenas.map((_, i) => i);
const { fps } = tempos;

// Configuração única do encoder: igual em todas as cenas para o concat sem reencodar.
const ENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-profile:v', 'high', '-level', '4.1', '-pix_fmt', 'yuv420p',
  '-r', String(fps), '-g', '60', '-keyint_min', '60', '-sc_threshold', '0', '-bf', '2', '-video_track_timescale', '30000',
  '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart'];

const { servidor, url } = await servir();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function renderCena(i) {
  const c = tempos.cenas[i];
  const final = path.join(saida, `cena${String(i + 1).padStart(2, '0')}_${c.id}.mp4`);
  const tmp = final.replace(/\.mp4$/, '.tmp.mp4');                      // só vira .mp4 definitivo se o ffmpeg terminar com código 0
  const pg = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  pg.on('pageerror', e => console.error(`[cena ${i}] erro:`, e.message));
  await pg.goto(`${url}/cenas/player.html?video=${slug}`);
  await pg.waitForFunction('window.__pronto === true', null, { timeout: 60000 });
  await pg.evaluate((k) => window.carregar(k), i);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000', '-t', (c.quadros / fps).toFixed(5), ...ENC, '-f', 'mp4', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const fim = new Promise((ok) => ff.on('close', ok));
  const t0 = Date.now();
  for (let q = 0; q < c.quadros; q++) {
    await pg.evaluate((t) => window.quadro(t), q / fps);
    const png = await pg.screenshot({ type: 'png' });
    if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
    if (q % 60 === 0) process.stdout.write(`  cena ${i + 1}/${tempos.cenas.length} ${c.id}: ${q}/${c.quadros}\n`);
  }
  ff.stdin.end();
  const code = await fim; await pg.close();
  if (code !== 0) { try { fs.unlinkSync(tmp); } catch {} throw new Error(`ffmpeg falhou na cena ${i} (código ${code})`); }
  fs.renameSync(tmp, final);
  console.log(`ok cena ${i + 1} ${c.id} em ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return final;
}

// fila simples com N em paralelo
const fila = [...lista]; const falhas = [];
await Promise.all(Array.from({ length: paralelo }, async () => {
  while (fila.length) { const i = fila.shift(); try { await renderCena(i); } catch (e) { falhas.push(e.message); console.error(e.message); } }
}));
await browser.close(); servidor.close();
if (falhas.length) { console.error('FALHAS:', falhas); process.exit(1); }

// concat sem reencodar
const arquivos = tempos.cenas.map((c, i) => path.join(saida, `cena${String(i + 1).padStart(2, '0')}_${c.id}.mp4`));
if (arquivos.every(f => fs.existsSync(f))) {
  const lst = path.join(dir, 'saida', 'lista.txt');
  fs.writeFileSync(lst, arquivos.map(f => `file '${f}'`).join('\n') + '\n');
  const out = path.join(dir, 'saida', `${slug}_sem-audio.mp4`), tmp = out.replace(/\.mp4$/, '.tmp.mp4');
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', '-f', 'mp4', tmp], { stdio: 'inherit' });
  if (r.status !== 0) { try { fs.unlinkSync(tmp); } catch {} console.error('concat falhou'); process.exit(1); }
  fs.renameSync(tmp, out); console.log('vídeo montado:', out);
}
