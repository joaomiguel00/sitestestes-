// Presets de luz/céu e utilitários de composição compartilhados pelas cenas.
import { THREE, PALETA, malha, mat } from './core.js';
import { acenderJanelas, casarao, estrelas, lua } from './elementos.js';

export const CEUS = {
  dia:         { fundo: '#9cc4ff', fundoTopo: '#3F6FE0', hemiCeu: '#e0ebff', hemiChao: '#9a8aa8', hemiI: 2.1, solCor: '#fff1cf', solI: 2.6, solPos: [18, 30, 12], mar: '#2f66e6', janelas: 0, estrelas: 0 },
  entardecer:  { fundo: '#e0709e', fundoTopo: '#3a2a8f', hemiCeu: '#c9a4ff', hemiChao: '#6a4a72', hemiI: 2.0, solCor: '#ffb070', solI: 2.4, solPos: [28, 14, 10], mar: '#3a58d8', janelas: 0.7, estrelas: 0.25 },
  noite:       { fundo: '#2a2f7a', fundoTopo: '#0A0A1F', hemiCeu: '#6a7ee0', hemiChao: '#2a1a50', hemiI: 1.6, solCor: '#b9c8ff', solI: 1.7, solPos: [-14, 26, 10], mar: '#1c3a9a', janelas: 1.5, estrelas: 1 },
  espaco:      { fundo: '#2a1a5e', fundoTopo: '#0A0A1F', hemiCeu: '#8a7aed', hemiChao: '#1A1038', hemiI: 0.9, solCor: '#fff1cf', solI: 3.2, solPos: [0, 10, -30], mar: '#1B3FA8', janelas: 0, estrelas: 1 }
};

// Aplica um preset e devolve utilitários (estrelas, cor do mar).
export function aplicarHora(ctx, hora) {
  const c = CEUS[hora] || CEUS.dia;
  ctx.ceu({ fundo: c.fundo, fundoTopo: c.fundoTopo, hemiCeu: c.hemiCeu, hemiChao: c.hemiChao, hemiI: c.hemiI, solCor: c.solCor, solI: c.solI, solPos: c.solPos });
  acenderJanelas(c.janelas);
  let est = null;
  if (c.estrelas > 0) { est = estrelas(); est.material.opacity = c.estrelas; ctx.scene.add(est); }
  return { cfg: c, estrelas: est };
}

// Fileira de casarões lado a lado ao longo de x, fachada para +z.
export function fileiraCasaroes(grupo, { x0 = -7.3, z = -4.7, larguras = [3, 2.6, 3.2, 2.8, 3], andares = [2, 3, 2, 2, 3], cores = null, prof = 2.4, y = 0 } = {}) {
  const pal = cores || [PALETA.amarelo, PALETA.rosa, PALETA.azul, PALETA.verde, PALETA.lilas, PALETA.laranja, PALETA.ciano, PALETA.off];
  let x = x0;
  larguras.forEach((w, i) => {
    const c = casarao({ cor: pal[i % pal.length], andares: andares[i % andares.length], largura: w, prof, azulejo: i === 1 });
    c.position.set(x + w / 2, y, z); grupo.add(c); x += w + 0.06;
  });
}
