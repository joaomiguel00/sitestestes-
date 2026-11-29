// Elementos reaproveitáveis: cada função devolve um THREE.Group (ou um objeto com .grupo e .atualizar).
import { THREE, PALETA, mat, malha, jitter, rng, lerp } from './core.js';

// ---- janelas compartilhadas (acendem à noite) ----
export const JANELA = new THREE.MeshStandardMaterial({ color: '#243b6b', emissive: '#ffc55a', emissiveIntensity: 0, flatShading: true });
export function acenderJanelas(v) { JANELA.emissiveIntensity = v; JANELA.color.set(v > 0.3 ? '#ffd98a' : '#243b6b'); }

function caixa(w, h, d, material, x, y, z) { return malha(new THREE.BoxGeometry(w, h, d), material, x, y, z); }

// ---- casarão colonial (fachada para +z) ----
export function casarao({ cor = PALETA.amarelo, andares = 2, largura = 3, prof = 2.4, telhado = PALETA.telha, azulejo = false, veneziana = PALETA.cobaltoClaro } = {}) {
  const g = new THREE.Group();
  const alt = 1.5, h = andares * alt;
  const mCor = mat(cor), mOff = mat(PALETA.off), mTel = mat(telhado), mVen = mat(veneziana);
  g.add(caixa(largura, h, prof, mCor, 0, h / 2, 0));
  g.add(caixa(largura + 0.1, 0.22, prof + 0.1, mat('#d9d3c4'), 0, 0.11, 0));            // rodapé
  g.add(caixa(largura + 0.16, 0.2, prof + 0.16, mOff, 0, h + 0.1, 0));                  // cornija
  const roofGeo = new THREE.ConeGeometry(0.7071, 1, 4); roofGeo.rotateY(Math.PI / 4);
  const roof = malha(roofGeo, mTel, 0, h + 0.2 + 0.4, 0); roof.scale.set(largura + 0.35, 0.8, prof + 0.35); g.add(roof);
  const baias = Math.max(2, Math.floor(largura / 1.05)), passo = largura / baias;
  const zf = prof / 2;
  for (let a = 0; a < andares; a++) {
    for (let b = 0; b < baias; b++) {
      const x = -largura / 2 + passo * (b + 0.5), y = a * alt + alt * 0.62;
      if (a === 0 && b === Math.floor(baias / 2)) {                                   // porta
        g.add(caixa(0.62, 1.0, 0.07, mat(PALETA.madeira), x, 0.55, zf + 0.01));
        g.add(caixa(0.78, 0.12, 0.1, mOff, x, 1.12, zf + 0.02));
        continue;
      }
      g.add(caixa(0.58, 0.86, 0.06, mOff, x, y, zf + 0.01));
      g.add(caixa(0.44, 0.7, 0.08, JANELA, x, y, zf + 0.02));
      g.add(caixa(0.12, 0.7, 0.09, mVen, x - 0.33, y, zf + 0.02));
      g.add(caixa(0.12, 0.7, 0.09, mVen, x + 0.33, y, zf + 0.02));
      if (a >= 1) {                                                                   // sacada
        g.add(caixa(0.8, 0.07, 0.38, mOff, x, y - 0.5, zf + 0.2));
        g.add(caixa(0.8, 0.05, 0.04, mat('#2a2a3a'), x, y - 0.22, zf + 0.38));
      }
    }
  }
  if (azulejo) {                                                                      // empena de azulejos na lateral
    const mA = mat(PALETA.azul), mB = mat(PALETA.off);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++)
      g.add(caixa(0.05, 0.36, 0.36, (i + j) % 2 ? mA : mB, largura / 2 + 0.02, 0.4 + j * 0.37, -prof / 2 + 0.3 + i * 0.37));
  }
  g.userData = { largura, prof, altura: h + 1 };
  return g;
}

// ---- rua de pedra (paralelepípedos) ----
export function ruaDePedra({ largura = 6, comprimento = 16, y = 0 } = {}) {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.3, 0.34, 0.16, 6);
  const nx = Math.floor(comprimento / 0.56), nz = Math.floor(largura / 0.56);
  const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 1 }), nx * nz);
  const r = rng(11), cores = ['#8d8a96', '#a19ca8', '#7d7a88', '#b3a79a', '#6f6c7c'].map(c => new THREE.Color(c));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  let i = 0;
  for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
    p.set(-comprimento / 2 + 0.28 + ix * 0.56 + (iz % 2) * 0.28, y + (r() - 0.5) * 0.03, -largura / 2 + 0.28 + iz * 0.5);
    e.set(0, r() * 3, 0); q.setFromEuler(e); s.set(1, 0.85 + r() * 0.4, 1);
    m.compose(p, q, s); inst.setMatrixAt(i, m); inst.setColorAt(i, cores[Math.floor(r() * cores.length)]); i++;
  }
  inst.receiveShadow = true; g.add(inst);
  // meio-fio
  const mf = mat('#c9c3b6');
  g.add(caixa(comprimento, 0.3, 0.3, mf, 0, y + 0.02, -largura / 2 - 0.15));
  g.add(caixa(comprimento, 0.3, 0.3, mf, 0, y + 0.02, largura / 2 + 0.15));
  return g;
}

