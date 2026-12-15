// درنة - حياة واقعية | نموذج أولي (Three.js)
(() => {
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let saved = {};
try { saved = JSON.parse(localStorage.getItem('derna-save') || '{}'); } catch (e) {}

// ====== بيانات اللعبة (عدّلها بحريتك) ======
const CARS = [
  { n: 'سيارة قديمة', price: 0,     max: 26, acc: 12, color: 0x9a9a8f },
  { n: 'كيا',         price: 6000,  max: 36, acc: 17, color: 0xb23a32 },
  { n: 'هونداي',      price: 15000, max: 46, acc: 21, color: 0x2a5fa8 },
  { n: 'سبورت',       price: 40000, max: 62, acc: 30, color: 0xf2b138 },
];
const JOBS = [
  { n: 'بقالة',        x: -60, pay: 60,  color: 0x5aa469 },
  { n: 'مقهى',         x: -20, pay: 90,  color: 0xb5793b },
  { n: 'محل ملابس',    x: 20,  pay: 120, color: 0xa3578c },
  { n: 'محل تليفونات', x: 60,  pay: 160, color: 0x4a86c5 },
];
const HOUSE_PRICE = 30000;
const PLACES = [
  ...JOBS.map(j => ({ ...j, z: 10, type: 'job' })),
  { n: 'معرض السيارات', x: -105, z: 10, type: 'dealer', color: 0xf2b138 },
  { n: 'سوق الظلام',    x: -155, z: 10, type: 'dark',   color: 0xd8453a },
  { n: 'حوش للبيع',     x: 105,  z: -10.5, type: 'house', color: 0x35c2a1 },
];

const S = {
  money: saved.money ?? 500, car: saved.car ?? 0, house: !!saved.house,
  wanted: 0, foot: false, t: 0.15, rain: false, work: 0, cool: 0, catch: 0, lose: 0,
};
const save = () => localStorage.setItem('derna-save', JSON.stringify({ money: S.money, car: S.car, house: S.house }));

// ====== المشهد ======
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9db4c2, 40, 380);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.5, 900);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (composer) composer.setSize(innerWidth, innerHeight);
});
let composer = null;
try {
  if (THREE.EffectComposer && THREE.UnrealBloomPass) {
    const pr = renderer.getPixelRatio();
    const rt = new THREE.WebGLMultisampleRenderTarget(innerWidth * pr, innerHeight * pr, { type: THREE.HalfFloatType });
    composer = new THREE.EffectComposer(renderer, rt);
    composer.addPass(new THREE.RenderPass(scene, camera));
    composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.75, 0.7, 0.9));
    composer.addPass(new THREE.ShaderPass({
      uniforms: { tDiffuse: { value: null }, ex: { value: 1.15 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D tDiffuse;uniform float ex;varying vec2 vUv;' +
        'vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}' +
        'void main(){vec3 c=texture2D(tDiffuse,vUv).rgb*ex;c=aces(c);float l=dot(c,vec3(.299,.587,.114));' +
        'c=mix(vec3(l),c,.86);c*=vec3(.98,1.,1.04);vec2 d=vUv-.5;c*=1.-dot(d,d)*1.2;' +
        'c=pow(c,vec3(1./2.2));gl_FragColor=vec4(c,1.);}'
    }));
    renderer.toneMapping = THREE.NoToneMapping;
  }
} catch (e) { composer = null; }

const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x8a7a5a, 0.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d0, 1); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, far: 400 });
scene.add(sun, sun.target);

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
const box = (w, h, d, c, x, y, z, o) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, o));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
};

