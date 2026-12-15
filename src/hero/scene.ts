// Cena 3D do hero: cortina de veludo (vértices deslocados no shader) + arara redonda de cabides de latão com cartões de produto.
// Um canvas só, DPR baixo, sem sombra em tempo real (sombra falsa no piso), renderiza sob demanda e para fora da tela.
import {
  AmbientLight, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial,
  MeshPhongMaterial, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry,
  Vector3, WebGLRenderer, LinearMipmapLinearFilter, type Material,
} from 'three';
import { FASES, clamp, inOut, smooth } from './fases';
import { brl0, peca } from '../data';

export type HeroScene = { setProgress(p: number): void; resize(): void; setVisible(v: boolean): void; dispose(): void; render(): void; settle(): void; freeze(r: number | null): void; info(): { frames: number } };
type Opts = { stage: HTMLElement; tags: HTMLElement[]; mobile: boolean; onLost: () => void };

const R = 1.1, RAIL_Y = 2.15, CARD_W = 0.78, CARD_H = 0.98, CURTAIN_Z = 1.7, FOV = 32;
const TURNS = 1.5; // 540°: gira uma volta e meia até as quatro etiquetas ficarem de frente
// Quatro primeiras posições levam etiqueta (de frente no fim); as outras quatro estão de frente no começo.
const PECAS = ['vestido-botoes', 'bolsa-sacola', 'camisa-cubana', 'calca-pantalona', 'vestido-floral', 'camisa-ampla', 'saia-botoes', 'bermuda-sarja'];

const css = (nome: string, padrao: string) => (getComputedStyle(document.documentElement).getPropertyValue(nome).trim() || padrao);

const CURTAIN_VS = /* glsl */ `
uniform float uA; uniform vec2 uSize; uniform float uSide; uniform float uN; uniform float uOpen;
varying vec3 vN; varying vec3 vW; varying float vFold; varying vec2 vT;
vec3 P(float t, float v, out float fold) {
  float m = mix(1.0, uOpen, uA);
  m *= 1.0 - 0.28 * uA * sin(v * 3.14159);          // amarrada no meio da altura
  m = min(1.0, m * (1.0 + 0.3 * uA * pow(1.0 - v, 2.0))); // a barra abre em leque
  float hw = uSize.x * 0.5;
  float x = uSide * hw * (1.0 - m * (1.0 - t));
  float ph = t * uN * 6.2831853 + 0.55 * sin(v * 2.3 + t * 4.0) + v * 0.7;
  fold = sin(ph);
  float amp = mix(0.04, 0.115, uA) * mix(1.25, 0.8, v);
  float z = amp * fold + uA * 0.14 * smoothstep(0.35, 1.0, t) * (0.7 + 0.3 * sin(v * 2.6));
  float y = (v - 0.5) * uSize.y;
  return vec3(x, y, z);
}
void main() {
  float t = position.x; float v = position.y + 0.5; float f0, f1, f2; float e = 0.0015;
  vec3 p0 = P(t, v, f0); vec3 p1 = P(t + e, v, f1); vec3 p2 = P(t, v + e, f2);
  vec3 n = normalize(cross(p1 - p0, p2 - p0)) * uSide;
  vFold = f0; vT = vec2(t, v);
  vN = normalize(mat3(modelMatrix) * n);
  vec4 w = modelMatrix * vec4(p0, 1.0); vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const CURTAIN_FS = /* glsl */ `
uniform vec3 uBase; uniform float uA; uniform vec3 uL;
varying vec3 vN; varying vec3 vW; varying float vFold; varying vec2 vT;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  float diff = clamp((dot(N, normalize(uL)) + 0.3) / 1.3, 0.0, 1.0);
  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
  float ao = 1.0 - mix(0.4, 0.62, uA) * (1.0 - smoothstep(-1.0, 0.85, vFold));
  vec3 col = uBase * (0.3 + 1.25 * diff) * ao;
  col += mix(uBase, vec3(0.42, 0.78, 0.58), 0.5) * fres * (0.5 + 0.5 * diff) * 0.85;
  col += vec3(0.95, 0.66, 0.28) * 0.16 * uA * pow(1.0 - vT.x, 5.0);
  col *= mix(0.4, 1.0, smoothstep(1.0, 0.78, vT.y));
  col *= mix(0.72, 1.0, smoothstep(0.0, 0.22, vT.y));
  col *= 0.97 + 0.06 * hash(gl_FragCoord.xy);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

