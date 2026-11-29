// Golfão em forma de funil: a onda de maré entra larga e vai crescendo quando o canal estreita (esquemático).
import { THREE, PALETA, mat, malha, lerp, suave, clamp01 } from '../lib/core.js';
import { mar, casarao, barco, palmeira } from '../lib/elementos.js';
import { aplicarHora } from '../lib/ceus.js';

const larg = (z) => 12 - 9 * clamp01((10 - z) / 20);        // largura do canal em z (aberto em +z, estreito em -z)

function lado(sinal, cor) {
  const pts = [];
  for (let z = 12; z >= -12; z -= 1) pts.push([sinal * larg(Math.max(-10, Math.min(10, z))) / 2, z]);
  pts.push([sinal * 22, -12]); pts.push([sinal * 22, 12]);
  const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
  return malha(geo, mat(cor), 0, -0.2, 0);
}

export function montar(ctx) {
  const { scene, cam } = ctx;
  const amb = aplicarHora(ctx, 'dia');
  const g = new THREE.Group(); scene.add(g);
  g.add(lado(-1, PALETA.verde)); g.add(lado(1, '#2fae7f'));
  // casarões na margem estreita (a "Ilha")
  [[-3.2, -8.2, PALETA.amarelo], [-4.4, -5.4, PALETA.rosa], [3.5, -7.4, PALETA.azul]].forEach(([x, z, c], i) => {
    const h = casarao({ cor: c, andares: 2, largura: 1.8, prof: 1.5 }); h.scale.setScalar(0.85); h.position.set(x, 1.3, z); h.rotation.y = i === 2 ? -0.7 : 0.7; g.add(h);
  });
  [[-6.8, 3], [7, 6], [-6.5, -1.5]].forEach(([x, z], i) => { const p = palmeira({ seed: 20 + i }); p.position.set(x, 1.3, z); g.add(p); });

  const oceano = mar({
    tamanho: 70, seg: 70, cor: '#2a62dc', opacidade: 0.95,
    funcao: (x, z, t) => {
      const f = clamp01((10 - z) / 20);                       // 0 boca, 1 fundo
      const A = 0.12 + 1.25 * f * f;                          // amplitude cresce quando o canal estreita
      return A * Math.sin(0.75 * z + t * 2.4) * (0.5 + 0.5 * Math.cos(x * 0.15));
    }
  });
  oceano.mesh.position.y = 0.55; scene.add(oceano.mesh);
  const setas = [];
  const sm = new THREE.MeshBasicMaterial({ color: '#F4F1E8', transparent: true, opacity: 0.9 });
  for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1, 4), sm); a.rotation.x = -Math.PI / 2; setas.push(a); scene.add(a); }
  const bo = barco({ cor: PALETA.laranja, escala: 1.1 }); bo.position.set(1.2, 0.7, 6.5); bo.rotation.y = Math.PI * 0.5; scene.add(bo);

  cam.alvo = [0, 0.8, -1]; cam.altura = 30; cam.yaw = 0; cam.elev = 0.75;
  return {
    atualizar(t, p) {
      oceano.atualizar(t, 0.55);
      setas.forEach((a, i) => {
        const u = ((t * 0.18 + i / setas.length) % 1), z = lerp(11, -10, u), s = 0.9 + 1.7 * clamp01((11 - z) / 21);
        a.position.set(Math.sin(i * 2.1) * larg(z) * 0.25, 2.0, z); a.scale.set(s * 0.8, s * 0.8, s * 0.8); a.material.opacity = 0.9;
      });
      bo.position.y = 0.55 + 0.1 * Math.sin(t * 2.4 + 6) + 0.2; bo.rotation.z = Math.sin(t * 2.4) * 0.08;
      cam.yaw = (p - 0.5) * 0.2;
      cam.altura = lerp(31, 28, suave(p));
    }
  };
}
