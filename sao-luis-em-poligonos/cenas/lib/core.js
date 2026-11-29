// Núcleo da biblioteca lowpoly: Three.js, paleta, utilitários e ciclo de luz.
import * as THREE from '../../vendor/three.module.js';
export { THREE };

export const PALETA = {
  casaroes: ['#F2C14E', '#E86A92', '#4F8DF7', '#F4F1E8', '#3CCB9A', '#F08A4B', '#B07CFF', '#7FD8F2'],
  amarelo: '#F2C14E', rosa: '#E86A92', azul: '#4F8DF7', off: '#F4F1E8',
  verde: '#3CCB9A', laranja: '#F08A4B', lilas: '#B07CFF', ciano: '#7FD8F2',
  cobalto: '#1B3FA8', cobaltoClaro: '#3F6FE0', roxo: '#4B2A8F', roxoProfundo: '#1A1038', noite: '#0A0A1F',
  telha: '#C5532F', pedra: '#8d8a96', madeira: '#8a5a33', folha: '#2fa04c'
};

export function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y, z) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }

// Desloca vértices de forma determinística (vértices coincidentes recebem o mesmo deslocamento).
export function jitter(geo, amt, comY = false) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = hash(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50));
    const k2 = hash(Math.round(z * 50), Math.round(x * 50), Math.round(y * 50));
    p.setX(i, x + (k - 0.5) * amt); p.setZ(i, z + (k2 - 0.5) * amt);
    if (comY) p.setY(i, y + (k - 0.5) * amt * 0.5);
  }
  geo.computeVertexNormals();
  return geo;
}

export function mat(cor, opts = {}) {
  return new THREE.MeshStandardMaterial(Object.assign({ color: cor, flatShading: true, roughness: 1, metalness: 0 }, opts));
}
export function malha(geo, material, x = 0, y = 0, z = 0, sombra = true) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = sombra;
  return m;
}
export function lerp(a, b, t) { return a + (b - a) * t; }
export function suave(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }
export function clamp01(t) { return Math.min(1, Math.max(0, t)); }

// Cria uma cena nova com luzes e câmera ortográfica isométrica.
export function novaCena(renderer, largura, altura) {
  const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 400);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6b5a3a, 1.2); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sc.near = 1; sc.far = 160;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun); scene.add(sun.target);

  // fundo em degradê vertical (textura de 2x256 reaproveitada)
  const cv = document.createElement('canvas'); cv.width = 2; cv.height = 256;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; scene.background = tex;
  const cam = { alvo: [0, 0, 0], yaw: Math.PI / 4, elev: Math.atan(1 / Math.SQRT2), altura: 24, dist: 90 };
  const ctx = {
    THREE, renderer, scene, camera, hemi, sun, cam, largura, altura, aspecto: largura / altura,
    // Aplica a câmera: ortográfica, altura vertical em unidades do mundo.
    camera_aplicar() {
      const c = cam, h = c.altura / 2, w = h * ctx.aspecto;
      camera.left = -w; camera.right = w; camera.top = h; camera.bottom = -h;
      camera.position.set(
        c.alvo[0] + Math.cos(c.elev) * Math.sin(c.yaw) * c.dist,
        c.alvo[1] + Math.sin(c.elev) * c.dist,
        c.alvo[2] + Math.cos(c.elev) * Math.cos(c.yaw) * c.dist);
      camera.lookAt(c.alvo[0], c.alvo[1], c.alvo[2]);
      camera.updateProjectionMatrix();
    },
    // Define o céu/luz da cena: fundo, hemisfério, sol/lua.
    ceu({ fundo, fundoTopo = fundo, hemiCeu = fundo, hemiChao = '#4a3b5c', hemiI = 1.2, solCor = '#ffffff', solI = 2.5, solPos = [20, 30, 14] }) {
      const g2 = cv.getContext('2d'), gr = g2.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, fundoTopo); gr.addColorStop(1, fundo); g2.fillStyle = gr; g2.fillRect(0, 0, 2, 256); tex.needsUpdate = true;
      hemi.color.set(hemiCeu); hemi.groundColor.set(hemiChao); hemi.intensity = hemiI;
      sun.color.set(solCor); sun.intensity = solI; sun.position.set(...solPos); sun.target.position.set(0, 0, 0);
    }
  };
  return ctx;
}

// Mistura de cores entre keyframes (helper para ciclos de luz).
export function misturaCor(a, b, t, out = new THREE.Color()) {
  return out.set(a).lerp(new THREE.Color(b), t);
}