function desenharCartao(img: HTMLImageElement | null, nome: string, preco: string, W: number, aniso: number) {
  const H = Math.round(W * (CARD_H / CARD_W));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.fillStyle = css('--linho', '#EDE6D8'); x.fillRect(0, 0, W, H);
  const pad = W * 0.055, base = H * 0.145;
  const px = pad, py = pad, pw = W - pad * 2, ph = H - pad - base;
  if (img && img.naturalWidth) {
    const s = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
    const sw = pw / s, sh = ph / s;
    x.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) * 0.3, sw, sh, px, py, pw, ph);
  } else { x.fillStyle = '#cfc6b3'; x.fillRect(px, py, pw, ph); }
  const g = x.createLinearGradient(0, py, 0, py + ph);
  g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,14,6,.14)');
  x.fillStyle = g; x.fillRect(px, py, pw, ph);
  x.strokeStyle = 'rgba(28,26,23,.22)'; x.lineWidth = 1; x.strokeRect(px, py, pw, ph);
  x.setLineDash([W * 0.024, W * 0.017]); x.strokeStyle = css('--giz', '#E3B23C'); x.lineWidth = W * 0.0065; x.lineCap = 'round';
  x.strokeRect(W * 0.024, W * 0.024, W - W * 0.048, H - W * 0.048); x.setLineDash([]);
  // legenda: nome (600) e preço (700) em carvão; o nome encolhe só o necessário para caber ao lado do preço
  const sans = "'Work Sans Variable','Work Sans',system-ui,sans-serif";
  x.fillStyle = css('--carvao', '#1C1A17'); x.textBaseline = 'middle';
  const cy = H - base * 0.5;
  x.font = `700 ${Math.round(W * 0.058)}px ${sans}`;
  const wp = x.measureText(preco).width;
  x.textAlign = 'right'; x.fillText(preco, W - pad, cy);
  let fs = W * 0.062;
  const disp = pw - wp - W * 0.04;
  x.font = `600 ${Math.round(fs)}px ${sans}`;
  const wn = x.measureText(nome).width;
  if (wn > disp) fs = Math.max(W * 0.046, fs * (disp / wn));
  x.font = `600 ${Math.round(fs)}px ${sans}`; x.textAlign = 'left';
  x.fillText(nome, pad, cy, disp);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  t.anisotropy = aniso; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true;
  return t;
}

const carregar = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