// ---- plataforma (areia, calçada, terra): caixa com topo levemente irregular ----
export function plataforma({ w = 10, d = 10, h = 1, cor = '#e9d39a', irregular = 0.2 } = {}) {
  const geo = new THREE.BoxGeometry(w, h, d, Math.ceil(w), 1, Math.ceil(d));
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + (Math.sin(p.getX(i) * 3.1) * Math.cos(p.getZ(i) * 2.7)) * irregular);
  geo.computeVertexNormals();
  return malha(geo, mat(cor), 0, 0, 0);
}

// ---- mar com ondas planas ----
export function mar({ tamanho = 80, seg = 52, cor = PALETA.cobaltoClaro, opacidade = 0.9, funcao = null } = {}) {
  const geo = new THREE.PlaneGeometry(tamanho, tamanho, seg, seg); geo.rotateX(-Math.PI / 2);
  const base = geo.attributes.position.array.slice();
  const m = new THREE.MeshPhongMaterial({ color: cor, emissive: cor, flatShading: true, transparent: opacidade < 1, opacity: opacidade, shininess: 70, specular: 0x6688ff });
  m.emissive.multiplyScalar(0.45);
  const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true;
  function atualizar(t, nivel = 0, amp = 0.12, vel = 1.3) {
    const a = geo.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i], z = base[i + 2];
      a[i + 1] = funcao ? funcao(x, z, t) : Math.sin(x * 0.45 + t * vel) * amp + Math.cos(z * 0.5 + t * vel * 0.85) * amp;
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    mesh.position.y = nivel;
  }
  function cor_(c) { m.color.set(c); m.emissive.copy(m.color).multiplyScalar(0.45); }
  return { mesh, material: m, atualizar, cor: cor_ };
}

// ---- barco de pesca com vela ----
export function barco({ cor = PALETA.laranja, vela = PALETA.off, escala = 1 } = {}) {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(-1.1, 0.5); s.lineTo(-0.9, 0); s.lineTo(0.9, 0); s.lineTo(1.7, 0.55); s.lineTo(-1.1, 0.5);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.85, bevelEnabled: false }); geo.translate(0, 0, -0.425);
  g.add(malha(geo, mat(cor), 0, 0, 0));
  g.add(caixa(2.6, 0.08, 0.9, mat('#f4f1e8'), 0.25, 0.54, 0));
  g.add(caixa(0.6, 0.45, 0.5, mat(PALETA.azul), -0.5, 0.78, 0));
  g.add(caixa(0.09, 2.0, 0.09, mat(PALETA.madeira), 0.45, 1.5, 0));
  const v = new THREE.Shape(); v.moveTo(0, 0); v.lineTo(1.0, 0); v.lineTo(0, 1.7); v.lineTo(0, 0);
  const vm = new THREE.Mesh(new THREE.ShapeGeometry(v), new THREE.MeshStandardMaterial({ color: vela, flatShading: true, side: THREE.DoubleSide, roughness: 1 }));
  vm.position.set(0.52, 0.7, 0); vm.castShadow = true; g.add(vm);
  g.scale.setScalar(escala);
  return g;
}

// ---- lua e sol ----
export function lua({ raio = 1.2, cor = '#f4efd2' } = {}) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(raio, 1), new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.9, flatShading: true, roughness: 1 })));
  const c = mat('#cfc8a6'), r = rng(5);
  for (let i = 0; i < 5; i++) {
    const cr = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.16, raio * 0.16, 0.03, 6), c);
    const d = new THREE.Vector3(r() - 0.5, r() - 0.2, r() + 0.2).normalize().multiplyScalar(raio * 0.97);
    cr.position.copy(d); cr.lookAt(d.clone().multiplyScalar(2)); cr.rotateX(Math.PI / 2); g.add(cr);
  }
  return g;
}
export function sol({ raio = 2, cor = '#ffcf4a' } = {}) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(raio, 1), new THREE.MeshBasicMaterial({ color: cor })));
  const r = new THREE.Mesh(new THREE.IcosahedronGeometry(raio * 1.35, 0), new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.28 }));
  g.add(r); return g;
}

