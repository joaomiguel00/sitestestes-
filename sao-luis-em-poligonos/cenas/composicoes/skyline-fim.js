// Encerramento: casarões, mar e lua ao anoitecer. Param cta mostra o selo do Maré da Ilha (feito no player).
import { THREE, PALETA, mat, malha, lerp, suave } from '../lib/core.js';
import { plataforma, mar, barco, lua, palmeira, estrelas, poste, ruaDePedra } from '../lib/elementos.js';
import { acenderJanelas } from '../lib/elementos.js';
import { CEUS, fileiraCasaroes } from '../lib/ceus.js';

export function montar(ctx) {
  const { scene, cam } = ctx;
  const a = CEUS.entardecer, b = CEUS.noite;
  const est = estrelas(); scene.add(est);
  const g = new THREE.Group(); scene.add(g);
  const base = plataforma({ w: 22, d: 9, h: 1.4, cor: '#4b3f5e', irregular: 0.05 }); base.position.set(0, -0.2, -1); g.add(base);
  g.add(ruaDePedra({ largura: 3.2, comprimento: 20, y: 0.5 })); g.children[g.children.length - 1].position.z = 0.5;
  fileiraCasaroes(g, { x0: -9.4, z: -3.8, larguras: [3.2, 2.6, 3.4, 2.8, 3.2, 2.8], andares: [2, 3, 2, 3, 2, 2], y: 0.55 });
  [-7, 7.5].forEach((x, i) => { const p = palmeira({ seed: 30 + i }); p.position.set(x, 0.55, 2.8); g.add(p); });
  const po = poste(); po.position.set(0, 0.55, 2.6); g.add(po);
  const oceano = mar({ tamanho: 90, cor: a.mar, opacidade: 0.85, seg: 44 }); scene.add(oceano.mesh);
  const bo = barco({ cor: PALETA.rosa, escala: 1.2 }); scene.add(bo);
  const lu = lua({ raio: 2.1 }); scene.add(lu);
  const c1 = new THREE.Color(), c2 = new THREE.Color();
  cam.alvo = [2.4, 3.0, -2.4]; cam.altura = 28;
  return {
    atualizar(t, p) {
      const k = suave(p / 0.7);
      ctx.ceu({
        fundo: c1.set(a.fundo).lerp(c2.set(b.fundo), k).getStyle(), fundoTopo: new THREE.Color(a.fundoTopo).lerp(new THREE.Color(b.fundoTopo), k).getStyle(), hemiCeu: new THREE.Color(a.hemiCeu).lerp(new THREE.Color(b.hemiCeu), k).getStyle(),
        hemiChao: b.hemiChao, hemiI: lerp(a.hemiI, b.hemiI, k), solCor: new THREE.Color(a.solCor).lerp(new THREE.Color(b.solCor), k).getStyle(),
        solI: lerp(a.solI, b.solI, k), solPos: [lerp(a.solPos[0], b.solPos[0], k), lerp(a.solPos[1], b.solPos[1], k), 12]
      });
      oceano.cor(new THREE.Color(a.mar).lerp(new THREE.Color(b.mar), k));
      acenderJanelas(lerp(a.janelas, b.janelas, k));
      est.material.opacity = lerp(a.estrelas, b.estrelas, k);
      oceano.atualizar(t, 0.3, 0.07, 1.4);
      bo.position.set(lerp(-6, 6, p) , 0.4 + Math.sin(t * 1.7) * 0.05, 5.5); bo.rotation.y = 0;
      lu.position.set(lerp(-15, -9, suave(p)), lerp(4, 12, suave(p)), -14);
      cam.yaw = Math.PI / 4 - 0.08 + p * 0.1;
      cam.altura = lerp(29, 26, suave(p));
    }
  };
}