export async function criarCena(o: Opts): Promise<HeroScene> {
  const { stage, tags, mobile } = o;
  const test = +(new URLSearchParams(location.search).get('gldpr') || 0);
  const dpr = test || Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5);

  const canvas = document.createElement('canvas');
  canvas.className = 'pvd__gl';
  canvas.setAttribute('aria-hidden', 'true');
  stage.insertBefore(canvas, stage.querySelector('.pvd__curtain'));
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: !mobile, powerPreference: 'default' });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); o.onLost(); });

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  let LOOK_Y = 1.0;
  const cLook = new Vector3(0, LOOK_Y, 0);

  // ---- luzes
  const amb = new AmbientLight(0xfff0dc, 0.85); scene.add(amb);
  const sun = new DirectionalLight(0xffe2b8, 1.9); sun.position.set(-2.2, 5, 4); scene.add(sun);

  // ---- materiais
  const latao = css('--latao', '#B08D57');
  const matLatao = new MeshPhongMaterial({ color: new Color(latao), specular: 0xfff0c8, shininess: 70 });
  const matPino = new MeshPhongMaterial({ color: new Color(css('--alfinete', '#B8382E')), specular: 0xffffff, shininess: 80 });
  const linho2 = new Color(css('--linho-2', '#E2D9C6'));

  // ---- piso: poça de luz + sombra de contato (sombra falsa)
  {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d')!;
    let g = x.createRadialGradient(128, 128, 4, 128, 128, 126);
    g.addColorStop(0, 'rgba(227,178,60,.30)'); g.addColorStop(0.55, 'rgba(176,141,87,.10)'); g.addColorStop(1, 'rgba(176,141,87,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    g = x.createRadialGradient(128, 128, 2, 128, 128, 52);
    g.addColorStop(0, 'rgba(0,0,0,.72)'); g.addColorStop(0.6, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
    const piso = new Mesh(new PlaneGeometry(5.6, 5.6), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    piso.rotation.x = -Math.PI / 2; piso.position.y = 0.002;
    scene.add(piso);
  }

  // ---- arara
  const rig = new Group(); scene.add(rig);
  const base = new Mesh(new CylinderGeometry(0.5, 0.56, 0.05, 40), matLatao); base.position.y = 0.025; rig.add(base);
  const pole = new Mesh(new CylinderGeometry(0.032, 0.036, RAIL_Y + 0.1, 12), matLatao); pole.position.y = (RAIL_Y + 0.1) / 2; rig.add(pole);
  const ring = new Group(); ring.position.y = RAIL_Y; rig.add(ring);
  const rail = new Mesh(new TorusGeometry(R, 0.017, 8, 120), matLatao); rail.rotation.x = Math.PI / 2; ring.add(rail);
  const spokeG = new CylinderGeometry(0.014, 0.014, R, 6);
  for (let i = 0; i < 4; i++) { const s = new Mesh(spokeG, matLatao); s.rotation.z = Math.PI / 2; s.position.x = R / 2; const sp = new Group(); sp.rotation.y = (i * Math.PI) / 2 + Math.PI / 4; sp.add(s); ring.add(sp); }
  const hub = new Mesh(new SphereGeometry(0.07, 16, 12), matLatao); ring.add(hub);

  // cabide: gancho + triângulo de arame em um tubo só
  const pts: Vector3[] = [];
  const pz = 0.05;
  [[0, -0.16, pz], [0, -0.06, pz], [0, 0.03, 0.042], [0, 0.062, 0.012], [0, 0.05, -0.022], [0, 0.012, -0.04], [0, -0.03, -0.03]].forEach((a) => pts.push(new Vector3(...(a as [number, number, number]))));
  const hook = new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 40, 0.0075, 5), matLatao);
  const tri: Vector3[] = [];
  const L = new Vector3(-0.38, -0.285, pz), Rr = new Vector3(0.38, -0.285, pz), T = new Vector3(0, -0.16, pz);
  const seg = (a: Vector3, b: Vector3, n: number) => { for (let i = 0; i < n; i++) tri.push(a.clone().lerp(b, i / n)); };
  seg(T, Rr, 6); seg(Rr, L, 8); seg(L, T, 6); tri.push(T.clone());
  const triangulo = new TubeGeometry(new CatmullRomCurve3(tri, false, 'centripetal'), 70, 0.0075, 5);
  const cardGeo = new PlaneGeometry(CARD_W, CARD_H);
  const pinGeo = new SphereGeometry(0.02, 10, 8);

  type Slot = { g: Group; theta: number; front: MeshBasicMaterial; back: MeshBasicMaterial };
  const slots: Slot[] = [];
  const texW = mobile ? 768 : 1024;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const fotos = await Promise.all(PECAS.map((id) => carregar(`/img/${peca(id).fotos[0]}-${mobile ? 720 : 1000}.webp`)));
  // as legendas dos cartões só são desenhadas com a fonte do site carregada (nada de fallback no canvas)
  try { await Promise.all([document.fonts.load("600 40px 'Work Sans Variable'", 'Rs 0123'), document.fonts.load("700 40px 'Work Sans Variable'", 'R$ 0123456789'), document.fonts.ready]); } catch { /* segue com a fonte do sistema */ }
  const textures: CanvasTexture[] = [];
  PECAS.forEach((id, k) => {
    const pc = peca(id);
    const theta = (k - 1.5) * (Math.PI / 4);
    const g = new Group(); g.position.set(R * Math.sin(theta), 0, R * Math.cos(theta)); g.rotation.y = theta;
    const tex = desenharCartao(fotos[k], pc.nome.replace(/ de (Linho|Verão)/, ' $1'), brl0(pc.preco), texW, aniso);
    textures.push(tex);
    const front = new MeshBasicMaterial({ map: tex });
    const back = new MeshBasicMaterial({ color: linho2.clone() });
    const cf = new Mesh(cardGeo, front); cf.position.set(0, -0.29 - CARD_H / 2, pz + 0.002);
    const cb = new Mesh(cardGeo, back); cb.rotation.y = Math.PI; cb.position.set(0, -0.29 - CARD_H / 2, pz - 0.002);
    const pin = new Mesh(pinGeo, matPino); pin.position.set(0, -0.31, pz + 0.018);
    g.add(new Mesh(hook.geometry, matLatao), new Mesh(triangulo, matLatao), cf, cb, pin);
    ring.add(g);
    slots.push({ g, theta, front, back });
  });

  // ---- cortina
  const veludo = new Color(css('--veludo', '#1E3B2F'));
  const cGeo = new PlaneGeometry(1, 1, 96, 30); cGeo.translate(0.5, 0, 0);
  const uni = (side: number) => ({ uA: { value: 0 }, uSize: { value: [5, 4] }, uSide: { value: side }, uN: { value: 7 }, uOpen: { value: mobile ? 0.2 : 0.34 }, uBase: { value: veludo }, uL: { value: new Vector3(-0.5, 0.55, 0.7) } });
  const mats = [-1, 1].map((s) => new ShaderMaterial({ vertexShader: CURTAIN_VS, fragmentShader: CURTAIN_FS, uniforms: uni(s), side: DoubleSide }));
  const curtain = new Group(); curtain.position.z = CURTAIN_Z; scene.add(curtain);
  mats.forEach((m) => { const me = new Mesh(cGeo, m); me.frustumCulled = false; curtain.add(me); });
  const rod = new Mesh(new CylinderGeometry(0.03, 0.03, 1, 14), matLatao); rod.rotation.z = Math.PI / 2; curtain.add(rod);
  const rodCap = [0, 1].map(() => { const s = new Mesh(new SphereGeometry(0.06, 12, 10), matLatao); curtain.add(s); return s; });

  // ---- estado
  let w = 1, h = 1, camD = 6, vis = true, running = false, raf = 0, lastT = 0, lastR = 0, frames = 0;
  let pTarget = 0, aS = 0, r = 0, rPrev = 0, vel = 0, sw = 0, mx = 0, my = 0, mxT = 0, myT = 0, dirty = true;
  const r0 = Math.PI + (TURNS - 0.5) * 2 * Math.PI; // r final = 0 (etiquetas de frente)
  r = r0; rPrev = r0;
  const tagW = tags.map(() => 138), tagH = tags.map(() => 120), tagLen = tags.map(() => 10);
  const tagsBox = tags[0]?.parentElement as HTMLElement;
  let rFix: number | null = null;
  let grid = false, qNow = 0; // grid: celular (≤ 760 px), etiquetas em grade 2×2 sob a arara
  const v3 = new Vector3();
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const resize = () => {
    w = stage.clientWidth || 1; h = stage.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tanH = Math.tan((FOV * Math.PI) / 360);
    const g = matchMedia('(max-width: 760px)').matches;
    if (g !== grid) { grid = g; tags.forEach((t) => { ['opacity', 'visibility', 'transform'].forEach((k) => t.style.removeProperty(k)); }); tagsBox.classList.remove('is-on'); }
    LOOK_Y = grid ? 0.3 : 1.0; cLook.set(0, LOOK_Y, 0);
    camD = Math.max(4.8, 3.0 / (2 * tanH), (grid ? 3.15 : mobile ? 2.85 : 3.0) / (2 * tanH * camera.aspect));
    camera.updateProjectionMatrix();
    // cortina cobre o quadro inteiro, mesmo no ponto mais afastado da câmera
    const far = camD * 1.1, dist = far - CURTAIN_Z;
    const visH = 2 * tanH * dist, visW = visH * camera.aspect;
    const cw = visW * 1.03, ch = visH * 1.22;
    const cy = LOOK_Y + 0.16 * CURTAIN_Z;
    const top = cy + visH * 0.5 * 0.93;
    mats.forEach((m) => { m.uniforms.uSize.value = [cw, ch]; m.uniforms.uN.value = Math.max(3, Math.round(cw / 2 / 0.4)); });
    curtain.children.forEach((c) => { if (c instanceof Mesh && c.material instanceof ShaderMaterial) c.position.y = top - ch / 2; });
    rod.scale.y = cw * 1.04; rod.position.y = top - 0.01; rodCap[0].position.set(-cw * 0.52, top - 0.01, 0); rodCap[1].position.set(cw * 0.52, top - 0.01, 0);
    // largura e altura das etiquetas (lidas só aqui)
    tags.forEach((t, i) => { tagW[i] = t.offsetWidth || 138; tagH[i] = t.offsetHeight || 100; tagLen[i] = parseFloat(t.style.getPropertyValue('--len')) || 0; });
    // linha do piso com a parede (CSS): projeta o ponto onde o piso encontra a parede
    placeCamera(1);
    if (grid) {
      // celular: o fio de giz desce do aro (arco da frente da elipse) até o topo de cada etiqueta da grade
      const px = (x: number, y: number, z: number) => { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * w, (-v3.y * 0.5 + 0.5) * h]; };
      const [cx, cyy] = px(0, RAIL_Y, 0), [rx] = px(R, RAIL_Y, 0), [, fy] = px(0, RAIL_Y, R);
      const a = Math.abs(rx - cx), b = fy - cyy;
      tags.forEach((t) => {
        const x = tagsBox.offsetLeft + t.offsetLeft + t.offsetWidth / 2, top = tagsBox.offsetTop + t.offsetTop;
        const rail = cyy + b * Math.sqrt(Math.max(0, 1 - Math.pow((x - cx) / a, 2)));
        t.style.setProperty('--thl', `${Math.max(14, top - rail + 12).toFixed(0)}px`);
      });
    }
    v3.set(0, 0, -3.2).project(camera);
    stage.style.setProperty('--seam', `${((1 - v3.y) * 50).toFixed(1)}%`);
    kick();
  };

  const placeCamera = (dolly: number) => {
    const d = camD * dolly;
    camera.position.set(mx * 0.3, LOOK_Y + d * 0.16, d);
    camera.lookAt(cLook);
  };

  const setProgress = (p: number) => { pTarget = p; kick(); };
  const kick = () => { dirty = true; if (!running && vis) { running = true; lastT = performance.now(); raf = requestAnimationFrame(frame); } };

  const tick = (dt: number) => {
    const p = pTarget;
    const aT = inOut(smooth(FASES.abre[0], FASES.abre[1], p));
    const qT = inOut(smooth(FASES.gira[0], FASES.gira[1], p)); qNow = qT;
    const kA = 1 - Math.exp(-dt * 12);
    aS += (aT - aS) * kA;
    const rT = rFix ?? r0 - qT * TURNS * 2 * Math.PI;
    r += (rT - r) * (1 - Math.exp(-dt * 9));
    vel = (r - rPrev) / Math.max(dt, 1e-3); rPrev = r;
    sw += (clamp(vel * 0.05, -0.2, 0.2) - sw) * (1 - Math.exp(-dt * 5));
    if (fine) { mx += (mxT - mx) * (1 - Math.exp(-dt * 4)); my += (myT - my) * (1 - Math.exp(-dt * 4)); }
    const lit = 0.5 + 0.5 * smooth(0.0, 0.6, aS);
    mats.forEach((m) => { m.uniforms.uA.value = aS; (m.uniforms.uL.value as Vector3).set(-0.55 + aS * 0.35, 0.55, 0.7); });
    amb.intensity = 0.55 + 0.5 * lit; sun.intensity = 0.9 + 1.2 * lit;
    rig.visible = aS > 0.015;
    ring.rotation.y = r;
    rig.rotation.x = my * 0.03;
    const dolly = 1 + 0.1 * (1 - inOut(smooth(0, 0.6, p)));
    placeCamera(dolly);
    // sombreamento falso dos cartões e balanço dos cabides
    for (const s of slots) {
      const th = s.theta + r, c = Math.cos(th);
      const f = (0.38 + 0.62 * smooth(-0.1, 0.95, c)) * lit, b = (0.3 + 0.4 * Math.max(0, -c)) * lit;
      s.front.color.setScalar(f); s.back.color.copy(linho2).multiplyScalar(b);
      s.g.rotation.z = sw * 0.6;
    }
    return Math.abs(aT - aS) > 5e-4 || Math.abs(rT - r) > 5e-4 || Math.abs(sw) > 4e-3 || Math.abs(mxT - mx) > 2e-3 || Math.abs(myT - my) > 2e-3;
  };

  const place = (reveal: number) => {
    scene.updateMatrixWorld(true);
    const p = pTarget;
    if (grid) { tagsBox.classList.toggle('is-on', qNow > 0.7); return; }
    const ready = smooth(0.62, 0.86, p) * reveal;
    const xs: number[] = [], tops: number[] = [], ax: number[] = [], ops: number[] = [];
    for (let i = 0; i < tags.length; i++) {
      const s = slots[i], t = tags[i];
      const side = i < 2 ? -0.37 : 0.37;
      v3.set(side, -0.29, 0.06); s.g.localToWorld(v3); v3.project(camera);
      const face = Math.cos(s.theta + r);
      const op = ready * smooth(0.04, 0.3, face);
      const x = (v3.x * 0.5 + 0.5) * w, y = (-v3.y * 0.5 + 0.5) * h;
      xs[i] = x; ax[i] = x; tops[i] = y + tagLen[i]; ops[i] = op;
    }
    // colisão em 2D depois da projeção: tags vizinhas nunca se encostam (a de fora anda para o lado)
    const lim = (i: number) => clamp(xs[i], tagW[i] / 2 + 8, w - tagW[i] / 2 - 8);
    const bh = (i: number) => tagH[i] - tagLen[i];
    for (const [i, j, k] of [[0, 1, -1], [2, 3, 1], [1, 2, 0]] as const) {
      const ox = (tagW[i] + tagW[j]) / 2 + 16 - Math.abs(xs[j] - xs[i]), oy = Math.max(bh(i), bh(j)) + 16 - Math.abs(tops[j] - tops[i]);
      if (ox > 0 && oy > 0) {
        if (k === -1) xs[i] -= ox; else if (k === 1) xs[j] += ox; else { xs[i] -= ox / 2; xs[j] += ox / 2; }
      }
    }
    for (let i = 0; i < tags.length; i++) {
      const t = tags[i], op = ops[i];
      const x = lim(i), y = tops[i] - tagLen[i];
      const H = tagLen[i] + 12, dx = ax[i] - x;
      t.style.opacity = op.toFixed(3);
      t.style.visibility = op > 0.02 ? 'visible' : 'hidden';
      t.style.setProperty('--ang', `${(Math.atan2(dx, H) * 57.2958).toFixed(1)}deg`);
      t.style.setProperty('--thl', `${Math.hypot(H, dx).toFixed(0)}px`);
      t.style.transform = `translate3d(${(x - tagW[i] / 2).toFixed(1)}px,${(y - 12 * (1 - op)).toFixed(1)}px,0) rotate(${(-sw * 30).toFixed(2)}deg)`;
    }
  };

  const draw = () => { place(1); renderer.render(scene, camera); frames++; };

  const frame = (now: number) => {
    raf = 0;
    if (!vis) { running = false; return; }
    if (mobile && now - lastR < 31) { raf = requestAnimationFrame(frame); return; } // 30 fps no celular
    const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now; lastR = now;
    const moving = tick(dt);
    if (dirty || moving) { draw(); dirty = false; }
    if (moving) raf = requestAnimationFrame(frame); else running = false;
  };

  const onMove = (e: PointerEvent) => { if (!fine || e.pointerType !== 'mouse') return; mxT = (e.clientX / innerWidth) * 2 - 1; myT = (e.clientY / innerHeight) * 2 - 1; kick(); };
  if (fine) addEventListener('pointermove', onMove, { passive: true });

  resize();
  aS = 0; tick(1 / 60); draw();

  return {
    setProgress, resize,
    setVisible(v) { vis = v; if (v) kick(); },
    render: draw,
    freeze(v) { rFix = v; if (v !== null) { r = v; rPrev = v; } },
    settle() { for (let i = 0; i < 400 && tick(0.05); i++); draw(); },
    info: () => ({ frames }),
    dispose() {
      cancelAnimationFrame(raf); removeEventListener('pointermove', onMove);
      scene.traverse((ob) => { const m = ob as Mesh; m.geometry?.dispose(); const mm = m.material as Material | Material[] | undefined; (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach((x) => x.dispose()); });
      textures.forEach((t) => t.dispose()); renderer.dispose(); canvas.remove();
    },
  };
}