function noiseTex(base, amt, rx, ry) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2600; i++) { g.fillStyle = (i % 2 ? 'rgba(255,255,255,' : 'rgba(0,0,0,') + Math.random() * amt + ')'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
function waveTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#a9d6e6'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) { g.strokeStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(40,110,150,.3)'; g.lineWidth = 1 + Math.random() * 2; const x = Math.random() * 256, y = Math.random() * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 4, x + 24, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(50, 25); return t;
}
// البحر والأرض والطريق
const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 700), mat(0x1b6b8a, { roughness: 0.15, metalness: 0.3 }));
sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.8, -350); scene.add(sea);
sea.material.map = waveTex();
const skyU = { topC: { value: new THREE.Color() }, horC: { value: new THREE.Color() }, sd: { value: new THREE.Vector3(0, 1, 0) } };
const dome = new THREE.Mesh(new THREE.SphereGeometry(800, 24, 12), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 topC,horC,sd;varying vec3 v;void main(){float h=clamp(v.y,0.,1.);vec3 c=mix(horC,topC,pow(h,.5));float s=max(dot(v,normalize(sd)),0.);c+=vec3(1.,.8,.55)*(pow(s,800.)*3.+pow(s,10.)*.22);gl_FragColor=vec4(c,1.);}'
}));
dome.frustumCulled = false; dome.renderOrder = -1; scene.add(dome);
const cc = document.createElement('canvas'); cc.width = cc.height = 128; const cg = cc.getContext('2d');
const grd = cg.createRadialGradient(64, 64, 4, 64, 64, 62); grd.addColorStop(0, 'rgba(255,255,255,.9)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
cg.fillStyle = grd; cg.fillRect(0, 0, 128, 128);
const cloudTex = new THREE.CanvasTexture(cc), clouds = [];
for (let i = 0; i < 26; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.8, depthWrite: false, fog: false }));
  sp.scale.set(120 + Math.random() * 120, 40 + Math.random() * 25, 1);
  sp.position.set(-500 + Math.random() * 1000, 120 + Math.random() * 70, -250 + Math.random() * 500); scene.add(sp); clouds.push(sp);
}
const land = new THREE.Mesh(new THREE.PlaneGeometry(1400, 400), mat(0xd9c9a3));
land.rotation.x = -Math.PI / 2; land.position.set(0, 0, 190); land.receiveShadow = true; land.material.map = noiseTex('#d9c9a3', 0.14, 140, 40); scene.add(land);
box(700, 0.1, 12, 0xffffff, 0, 0.05, 0).material.map = noiseTex('#3a3d40', 0.22, 120, 2);
box(700, 0.3, 5, 0xcfc6b0, 0, 0.15, -8.5);   // رصيف الكورنيش
box(700, 0.3, 4, 0xcfc6b0, 0, 0.15, 8);
for (let x = -340; x < 340; x += 9) box(3.5, 0.02, 0.3, 0xf4f0e0, x, 0.11, 0);
// ميدان الصحابة
box(40, 0.12, 14, 0xbfb398, 0, 0.1, 6);
box(3, 7, 3, 0xefe6d2, 0, 3.5, 11); box(5, 1, 5, 0xbfb398, 0, 0.6, 11);
// الميناء
box(14, 0.8, 90, 0x7b7468, 150, 0.2, -52);
for (let i = 0; i < 4; i++) box(8, 5, 8, [0xc4553d, 0x3d7bc4, 0xd9a23a, 0x5a9a6a][i], 150, 2.9, -30 - i * 18);

// مباني، نخيل، جبل
function winTex(lit) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = lit ? '#000' : '#f4efe4'; g.fillRect(0, 0, 128, 128);
  let k = 3;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    k = (k * 48271) % 2147483647; const on = k % 5 < 2;
    g.fillStyle = lit ? (on ? '#ffd27a' : '#000') : '#2f3d49';
    g.fillRect(i * 32 + 8, j * 32 + 6, 16, 22);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const WALL = winTex(false), GLOW = winTex(true), winMats = [];
