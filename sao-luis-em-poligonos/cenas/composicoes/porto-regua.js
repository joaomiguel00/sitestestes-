// Porto com régua de maré: a água sobe e desce, barcos encalham e flutuam. Params: hora.
import { THREE, PALETA, mat, malha, lerp, suave } from '../lib/core.js';
import { plataforma, mar, barco, regua, palmeira, nuvens } from '../lib/elementos.js';
import { aplicarHora, fileiraCasaroes } from '../lib/ceus.js';

export function montar(ctx, params) {
  const { scene, cam } = ctx;
  const amb = aplicarHora(ctx, params.hora || 'dia');
  const g = new THREE.Group(); scene.add(g);
  const LOW = -0.35, HIGH = 4.3, FUNDO = -0.9;

  const lama = plataforma({ w: 40, d: 26, h: 0.6, cor: '#6b5a6f', irregular: 0.25 }); lama.position.set(0, FUNDO - 0.3, 2); g.add(lama);
  const muro = malha(new THREE.BoxGeometry(24, 6.2, 2.4), mat('#a89aa8'), 0, 2.2, -6.2); g.add(muro);
  const topo = malha(new THREE.BoxGeometry(24.4, 0.3, 2.8), mat('#d9d3c4'), 0, 5.45, -6.2); g.add(topo);
  fileiraCasaroes(g, { x0: -9, z: -8.3, larguras: [3.2, 2.8, 3.4, 2.8, 3.2, 2.6], andares: [2, 2, 3, 2, 2, 3], y: 5.6 });
  const r = regua({ altura: 5.2, faixas: 8 }); r.position.set(-6.5, FUNDO + 0.0, -4.7); g.add(r);
  const pal = palmeira({ seed: 9, altura: 3 }); pal.position.set(8, 5.6, -5); g.add(pal);

  const oceano = mar({ tamanho: 90, cor: amb.cfg.mar, opacidade: 0.78, seg: 44 }); scene.add(oceano.mesh);
  const cores = [PALETA.laranja, PALETA.rosa, PALETA.verde, PALETA.amarelo];
  const posicoes = [[2.5, 1.8, 0.3], [6.2, -0.6, -0.5], [-1.5, 3.8, 0.7], [9, 3.6, 2.2]];
  const barcos = posicoes.map((p, i) => { const b = barco({ cor: cores[i], escala: 1.15 }); b.position.set(p[0], 0, p[1]); b.rotation.y = p[2]; scene.add(b); return b; });
  

  cam.alvo = [4.2, 5.4, -2.8]; cam.altura = 33;
  return {
    atualizar(t, p) {
      const ciclo = (1 - Math.cos(p * Math.PI * 2 * 1.5)) / 2;      // baixa → alta → baixa → meia
      const nivel = lerp(LOW, HIGH, suave(ciclo));
      oceano.atualizar(t, nivel, 0.05, 1.4);
      barcos.forEach((b, i) => {
        const flutua = nivel > FUNDO + 0.35;
        b.position.y = Math.max(nivel + 0.08, FUNDO + 0.1) + (flutua ? Math.sin(t * 1.8 + i) * 0.05 : 0);
        b.rotation.z = flutua ? Math.sin(t * 1.5 + i) * 0.04 : 0.14;
      });
      cam.yaw = Math.PI / 4 + (p - 0.5) * 0.12;
    }
  };
}