// ---- Terra lowpoly (continentes por ruído) ----
export function terra({ raio = 2.2 } = {}) {
  let geo = new THREE.IcosahedronGeometry(raio, 2);
  const p = geo.attributes.position, cores = [];
  const oc = [new THREE.Color('#2459d6'), new THREE.Color('#2a64e6')], ter = [new THREE.Color('#3CCB9A'), new THREE.Color('#2fae7f')];
  for (let i = 0; i < p.count; i += 3) {
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    const n = Math.sin(cx * 1.9 + 1) * Math.cos(cz * 2.1) + Math.sin(cy * 2.4 + cx) * 0.6;
    const c = n > 0.45 ? ter[(i / 3) % 2] : oc[(i / 3) % 2];
    for (let k = 0; k < 3; k++) cores.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3)); geo.computeVertexNormals();
  return malha(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), 0, 0, 0);
}

// ---- palmeira ----
export function palmeira({ altura = 2.6, seed = 1 } = {}) {
  const g = new THREE.Group(), r = rng(seed), mT = mat('#9a6b3d');
  const n = 5;
  for (let i = 0; i < n; i++) {
    const s = malha(new THREE.CylinderGeometry(0.11, 0.15, altura / n + 0.02, 5), mT, i * 0.06, altura / n * (i + 0.5), 0); s.rotation.z = -0.1; g.add(s);
  }
  for (let j = 0; j < 7; j++) {
    const leaf = new THREE.Group();
    const cone = malha(new THREE.ConeGeometry(0.17, 1.6, 4), mat(PALETA.folha), 0.75, 0, 0); cone.scale.set(1, 1, 0.3); cone.rotation.z = Math.PI / 2 + 0.4;
    leaf.add(cone); leaf.rotation.y = j * (Math.PI * 2 / 7) + r() * 0.3; leaf.position.set(0.3, altura + 0.05, 0); g.add(leaf);
  }
  return g;
}

// ---- ônibus urbano ----
export function onibus({ cor = PALETA.laranja } = {}) {
  const g = new THREE.Group();
  g.add(caixa(4.2, 1.35, 1.35, mat(cor), 0, 1.0, 0));
  g.add(caixa(4.22, 0.28, 1.37, mat('#f4f1e8'), 0, 0.72, 0));
  for (let i = 0; i < 5; i++) g.add(caixa(0.62, 0.45, 1.4, JANELA, -1.55 + i * 0.78, 1.35, 0));
  g.add(caixa(0.06, 0.28, 0.9, JANELA, 2.12, 1.35, 0));
  const rg = new THREE.CylinderGeometry(0.28, 0.28, 0.2, 8); rg.rotateX(Math.PI / 2);
  [[-1.3, 0.66], [-1.3, -0.66], [1.3, 0.66], [1.3, -0.66]].forEach(([x, z]) => g.add(malha(rg, mat('#222233'), x, 0.3, z)));
  return g;
}

// ---- poste de luz ----
export function poste({ altura = 2.8 } = {}) {
  const g = new THREE.Group();
  g.add(malha(new THREE.CylinderGeometry(0.06, 0.09, altura, 6), mat('#33334a'), 0, altura / 2, 0));
  g.add(caixa(0.55, 0.06, 0.06, mat('#33334a'), 0.2, altura, 0));
  g.add(malha(new THREE.IcosahedronGeometry(0.16, 0), JANELA, 0.45, altura - 0.12, 0));
  return g;
}

// ---- régua de maré ----
export function regua({ altura = 6, faixas = 12 } = {}) {
  const g = new THREE.Group(), h = altura / faixas;
  for (let i = 0; i < faixas; i++) g.add(caixa(0.5, h, 0.18, mat(i % 2 ? PALETA.off : PALETA.rosa), 0, h * (i + 0.5), 0));
  g.add(caixa(0.7, 0.14, 0.3, mat('#33334a'), 0, altura + 0.07, 0));
  return g;
}

// ---- estrelas e nuvens ----
export function estrelas({ n = 500, raio = 90, tamanho = 3 } = {}) {
  const r = rng(3), p = [];
  for (let i = 0; i < n; i++) {
    const th = r() * Math.PI * 2, ph = Math.acos(r() * 1.6 - 0.6);
    p.push(Math.sin(ph) * Math.cos(th) * raio, Math.cos(ph) * raio * 0.8 + 10, Math.sin(ph) * Math.sin(th) * raio);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: tamanho, sizeAttenuation: false, transparent: true, depthWrite: false }));
}
export function nuvens({ n = 5, cor = '#ffffff', seed = 2 } = {}) {
  const g = new THREE.Group(), r = rng(seed), m = new THREE.MeshStandardMaterial({ color: cor, flatShading: true, roughness: 1 });
  for (let c = 0; c < n; c++) {
    const cg = new THREE.Group();
    for (let k = 0; k < 4; k++) { const b = malha(new THREE.IcosahedronGeometry(0.9 + r() * 0.6, 0), m, k * 1.1 - 1.6, r() * 0.3, r() * 0.5); b.scale.y = 0.65; cg.add(b); }
    cg.position.set(-26 + c * 11, 11 + r() * 3, -10 + r() * 20); cg.userData.v = 0.4 + r() * 0.5; g.add(cg);
  }
  g.userData.material = m; return g;
}