function bld(w, h, d, c, x, y, z) {
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, map: WALL.clone(), emissiveMap: GLOW.clone(), emissive: 0xffc870, emissiveIntensity: 0 });
  m.map.repeat.set(w / 8, h / 8); m.emissiveMap.repeat.set(w / 8, h / 8); m.map.needsUpdate = m.emissiveMap.needsUpdate = true;
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true; scene.add(b); winMats.push(m); return b;
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const STONE = [0xe9dfc8, 0xdccfb0, 0xf2ece0, 0xcdbf9f, 0xe3d3b4];
for (let x = -330; x < 330; x += 15) {
  const w = 10 + rnd() * 4, h = 9 + rnd() * 14, c = STONE[(rnd() * 5) | 0];
  bld(w, h, 13, c, x, h / 2, 21 + rnd() * 3);
  box(w * 0.8, 1, 0.5, 0x7a6a50, x, 3.5, 14.2);           // ظلة
  if (rnd() > 0.4) bld(w * 0.9, h + 8, 13, STONE[(rnd() * 5) | 0], x + 2, (h + 8) / 2, 40);
}
for (let x = -330; x < 330; x += 22) {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 5, 6), mat(0x6b4a2b)); t.position.set(x, 2.5, -6.5); t.castShadow = true; scene.add(t);
  const l = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6), mat(0x3c8a3e)); l.scale.y = 0.45; l.position.set(x, 5.3, -6.5); l.castShadow = true; scene.add(l);
}
const lampMats = [];
for (let x = -330; x < 330; x += 30) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7, 6), mat(0x2a2f33)); pole.position.set(x, 3.5, -10.3); pole.castShadow = true; scene.add(pole);
  const lm = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd9a0, emissiveIntensity: 0 }); lampMats.push(lm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.5), lm); head.position.set(x, 7, -9.7); scene.add(head);
}
for (let i = 0; i < 16; i++) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(50 + rnd() * 40, 40 + rnd() * 35, 6), mat(0x4f7a46));
  m.position.set(-380 + i * 50, 15, 170 + rnd() * 30); scene.add(m);
}

// علامات الأماكن
function label(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#0d1b24d0'; g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#fff'; g.font = '700 56px Cairo, Tahoma, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.direction = 'rtl'; g.fillText(text, 256, 68);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  s.scale.set(10, 2.5, 1); return s;
}
PLACES.forEach(p => {
  const r = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.2, 24), new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.55 }));
  r.position.set(p.x, 0.3, p.z); scene.add(r);
  const l = label(p.n); l.position.set(p.x, 6, p.z); scene.add(l);
  if (p.type === 'house') box(10, 4, 8, 0xf2ece0, p.x, 2, p.z - 8);
});

