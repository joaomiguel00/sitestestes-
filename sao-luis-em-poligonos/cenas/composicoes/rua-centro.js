// Rua de pedra do Centro Histórico com a maré subindo. Params: hora, nivel [ini, fim], onibus.
import { THREE, PALETA, mat, malha, lerp, suave } from '../lib/core.js';
import { ruaDePedra, plataforma, mar, palmeira, poste, onibus, nuvens, lua } from '../lib/elementos.js';
import { aplicarHora, fileiraCasaroes } from '../lib/ceus.js';

export function montar(ctx, params) {
  const { scene, cam } = ctx;
  const amb = aplicarHora(ctx, params.hora || 'dia');
  const [n0, n1] = params.nivel || [0.2, 1.1];

  const g = new THREE.Group(); scene.add(g);
  const base = plataforma({ w: 14.5, d: 13, h: 1.4, cor: '#4b3f5e', irregular: 0.05 }); base.position.set(0, -0.2, 0); g.add(base);
  g.add(ruaDePedra({ largura: 5, comprimento: 13.6, y: 0.5 }));
  const calc = malha(new THREE.BoxGeometry(14, 0.2, 1.3), mat('#cfc7b8'), 0, 0.55, -3.35); g.add(calc);
  fileiraCasaroes(g, { x0: -6.3, z: -4.9, larguras: [3.2, 2.6, 3.4, 3.0], andares: [2, 3, 2, 3], y: 0.55 });
  // lado próximo: murinho, postes e palmeiras
  g.add(malha(new THREE.BoxGeometry(14, 0.5, 0.35), mat('#d9d3c4'), 0, 0.8, 4.2));
  [-5, 0, 5].forEach((x, i) => { const p = poste(); p.position.set(x, 0.55, 3.3); g.add(p); });
  [-6, 3.2].forEach((x, i) => { const p = palmeira({ seed: 4 + i }); p.position.set(x, 0.55, 3.7); g.add(p); });
  let bus = null;
  if (params.onibus) { bus = onibus({ cor: PALETA.laranja }); bus.position.set(0.5, 0.55, 0.4); g.add(bus); }

  const oceano = mar({ tamanho: 90, cor: amb.cfg.mar, opacidade: 0.82, seg: 44 }); scene.add(oceano.mesh);
  let lu = null;
  if (params.hora === 'noite') { lu = lua({ raio: 1.6 }); lu.position.set(-16, 18, -22); scene.add(lu); }
  const nu = params.hora === 'dia' ? nuvens({ n: 4 }) : null; if (nu) scene.add(nu);

  cam.alvo = [2.6, 2.0, -2.6]; cam.altura = 28;
  return {
    atualizar(t, p) {
      const nivel = lerp(n0, n1, suave(p));
      oceano.atualizar(t, nivel, 0.06, 1.6);
      cam.yaw = Math.PI / 4 + (p - 0.5) * 0.12;
      cam.altura = lerp(29, 26.5, suave(p));
      if (bus) bus.position.y = 0.58 + Math.sin(t * 1.4) * 0.01;
      if (amb.estrelas) amb.estrelas.rotation.y = t * 0.01;
    }
  };
}
