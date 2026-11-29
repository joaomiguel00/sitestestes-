// Lê videos/<slug>/video.json e gera tempos.json, roteiro.md e legendas.srt.
// Uso: node scripts/gerar-tempos.mjs <slug>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2] || 'mare-gigante';
const dir = path.join(raiz, 'videos', slug);
const video = JSON.parse(fs.readFileSync(path.join(dir, 'video.json'), 'utf8'));

const FPS = 30, PALAVRAS_POR_S = 2.5, ENTRADA = 0.25, SAIDA = 0.3;
const peso = (w) => (/\d/.test(w) ? 2 : 1);                  // número lido por extenso ocupa mais tempo
const limpa = (w) => w.replace(/\*/g, '');

let inicio = 0; const cenas = [], palavras = [];
video.cenas.forEach((c, i) => {
  const toks = c.texto.split(/\s+/).filter(Boolean);
  const pesos = toks.map(peso), soma = pesos.reduce((a, b) => a + b, 0);
  const narr = soma / PALAVRAS_POR_S;
  let dur = Math.max(c.duracaoMinima || 0, ENTRADA + narr + SAIDA);
  const quadros = Math.ceil(dur * FPS); dur = quadros / FPS;
  let t = inicio + ENTRADA; const livre = dur - ENTRADA - SAIDA;
  toks.forEach((tok, k) => {
    const d = livre * pesos[k] / soma;
    palavras.push({ t: +t.toFixed(3), d: +d.toFixed(3), w: limpa(tok).replace(/[,.;:?!]+$/, ''), pontuacao: limpa(tok), dest: tok.includes('*'), cena: i });
    t += d;
  });
  cenas.push({ id: c.id, inicio: +inicio.toFixed(3), duracao: +dur.toFixed(3), quadros, narracaoPalavras: soma });
  inicio += dur;
});
const total = +inicio.toFixed(3);
fs.writeFileSync(path.join(dir, 'tempos.json'), JSON.stringify({ fps: FPS, total, cenas, palavras }, null, 1));

const mmss = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const srtT = (s) => { const ms = Math.round(s * 1000); const h = String(Math.floor(ms / 3600000)).padStart(2, '0'), m = String(Math.floor(ms / 60000) % 60).padStart(2, '0'), sec = String(Math.floor(ms / 1000) % 60).padStart(2, '0'), r = String(ms % 1000).padStart(3, '0'); return `${h}:${m}:${sec},${r}`; };

// SRT: cues de até 5 palavras, quebrando na pontuação
const cues = []; let atual = [];
palavras.forEach((p, k) => {
  atual.push(p);
  const fim = /[.?!]$/.test(p.pontuacao) || atual.length >= 5 || (palavras[k + 1] && palavras[k + 1].cena !== p.cena) || k === palavras.length - 1;
  if (fim) { cues.push(atual); atual = []; }
});
fs.writeFileSync(path.join(dir, 'legendas.srt'), cues.map((c, i) => `${i + 1}\n${srtT(c[0].t)} --> ${srtT(c[c.length - 1].t + c[c.length - 1].d)}\n${c.map(p => p.pontuacao).join(' ')}\n`).join('\n'));

// roteiro.md
let md = `# ${video.titulo}\n\nLinha: ${video.linha} · Duração: ${total.toFixed(1)} s · ${FPS} fps · 1080x1920\n\n`;
md += `> Ritmo de leitura usado: ${PALAVRAS_POR_S} palavras/s (números contam como 2 palavras, porque são lidos por extenso). Se a sua voz for mais lenta ou mais rápida, o script \`junta_audio.py\` ajusta o final.\n\n## Roteiro com tempo\n\n| Cena | Tempo (s) | Narração | Fontes |\n|---|---|---|---|\n`;
video.cenas.forEach((c, i) => {
  const t = cenas[i];
  md += `| ${i + 1}. ${c.id} | ${t.inicio.toFixed(1)}–${(t.inicio + t.duracao).toFixed(1)} | ${limpa(c.texto)} | ${c.fontes.length ? c.fontes.join(', ') : '—'} |\n`;
});
md += `\nTexto corrido para gravar:\n\n${video.cenas.map(c => limpa(c.texto)).join(' ')}\n\n## Fontes\n\n`;
Object.entries(video.fontes).forEach(([k, f]) => { md += `- **${k}** — [${f.titulo}](${f.url})\n  - Situação: ${f.status}\n`; });
md += `\n## O que é aproximação ou depende de conferência\n\n${video.aproximacoes.map(a => `- ${a}`).join('\n')}\n`;
fs.writeFileSync(path.join(dir, 'roteiro.md'), md);
console.log(`${slug}: ${cenas.length} cenas, ${total.toFixed(2)} s`); cenas.forEach(c => console.log(`  ${c.id}: ${c.inicio.toFixed(2)} + ${c.duracao.toFixed(2)} s (${c.quadros} quadros)`));
