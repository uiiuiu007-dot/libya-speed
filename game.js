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
  wanted: 0, t: 0.15, rain: false, work: 0, cool: 0, catch: 0, lose: 0,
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
});

const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x8a7a5a, 0.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d0, 1); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, far: 400 });
scene.add(sun, sun.target);

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
const box = (w, h, d, c, x, y, z, o) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, o));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
};

// البحر والأرض والطريق
const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 700), mat(0x1b6b8a, { roughness: 0.15, metalness: 0.3 }));
sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.8, -350); scene.add(sea);
const land = new THREE.Mesh(new THREE.PlaneGeometry(1400, 400), mat(0xd9c9a3));
land.rotation.x = -Math.PI / 2; land.position.set(0, 0, 190); land.receiveShadow = true; scene.add(land);
box(700, 0.1, 12, 0x34383b, 0, 0.05, 0);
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
  if (e.code === 'KeyE') interact();
});
addEventListener('keyup', e => { keys[e.code] = false; });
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
  if (Math.abs(P.v) > 4) return toast('وقّف السيارة أول');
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
    if (up) P.v += car.acc * dt; else if (dn) P.v -= (P.v > 0 ? car.acc * 1.6 : car.acc * 0.5) * dt; else P.v *= 1 - 0.5 * dt;
    if (keys.Space) P.v *= 1 - 3 * dt;
    P.v = clamp(P.v, -9, car.max);
    P.rot += ((L ? 1 : 0) - (R ? 1 : 0)) * 1.9 * dt * clamp(Math.abs(P.v) / 7, 0, 1) * Math.sign(P.v || 1);
    P.x += Math.sin(P.rot) * P.v * dt; P.z += Math.cos(P.rot) * P.v * dt;
    if (P.z < -10 || P.z > 13) { P.z = clamp(P.z, -10, 13); P.v *= 0.9; }
    P.x = clamp(P.x, -330, 330);
    P.mesh.position.set(P.x, 0, P.z); P.mesh.rotation.y = P.rot;
    if (osc) osc.frequency.value = 45 + Math.abs(P.v) * 5;

    // أقرب مكان
    near = null; let bd = 6.5;
    PLACES.forEach(p => { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; near = p; } });
    S.cool = Math.max(0, S.cool - dt);
    if (S.work) {
      if (!near || near.type !== 'job' || Math.abs(P.v) > 3) { S.work = 0; toast('لغيت الشغل'); }
      else {
        S.work += dt;
        if (S.work >= 4) { S.work = 0; S.money += near.pay; save(); toast('+' + near.pay + ' د.ل'); }
      }
    }

    // الشرطة
    let minD = 1e9;
    cops.forEach(c => {
      const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz); minD = Math.min(minD, d);
      c.rot += clamp(ang(Math.atan2(dx, dz) - c.rot), -2.4 * dt, 2.4 * dt);
      c.v += (Math.min(car.max * 0.85, 22 + S.wanted * 4) - c.v) * Math.min(1, dt * 0.8);
      c.x += Math.sin(c.rot) * c.v * dt; c.z = clamp(c.z + Math.cos(c.rot) * c.v * dt, -10, 13);
      c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.rot;
      const f = Math.floor(now * 8) % 2;
      c.mesh.userData.r.material.emissiveIntensity = f; c.mesh.userData.b.material.emissiveIntensity = 1 - f;
    });
    if (S.wanted) {
      S.catch = minD < 5 && Math.abs(P.v) < 12 ? S.catch + dt : Math.max(0, S.catch - dt);
      S.lose = minD > 140 ? S.lose + dt : 0;
      if (S.catch > 1.5) { S.money = Math.floor(S.money * 0.7); S.wanted = 0; S.catch = 0; P.x = 0; P.z = 3; P.v = 0; syncCops(); save(); toast('انمسكت! دفعت غرامة'); }
      else if (S.lose > 6) { S.wanted = 0; syncCops(); toast('هربت من الشرطة'); }
    }

    // كاميرا
    const fx = Math.sin(P.rot), fz = Math.cos(P.rot);
    const tp = new THREE.Vector3(P.x - fx * 11, 5.5, P.z - fz * 11);
    camera.position.lerp(tp, 1 - Math.pow(0.001, dt));
    camera.lookAt(P.x + fx * 6, 1.5, P.z + fz * 6);
  }

  // نهار/ليل
  S.t = (S.t + dt / 240) % 1;
  const sy = Math.sin(S.t * Math.PI * 2);
  sun.position.set(P.x + Math.cos(S.t * Math.PI * 2) * 120, Math.max(sy, 0.02) * 120, P.z + 40);
  sun.target.position.set(P.x, 0, P.z);
  sun.intensity = clamp(sy * 1.3, 0, 1) * (S.rain ? 0.4 : 1);
  hemi.intensity = 0.12 + clamp(sy + 0.2, 0, 1) * 0.55;
  sky.copy(SKY_N).lerp(SKY_D, clamp((sy + 0.15) / 0.5, 0, 1));
  const dusk = clamp(1 - Math.abs(sy - 0.05) / 0.22, 0, 1) * 0.55; sky.lerp(SKY_O, dusk);
  if (S.rain) sky.multiplyScalar(0.7);
  const night = clamp(0.5 - sy * 3, 0, 1);
  winMats.forEach(m => m.emissiveIntensity = night * 1.4);
  if (P.hl) P.hl.intensity = night * 3;
  scene.background = sky; scene.fog.color.copy(sky); scene.fog.far = S.rain ? 200 : 420;
  sea.material.color.setHex(0x1b6b8a).multiplyScalar(0.35 + clamp(sy + 0.2, 0, 1) * 0.65);

  if (S.rain) {
    const a = rainGeo.attributes.position;
    for (let i = 0; i < RN; i++) { let y = a.getY(i) - 40 * dt; if (y < 0) y += 40; a.setY(i, y); }
    a.needsUpdate = true; rain.position.set(camera.position.x, camera.position.y - 6, camera.position.z);
  }

  // واجهة
  const hr = (S.t * 24 + 6) % 24;
  $('money').textContent = S.money;
  $('speed').textContent = Math.round(Math.abs(P.v) * 3.6);
  $('stars').textContent = '★'.repeat(S.wanted);
  $('info').textContent = `${CARS[S.car].n} · ${String(Math.floor(hr)).padStart(2, '0')}:${String(Math.floor((hr % 1) * 60)).padStart(2, '0')}${S.house ? ' · عندك حوش' : ''}`;
  let msg = '';
  if (near) {
    const nx = CARS[S.car + 1];
    msg = near.type === 'job' ? `اضغط E: اشتغل في ${near.n} (+${near.pay})`
      : near.type === 'dealer' ? (nx ? `اضغط E: اشري ${nx.n} بـ ${nx.price}` : 'عندك أحسن سيارة')
      : near.type === 'house' ? (S.house ? 'الحوش حقك' : `اضغط E: اشري حوش بـ ${HOUSE_PRICE}`)
      : 'اضغط E: اسرق (خطر)';
  }
  $('ptext').textContent = msg;
  $('bar').style.display = S.work ? 'block' : 'none';
  $('bar').firstChild.style.width = (S.work / 4 * 100) + '%';
  renderer.render(scene, camera);
}
camera.position.set(-10, 6, 3);
loop();
})();



    