// ====== السيارات ======
function buildCar(color, police) {
  const g = new THREE.Group();
  const add = (w, h, d, c, x, y, z, o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, o)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  add(2, 0.7, 4.2, police ? 0xf5f5f5 : color, 0, 0.75, 0, { metalness: 0.5, roughness: 0.3 });
  add(1.7, 0.65, 2.1, 0x1a232b, 0, 1.4, -0.2, { metalness: 0.6, roughness: 0.1 });
  for (const sx of [-0.7, 0.7]) {
    add(0.4, 0.2, 0.12, 0xfff6d0, sx, 0.85, 2.12, { emissive: 0xfff0b0, emissiveIntensity: 1.6 });
    add(0.4, 0.2, 0.12, 0x661111, sx, 0.85, -2.12, { emissive: 0xff1111, emissiveIntensity: 0.9 });
  }
  for (const [x, z] of [[-1, 1.3], [1, 1.3], [-1, -1.3], [1, -1.3]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.35, 12), mat(0x111111)); w.rotation.z = Math.PI / 2; w.position.set(x, 0.42, z); g.add(w);
  }
  if (police) {
    g.userData.r = add(0.5, 0.25, 0.4, 0xff2020, -0.4, 1.85, -0.2, { emissive: 0xff0000, emissiveIntensity: 1 });
    g.userData.b = add(0.5, 0.25, 0.4, 0x2060ff, 0.4, 1.85, -0.2, { emissive: 0x0030ff, emissiveIntensity: 0 });
  }
  scene.add(g); return g;
}
const P = { x: 0, z: 3, rot: Math.PI / 2, v: 0, mesh: null };
function setCar() {
  if (P.mesh) scene.remove(P.mesh);
  P.mesh = buildCar(CARS[S.car].color, false);
  const hl = new THREE.SpotLight(0xfff0cc, 0, 70, 0.55, 0.6);
  hl.position.set(0, 1, 2); hl.target.position.set(0, 0, 25); P.mesh.add(hl, hl.target); P.hl = hl;
}
setCar();
function limb(g, w, h, c, x, y) {
  const p = new THREE.Group(); p.position.set(x, y, 0);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat(c)); m.position.y = -h / 2; m.castShadow = true; p.add(m); g.add(p); return p;
}
function buildHuman(shirt) {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.3), mat(shirt)); t.position.y = 1.3; t.castShadow = true; g.add(t);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mat(0xd2a37a)); h.position.y = 1.95; h.castShadow = true; g.add(h);
  g.userData.l = [limb(g, 0.25, 0.9, 0x2a2f3a, -0.15, 0.9), limb(g, 0.25, 0.9, 0x2a2f3a, 0.15, 0.9), limb(g, 0.2, 0.75, shirt, -0.4, 1.65), limb(g, 0.2, 0.75, shirt, 0.4, 1.65)];
  return g;
}
function animHuman(g, ph, a) { const l = g.userData.l; l[0].rotation.x = Math.sin(ph) * a; l[1].rotation.x = -Math.sin(ph) * a; l[2].rotation.x = -Math.sin(ph) * a; l[3].rotation.x = Math.sin(ph) * a; }
const W = { x: 0, z: 5, rot: 0, v: 0, ph: 0, mesh: buildHuman(0x2f6f8f) };
W.mesh.visible = false; scene.add(W.mesh);
const A = () => S.foot ? W : P;
function toggleFoot() {
  if (!started) return;
  if (!S.foot) {
    if (Math.abs(P.v) > 6) return toast('وقّف السيارة أول');
    W.x = P.x + Math.cos(P.rot) * 2.6; W.z = clamp(P.z - Math.sin(P.rot) * 2.6, -10.5, 14); W.rot = P.rot; W.v = 0; P.v = 0; S.foot = true; toast('نزلت من السيارة');
  } else if (Math.hypot(W.x - P.x, W.z - P.z) < 5) { S.foot = false; toast('ركبت السيارة'); }
  else toast('اقرب من السيارة');
}
const traffic = [], TC = [0xd9d9d9, 0x2b2b2b, 0x7a2e2e, 0x2e5a7a, 0xc9b24a, 0x4a6b4a];
for (let i = 0; i < 8; i++) {
  const dir = i % 2 ? 1 : -1, m = buildCar(TC[i % 6], false); m.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  traffic.push({ m, dir, x: -300 + i * 80 + Math.random() * 30, z: dir > 0 ? 2.6 : -2.6, v: 9 + Math.random() * 6 });
}
const peds = [];
for (let i = 0; i < 14; i++) {
  const g = buildHuman([0xb04a3a, 0x3a6ab0, 0x4a8a4a, 0xd0b040, 0x777777][i % 5]); scene.add(g);
  peds.push({ g, dir: i % 2 ? 1 : -1, x: -300 + i * 45, z: i % 3 ? -8.5 : 8.5, v: 1.3 + Math.random() * 0.6, ph: Math.random() * 6 });
}
let cops = [];
const syncCops = () => {
  const want = S.wanted ? Math.min(S.wanted + 1, 4) : 0;
  while (cops.length > want) scene.remove(cops.pop().mesh);
  while (cops.length < want) {
    const side = cops.length % 2 ? 1 : -1;
    cops.push({ mesh: buildCar(0, true), x: P.x + side * (90 + cops.length * 15), z: 3, rot: 0, v: 0 });
  }
};

// ====== المطر ======
const RN = 1500, rp = new Float32Array(RN * 3);
for (let i = 0; i < RN; i++) { rp[i * 3] = (Math.random() - .5) * 80; rp[i * 3 + 1] = Math.random() * 40; rp[i * 3 + 2] = (Math.random() - .5) * 80; }
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xbfd8ee, size: 0.18, transparent: true, opacity: 0.7 }));
rain.visible = false; rain.frustumCulled = false; scene.add(rain);

// ====== تحكم وصوت ======
const keys = {};
let actx, osc, gain, started = false;
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyR') { S.rain = !S.rain; rain.visible = S.rain; }
  if (e.code === 'KeyF') toggleFoot();
  if (e.code === 'KeyE') interact();
});
addEventListener('keyup', e => { keys[e.code] = false; });
document.querySelectorAll('[data-k]').forEach(b => {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); keys[k] = true; if (k === 'KeyE') interact(); if (k === 'KeyF') toggleFoot(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, e => { e.preventDefault(); keys[k] = false; }));
});
function startAudio() {
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    osc = actx.createOscillator(); gain = actx.createGain();
    osc.type = 'sawtooth'; gain.gain.value = 0.03; osc.connect(gain).connect(actx.destination); osc.start();
  } catch (e) {}
}
$('go').onclick = () => { $('start').style.display = 'none'; started = true; startAudio(); };

