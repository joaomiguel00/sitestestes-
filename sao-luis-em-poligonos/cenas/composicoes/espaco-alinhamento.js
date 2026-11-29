// Esquema Sol–Terra–Lua: a Lua entra no alinhamento e o oceano estica (sem escala real).
import { THREE, PALETA, mat, malha, lerp, suave } from '../lib/core.js';
import { terra, lua, sol } from '../lib/elementos.js';
import { aplicarHora } from '../lib/ceus.js';

export function montar(ctx) {
  const { scene, cam } = ctx;
  const amb = aplicarHora(ctx, 'espaco');
  const T = terra({ raio: 2.2 }); scene.add(T);
  const oceano = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 1), new THREE.MeshStandardMaterial({ color: '#4F8DF7', transparent: true, opacity: 0.35, flatShading: true, roughness: 1 }));
  scene.add(oceano);
  const S = sol({ raio: 3 }); S.position.set(0, 0, -19); scene.add(S);
  const L = lua({ raio: 0.9 }); scene.add(L);
  // órbita (anel) e setas de atração
  const orb = new THREE.Mesh(new THREE.RingGeometry(6.4, 6.5, 48), new THREE.MeshBasicMaterial({ color: '#B07CFF', transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  orb.rotation.x = -Math.PI / 2; scene.add(orb);
  const setaMat = (c) => new THREE.MeshBasicMaterial({ color: c });
  const setaSol = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.4, 5), setaMat(PALETA.amarelo)); scene.add(setaSol);
  const setaLua = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.4, 5), setaMat(PALETA.off)); scene.add(setaLua);
  const linha = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 40), new THREE.MeshBasicMaterial({ color: '#F2C14E', transparent: true, opacity: 0 }));
  linha.position.set(0, 0, -10); scene.add(linha);

  cam.alvo = [0, 0, -6.5]; cam.altura = 31; cam.yaw = 0; cam.elev = 0.62;
  return {
    atualizar(t, p) {
      const a = suave((p - 0.15) / 0.65);                 // 0 = lua de lado, 1 = alinhada
      const ang = lerp(Math.PI / 2, Math.PI, a);          // 90° → 180° (lado oposto ao Sol)
      L.position.set(Math.sin(ang) * 6.45, 0, -Math.cos(ang) * 6.45 * -1);
      L.rotation.y = t * 0.3;
      T.rotation.y = t * 0.35;
      oceano.rotation.y = 0;
      oceano.scale.set(1, 1, 1 + 0.32 * a);               // oceano estica no eixo do alinhamento
      S.rotation.y = t * 0.1;
      // setas apontando para a atração
      const pulso = 0.5 + 0.5 * Math.sin(t * 5);
      setaSol.position.set(0, 0, -3.5 - 0.5 * a * pulso); setaSol.rotation.x = -Math.PI / 2; setaSol.scale.y = 0.6 + 0.8 * a;
      const dl = new THREE.Vector3(L.position.x, 0, L.position.z).normalize();
      setaLua.position.copy(dl.clone().multiplyScalar(3.7 + 0.4 * a * pulso)); setaLua.lookAt(dl.clone().multiplyScalar(9)); setaLua.rotateX(Math.PI / 2); setaLua.scale.y = 0.5 + 0.9 * a;
      linha.material.opacity = 0.7 * a;
      amb.estrelas.rotation.y = t * 0.01;
      cam.yaw = (p - 0.5) * 0.25;
    }
  };
}