// ====== تفاعل ======
let near = null;
const toast = (t) => { const el = $('toast'); el.textContent = t; el.style.opacity = 1; clearTimeout(toast.h); toast.h = setTimeout(() => el.style.opacity = 0, 2400); };
function interact() {
  if (!near || !started) return;
  if (!S.foot && Math.abs(P.v) > 4) return toast('وقّف السيارة أول');
  const p = near;
  if (p.type === 'job' && !S.work) { S.work = 0.001; }
  else if (p.type === 'dealer') {
    const nx = S.car + 1;
    if (nx >= CARS.length) return toast('عندك أحسن سيارة');
    if (S.money < CARS[nx].price) return toast('ما عندكش فلوس كافية');
    S.money -= CARS[nx].price; S.car = nx; setCar(); save(); toast('شريت ' + CARS[nx].n);
  } else if (p.type === 'house') {
    if (S.house) return toast('الحوش حقك');
    if (S.money < HOUSE_PRICE) return toast('الحوش يبي ' + HOUSE_PRICE);
    S.money -= HOUSE_PRICE; S.house = true; save(); toast('مبروك، شريت حوش على الكورنيش');
  } else if (p.type === 'dark') {
    if (S.cool > 0) return toast('استنى شوية');
    S.money += 300 + ((Math.random() * 500) | 0); S.cool = 15; S.wanted = Math.min(5, S.wanted + 1); S.lose = 0; syncCops(); save();
    toast('سرقت! الشرطة جاية');
  }
}

// ====== التحديث ======
const clock = new THREE.Clock();
const SKY_D = new THREE.Color(0x9db4c2), SKY_N = new THREE.Color(0x0a1226), SKY_O = new THREE.Color(0xf0905a);
const sky = new THREE.Color();
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05), now = performance.now() / 1000;
  const car = CARS[S.car];
  if (started) {
    // سواقة
    const up = keys.KeyW || keys.ArrowUp, dn = keys.KeyS || keys.ArrowDown;
    const L = keys.KeyA || keys.ArrowLeft, R = keys.KeyD || keys.ArrowRight;
    if (S.foot) P.v *= 1 - 4 * dt; else if (up) P.v += car.acc * dt; else if (dn) P.v -= (P.v > 0 ? car.acc * 1.6 : car.acc * 0.5) * dt; else P.v *= 1 - 0.5 * dt;
    if (keys.Space) P.v *= 1 - 3 * dt;
    P.v = clamp(P.v, -9, car.max);
    P.rot += ((L ? 1 : 0) - (R ? 1 : 0)) * 1.9 * dt * clamp(Math.abs(P.v) / 7, 0, 1) * Math.sign(P.v || 1);
    P.x += Math.sin(P.rot) * P.v * dt; P.z += Math.cos(P.rot) * P.v * dt;
    if (P.z < -10 || P.z > 13) { P.z = clamp(P.z, -10, 13); P.v *= 0.9; }
    P.x = clamp(P.x, -330, 330);
    P.mesh.position.set(P.x, 0, P.z); P.mesh.rotation.y = P.rot;
    if (osc) { osc.frequency.value = 45 + Math.abs(P.v) * 5; gain.gain.value = S.foot ? 0 : 0.03; }
    W.mesh.visible = S.foot;
    if (S.foot) {
      const run = keys.ShiftLeft || keys.ShiftRight;
      W.rot += ((L ? 1 : 0) - (R ? 1 : 0)) * 2.4 * dt;
      W.v += (((up ? 1 : 0) - (dn ? 0.6 : 0)) * (run ? 8 : 4.2) - W.v) * Math.min(1, dt * 8);
      W.x = clamp(W.x + Math.sin(W.rot) * W.v * dt, -330, 330); W.z = clamp(W.z + Math.cos(W.rot) *