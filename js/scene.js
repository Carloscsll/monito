// Moñito · escena 3D (Three.js)
import * as THREE from 'three';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase.js';
import { CustomWiggle } from 'gsap/CustomWiggle.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
gsap.registerPlugin(CustomEase, CustomWiggle);
CustomWiggle.create('quake', { wiggles: 9, type: 'easeOut' });
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;

export const MOODS = {
  pine:  { top: '#0b2a30', bottom: '#4f8077', fog: '#2f5f5a', tree: ['#1d5a44', '#2a6c52'], snow: false, warm: '#ffb866', aurora: ['#3dffb0', '#7a5cff'] },
  snowy: { top: '#0f1d36', bottom: '#5d7ea0', fog: '#46658a', tree: ['#2b5f51', '#37705f'], snow: true,  warm: '#ffd08a', aurora: ['#5cffc8', '#4f9dff'] },
  blush: { top: '#2e1736', bottom: '#d48a92', fog: '#a2627a', tree: ['#d9879c', '#e9a7b8'], snow: false, warm: '#ffc59a', aurora: ['#ff8fd0', '#ffd27a'] },
  night: { top: '#050b1c', bottom: '#22356a', fog: '#18284f', tree: ['#173b5e', '#215073'], snow: true,  warm: '#ffd36b', aurora: ['#42ffb4', '#b06cff'] },
};
export const SHAPES = { cube: [1, .9, 1], tall: [.72, 1.38, .72], flat: [1.32, .5, 1.02], round: [1.12, .86, 1.12] };

/* ---------- tweens ---------- */
const tweens = [];
export const ease = {
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  back: t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  lin: t => t,
};
function tween(sec, fn, e = ease.io) {
  return new Promise(res => tweens.push({ t0: performance.now(), d: reduce ? 1 : sec * 1000, fn, e, res }));
}
const wait = s => new Promise(r => setTimeout(r, reduce ? 0 : s * 1000));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- textures ---------- */
const texCache = new Map();
function patternTex(color, pattern) {
  const key = color + pattern;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, 256, 256);
  const light = new THREE.Color(color).getHSL({}).l > .72;
  x.fillStyle = light ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.5)';
  if (pattern === 'stripes') { x.save(); x.translate(128, 128); x.rotate(Math.PI / 4); for (let i = -260; i < 260; i += 36) x.fillRect(i, -260, 14, 520); x.restore(); }
  if (pattern === 'dots') for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(16 + i * 32 + (j % 2) * 16, 16 + j * 32, 6, 0, 7); x.fill(); }
  if (pattern === 'checks') for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 32, j * 32, 32, 32);
  if (pattern === 'stars') for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) star2d(x, 26 + i * 51 + (j % 2) * 25, 26 + j * 51, 11);
  if (pattern === 'zig') { x.lineWidth = 9; x.strokeStyle = x.fillStyle; for (let j = 0; j < 6; j++) { x.beginPath(); for (let i = 0; i <= 8; i++) x.lineTo(i * 32, j * 44 + 14 + (i % 2 ? 16 : 0)); x.stroke(); } }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  texCache.set(key, t); return t;
}
function star2d(x, cx, cy, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); }
function dotTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t;
}
function letterTex(text, from) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 360; const x = c.getContext('2d');
  x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, 512, 360);
  x.strokeStyle = 'rgba(160,130,100,.25)'; for (let y = 70; y < 360; y += 34) { x.beginPath(); x.moveTo(24, y); x.lineTo(488, y); x.stroke(); }
  x.fillStyle = '#3a2c24'; x.font = '600 30px Caveat, cursive';
  const words = String(text).split(/\s+/); let line = '', y = 62;
  for (const w of words) { if (x.measureText(line + w).width > 440) { x.fillText(line, 32, y); line = ''; y += 34; if (y > 300) break; } line += w + ' '; }
  if (y <= 300) x.fillText(line, 32, y);
  x.textAlign = 'right'; x.fillText('— ' + (from || ''), 480, 340);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- gift ---------- */
function giftMaterial(s) {
  const map = patternTex(s.color, s.pattern || 'solid');
  if (s.finish === 'metal') return new THREE.MeshStandardMaterial({ map, metalness: .92, roughness: .28 });
  if (s.finish === 'holo') return new THREE.MeshPhysicalMaterial({ map, metalness: .55, roughness: .16, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [180, 820], clearcoat: 1 });
  if (s.finish === 'gloss') return new THREE.MeshPhysicalMaterial({ map, roughness: .22, clearcoat: 1, clearcoatRoughness: .08 });
  return new THREE.MeshStandardMaterial({ map, roughness: .82 });
}
const ribbonMat = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .32, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: .4, metalness: .1 });
const geoCache = new Map();
const cgeo = (k, f) => geoCache.get(k) || (geoCache.set(k, f()), geoCache.get(k));

export function buildGift(s) {
  const [w, h, d] = SHAPES[s.shape] || SHAPES.cube;
  const g = new THREE.Group(), mat = giftMaterial(s), rib = ribbonMat(s.ribbon || '#ffd54a');
  const lidH = Math.min(.2, h * .24), bodyH = h - lidH, round = s.shape === 'round';
  const shadow = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const body = shadow(new THREE.Mesh(round ? cgeo('cb' + w + bodyH, () => new THREE.CylinderGeometry(w / 2, w / 2, bodyH, 48)) : cgeo('bb' + w + bodyH + d, () => new RoundedBoxGeometry(w, bodyH, d, 4, .04)), mat));
  body.position.y = bodyH / 2; g.add(body);
  const ribs = new THREE.Group(); g.add(ribs);
  const bw = .13;
  ribs.add(shadow(new THREE.Mesh(new THREE.BoxGeometry(bw, bodyH + .004, d + .02), rib)), shadow(new THREE.Mesh(new THREE.BoxGeometry(w + .02, bodyH + .004, bw), rib)));
  ribs.children.forEach(m => m.position.y = bodyH / 2);
  ribs.position.y = 0;
  const lidG = new THREE.Group(); lidG.position.y = bodyH + lidH / 2; g.add(lidG);
  const lid = shadow(new THREE.Mesh(round ? new THREE.CylinderGeometry(w / 2 + .04, w / 2 + .04, lidH, 48) : new RoundedBoxGeometry(w + .07, lidH, d + .07, 4, .04), mat));
  lidG.add(lid);
  const lidRibs = [shadow(new THREE.Mesh(new THREE.BoxGeometry(bw, lidH + .012, d + .09), rib)), shadow(new THREE.Mesh(new THREE.BoxGeometry(w + .09, lidH + .012, bw), rib))]; lidG.add(...lidRibs);
  const bow = new THREE.Group(); bow.position.y = lidH / 2; lidG.add(bow);
  const loop = cgeo('loop', () => new THREE.TorusGeometry(.2, .058, 14, 40));
  for (const sx of [-1, 1]) {
    const m = shadow(new THREE.Mesh(loop, rib)); m.scale.set(1.05, .72, .9); m.position.set(sx * .19, .13, 0); m.rotation.set(0, sx * .35, sx * -.45); bow.add(m);
    const tail = shadow(new THREE.Mesh(cgeo('tail', () => new THREE.BoxGeometry(.09, .3, .02)), rib)); tail.position.set(sx * .1, .02, .12); tail.rotation.set(-1.2, 0, sx * .5); bow.add(tail);
  }
  const knot = shadow(new THREE.Mesh(cgeo('knot', () => new THREE.SphereGeometry(.085, 20, 16)), rib)); knot.position.y = .1; knot.scale.set(1, .85, .9); bow.add(knot);
  bow.scale.setScalar(Math.min(w, d) * .95);
  const card = new THREE.Mesh(cgeo('card' + w, () => new THREE.PlaneGeometry(w * .5, .42)), new THREE.MeshStandardMaterial({ color: '#fbf6ea', roughness: .9, side: THREE.DoubleSide }));
  card.position.set(0, bodyH + .1, 0); card.rotation.set(-.25, .2, .05); card.visible = false; g.add(card);
  g.userData = { w, h, d, lidH, bodyH, body, ribs, lidRibs, lidG, bow, card, spec: s, hover: 0, lift: 0, pop: 1 };
  return g;
}
function setOpenedLook(g, opened) {
  const u = g.userData;
  u.bow.visible = !opened; u.card.visible = opened;
  u.lidG.position.set(opened ? u.w / 2 + u.lidH / 2 + .08 : 0, opened ? u.w * .47 + .03 : u.bodyH + u.lidH / 2, opened ? .05 : 0);
  u.lidG.rotation.set(0, 0, opened ? 1.36 : 0);
}
function disposeTree(o) { const keep = new Set(geoCache.values()); o.traverse(m => { if (m.geometry && !keep.has(m.geometry)) m.geometry.dispose(); }); }

/* ---------- scene ---------- */
export function createScene(container, labelLayer) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  const labels = new CSS2DRenderer({ element: labelLayer });

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .45;

  const camera = new THREE.PerspectiveCamera(38, 1, .1, 200);
  const HOME = { pos: new THREE.Vector3(0, 5.2, 15.5), target: new THREE.Vector3(0, 2.5, 0) };
  camera.position.copy(HOME.pos);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(HOME.target); controls.enableDamping = true; controls.dampingFactor = .06;
  controls.enablePan = false; controls.minDistance = 7; controls.maxDistance = 24;
  controls.minPolarAngle = .55; controls.maxPolarAngle = 1.48;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = .45;

  // sky dome
  const skyGeo = new THREE.SphereGeometry(90, 32, 16);
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying float h; void main(){ float t = smoothstep(-.25,.7,h); gl_FragColor = vec4(mix(bottom, top, t),1.);\n#include <colorspace_fragment>\n}' });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
  scene.fog = new THREE.Fog('#2f5f5a', 26, 70);

  // aurora boreal: cortinas de luz con ruido, alrededor del cielo
  const auroraMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { time: { value: 0 }, c1: { value: new THREE.Color('#3dffb0') }, c2: { value: new THREE.Color('#7a5cff') }, amount: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float time; uniform vec3 c1; uniform vec3 c2; uniform float amount; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * n(p); p *= 2.03; a *= .5; } return v; }
      void main(){
        float x = vUv.x * 9.;
        float bend = fbm(vec2(x * .35, time * .05)) * 1.6;
        float band = fbm(vec2(x * .6 + time * .03, time * .07));
        float y = vUv.y;
        float base = .18 + band * .35;
        float curtain = smoothstep(base - .06, base + .02, y) * exp(-(y - base) * 3.2);
        float rays = pow(n(vec2((x + bend) * 26., time * .25)), 3.) * 1.5 + pow(n(vec2((x + bend) * 70., time * .4)), 4.) * .8 + .08;
        float flicker = .75 + .25 * sin(time * .9 + x * 2.);
        float edge = smoothstep(0., .12, vUv.x) * smoothstep(1., .88, vUv.x);
        vec3 col = mix(c1, c2, smoothstep(base, base + .55, y));
        float a = curtain * rays * flicker * band * 2.2 * amount;
        gl_FragColor = vec4(col * a, 1.0);
        #include <colorspace_fragment>
      }` });
  const aurora = new THREE.Mesh(new THREE.CylinderGeometry(78, 78, 40, 128, 1, true, 0, Math.PI * 2), auroraMat);
  aurora.position.y = 15; aurora.renderOrder = -1; scene.add(aurora);

  // sky stars
  { const n = 400, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, y = .15 + Math.random() * .85, r = Math.sqrt(1 - y * y); p.set([Math.cos(a) * r * 80, y * 80, Math.sin(a) * r * 80], i * 3); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    scene.add(new THREE.Points(gg, new THREE.PointsMaterial({ size: .5, color: '#ffffff', map: dotTex(), transparent: true, opacity: .8, depthWrite: false, fog: false }))); }

  // lights
  const hemi = new THREE.HemisphereLight('#b8d7ff', '#2a3b35', .5); scene.add(hemi);
  const moon = new THREE.DirectionalLight('#cfe0ff', 1.25); moon.position.set(-7, 14, 9); moon.castShadow = true;
  moon.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); moon.shadow.bias = -.0005; moon.shadow.radius = 4;
  scene.add(moon);
  const warm = new THREE.PointLight('#ffb866', 14, 10, 1.8); warm.position.set(0, 2.2, 0); scene.add(warm);
  const fill = new THREE.PointLight('#ffd9a8', 8, 9, 1.8); fill.position.set(2, 1.2, 4); scene.add(fill);
  // luz de escenario: ilumina el regalo que se está abriendo
  const stage = new THREE.SpotLight('#fff4e2', 0, 14, .8, .8, 1.2); scene.add(stage, stage.target);

  // island
  const world = new THREE.Group(); scene.add(world);
  const snowMat = new THREE.MeshStandardMaterial({ color: '#d7e2e4', roughness: .95 });
  // destellos de escarcha: celdas al azar que brillan según el ángulo de la cámara
  const glitter = { value: 0 };
  snowMat.onBeforeCompile = sh => {
    sh.uniforms.gTime = glitter;
    sh.vertexShader = 'varying vec3 vGW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform float gTime; varying vec3 vGW;\nfloat gh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\n' +
      sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      { vec3 cell = floor(vGW * 26.); float r = gh(cell);
        vec3 vd = normalize(cameraPosition - vGW);
        float tw = pow(max(0., sin(gTime * 1.7 + r * 80. + dot(vd, vec3(5.1, 3.7, 4.3)) * 3.)), 30.);
        gl_FragColor.rgb += vec3(1., .97, .9) * step(.955, r) * tw * 4.5; }`);
  };
  const islandGeo = new THREE.CylinderGeometry(6.2, 5.6, 1, 96, 3);
  { const pos = islandGeo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); if (v.y > .45) { const r = Math.hypot(v.x, v.z); v.y += .08 * Math.sin(v.x * 1.3) * Math.cos(v.z * 1.1) * (r / 6); } pos.setXYZ(i, v.x, v.y, v.z); } islandGeo.computeVertexNormals(); }
  const island = new THREE.Mesh(islandGeo, snowMat); island.position.y = -.5; island.receiveShadow = true; world.add(island);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(5.62, 4.6, 1.4, 96), new THREE.MeshStandardMaterial({ color: '#3d4c49', roughness: 1 })); rim.position.y = -1.7; world.add(rim);
  // scenery
  const pineMat = new THREE.MeshStandardMaterial({ color: '#1e4a3c', roughness: .8 });
  const capMat = snowMat;
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + .3, r = 5.1 + rnd() * .5; if (Math.abs(Math.sin(a)) > .9 && Math.cos(a) > -2 && Math.sin(a) > 0) continue;
    const t = new THREE.Group(), s = .45 + rnd() * .35;
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.9 - k * .22, 1.1, 24), pineMat); c.position.y = .7 + k * .55; c.castShadow = true; t.add(c); const cap = new THREE.Mesh(new THREE.ConeGeometry(.42 - k * .1, .38, 24), capMat); cap.position.y = .7 + k * .55 + .38; t.add(cap); }
    t.scale.setScalar(s); t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r * .95); world.add(t);
  }
  for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = 3 + rnd() * 2.8; const m = new THREE.Mesh(new THREE.SphereGeometry(.4 + rnd() * .5, 20, 12), snowMat); m.scale.y = .28; m.position.set(Math.cos(a) * r, .02, Math.sin(a) * r); m.receiveShadow = true; world.add(m); }
  const lanterns = [];
  for (const [x, z] of [[-4.2, 2.6], [4.4, 1.6], [-2.4, -4.4]]) {
    const l = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, 1.6, 10), new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: .5, metalness: .6 })); pole.position.y = .8; pole.castShadow = true; l.add(pole);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc46b').multiplyScalar(4), toneMapped: false })); glow.position.y = 1.7; l.add(glow);
    l.position.set(x, 0, z); world.add(l); lanterns.push(glow);
  }

  // árbol: lo diseña el dueño y crece con cada regalo
  let tree = null, bulbs = null, bulbData = [], star = null, mood = 'pine', garland = null, ornGroup = null, topperLit = 0;
  let look = { shape: 'classic', foliage: '#1d5a44', topper: 'star', lights: 'warm' }, growN = 0, growList = [];
  const BASE = .75;
  const SHAPES_T = {
    classic: { tiers: 6, step: .78, r: 2.35, h: 1.55, kind: 'cone' },
    slim:    { tiers: 7, step: .74, r: 1.7,  h: 1.45, kind: 'cone' },
    plump:   { tiers: 4, step: .98, r: 2.75, h: 1.9,  kind: 'cone' },
    layered: { tiers: 8, step: .56, r: 2.3,  h: .4,   kind: 'disc' },
  };
  let SH = SHAPES_T.classic;
  const topY = () => BASE + SH.step * SH.tiers;
  // punta real del último piso: la estrella se apoya ahí, no atravesada por el cono
  const tipY = () => BASE + SH.step * (SH.tiers - 1) + SH.h * (SH.kind === 'disc' ? 1 : .9);
  const radiusAt = y => { const t = (y - BASE) / (SH.step * SH.tiers); return Math.max(.12, SH.r * (1 - t) + .15); };
  // radio de la superficie donde van luces y adornos
  const surfR = (y, k = .9, add = .1) => { if (SH.kind !== 'disc') return radiusAt(y) * k + add; const i = Math.max(0, Math.min(SH.tiers - 1, Math.floor((y - BASE) / SH.step))); return (radiusAt(BASE + i * SH.step) + .15) * .96 + .07; };
  const LIGHTS = { warm: ['#ffd88a', '#fff1d0', '#ffc46b'], multi: ['#ff5a4a', '#ffd25e', '#6fb5ff', '#ff9ccc', '#8affc1', '#fff2d6'], cold: ['#bfe3ff', '#ffffff', '#8fc8ff'], pink: ['#ff9ccc', '#ffd0e6', '#ff6fae'] };
  function topperShape(kind) {
    const sh = new THREE.Shape();
    if (kind === 'heart') { sh.moveTo(0, -.42); sh.bezierCurveTo(-.55, -.05, -.42, .42, 0, .2); sh.bezierCurveTo(.42, .42, .55, -.05, 0, -.42); }
    else if (kind === 'moon') { sh.absarc(0, 0, .44, Math.PI * .3, Math.PI * 1.7, false); sh.absarc(.18, 0, .34, Math.PI * 1.62, Math.PI * .38, true); }
    else { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, rr = i % 2 ? .2 : .46; const p = [Math.cos(a) * rr, Math.sin(a) * rr]; i ? sh.lineTo(...p) : sh.moveTo(...p); } sh.closePath(); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelThickness: .05, bevelSize: .04, bevelSegments: 3 }); g.center(); return g;
  }
  function buildTopper(kind) {
    const mat = new THREE.MeshStandardMaterial({ color: kind === 'bow' ? '#e0453a' : kind === 'heart' ? '#ff6f91' : '#ffd66b', metalness: kind === 'bow' ? .2 : .7, roughness: .3, emissive: kind === 'bow' ? '#ff3b2f' : kind === 'heart' ? '#ff4f7a' : '#ffb53a', emissiveIntensity: 0 });
    let m;
    if (kind === 'bow') {
      m = new THREE.Group(); m.material = mat;
      for (const s of [-1, 1]) { const loop = new THREE.Mesh(new THREE.TorusGeometry(.2, .07, 12, 32), mat); loop.scale.set(1.25, .9, 1); loop.position.x = s * .22; loop.rotation.z = s * .35; m.add(loop); const tail = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, .42, 10), mat); tail.position.set(s * .12, -.22, 0); tail.rotation.z = s * .45; m.add(tail); }
      m.add(new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), mat));
    } else m = new THREE.Mesh(topperShape(kind), mat);
    m.userData.mat = mat; return m;
  }
  function buildTree(style, lk = look) {
    if (tree) { world.remove(tree); disposeTree(tree); }
    const M = MOODS[style] || MOODS.pine; mood = style; look = { ...look, ...lk }; SH = SHAPES_T[look.shape] || SHAPES_T.classic;
    tree = new THREE.Group();
    const base = new THREE.Color(look.foliage), light = base.clone().offsetHSL(0, 0, .06);
    const mats = [base, light].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .62, metalness: .05 }));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.28, .36, 1, 20), new THREE.MeshStandardMaterial({ color: '#5a3a26', roughness: .9 })); trunk.position.y = .45; trunk.castShadow = true; tree.add(trunk);
    for (let i = 0; i < SH.tiers; i++) {
      const y = BASE + i * SH.step, r = radiusAt(y) + .15;
      if (SH.kind === 'disc') {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(r * .92, r, SH.h, 64), mats[i % 2]); d.position.y = y + SH.h / 2; d.castShadow = d.receiveShadow = true; tree.add(d);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(r * .99, .05, 10, 64), M.snow ? snowMat : mats[(i + 1) % 2]); rim.rotation.x = Math.PI / 2; rim.position.y = y + .02; tree.add(rim);
        if (M.snow) { const top = new THREE.Mesh(new THREE.CylinderGeometry(r * .9, r * .9, .05, 64), snowMat); top.position.y = y + SH.h + .02; tree.add(top); }
      } else {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, SH.h, 56, 1), mats[i % 2]); cone.position.y = y + SH.h * .4; cone.rotation.y = i * .4; cone.castShadow = true; cone.receiveShadow = true; tree.add(cone);
        const skirt = new THREE.Mesh(new THREE.TorusGeometry(r * .97, .07, 10, 64), M.snow ? snowMat : mats[(i + 1) % 2]); skirt.rotation.x = Math.PI / 2; skirt.position.y = y - .14; skirt.castShadow = true; tree.add(skirt);
        if (M.snow) { const cap = new THREE.Mesh(new THREE.ConeGeometry(r * .42, SH.h * .4, 40), snowMat); cap.position.y = y + SH.h * .71; tree.add(cap); }
      }
    }
    // luces en espiral: empiezan apagadas
    const N = mobile ? 120 : 170, pal = LIGHTS[look.lights] || LIGHTS.warm;
    bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), N);
    bulbData = []; const mtx = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      const t = i / N; let y = BASE + .15 + t * (SH.step * SH.tiers - .25); if (SH.kind === 'disc') { const ti = Math.min(SH.tiers - 1, Math.floor((y - BASE) / SH.step)); y = BASE + ti * SH.step + SH.h * .5; } const a = t * Math.PI * 2 * 7.5, r = surfR(y);
      mtx.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r); bulbs.setMatrixAt(i, mtx);
      const c = new THREE.Color(pal[i % pal.length]); bulbData.push({ c, ph: rnd() * 6.28, sp: .8 + rnd() * 2, on: 0, to: 0, t });
      bulbs.setColorAt(i, c);
    }
    tree.add(bulbs);
    // guirnalda: espiral dorada que se dibuja sola
    const pts = []; for (let i = 0; i <= 200; i++) { const t = i / 200, y = BASE + .3 + t * (SH.step * SH.tiers - .7), a = -t * Math.PI * 2 * 3.2; const r = surfR(y, .93, .12); pts.push(new THREE.Vector3(Math.cos(a) * r, y - .1, Math.sin(a) * r)); }
    const gGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, .04, 8, false);
    garland = new THREE.Mesh(gGeo, new THREE.MeshStandardMaterial({ color: '#e9c46a', metalness: .9, roughness: .25, emissive: '#7a5410', emissiveIntensity: .4 }));
    garland.userData.full = gGeo.index.count; garland.userData.show = 0; gGeo.setDrawRange(0, 0); tree.add(garland);
    ornGroup = new THREE.Group(); tree.add(ornGroup);
    star = buildTopper(look.topper); star.position.y = tipY() + .38; tree.add(star);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: '#ffcf70', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(1.7); star.add(halo); star.userData.halo = halo;
    world.add(tree);
    gsap.fromTo(tree.scale, { x: .001, y: .001, z: .001 }, { x: growScale(growN), y: growScale(growN), z: growScale(growN), duration: 1.5, ease: 'elastic.out(1,.6)' });
    gsap.fromTo(star.rotation, { y: -Math.PI * 3 }, { y: 0, duration: 1.8, ease: 'power3.out' });
    skyMat.uniforms.top.value.set(M.top); skyMat.uniforms.bottom.value.set(M.bottom); scene.fog.color.set(M.fog);
    warm.color.set(M.warm);
    gsap.to(auroraMat.uniforms.c1.value, { r: new THREE.Color(M.aurora[0]).r, g: new THREE.Color(M.aurora[0]).g, b: new THREE.Color(M.aurora[0]).b, duration: 1.4 });
    gsap.to(auroraMat.uniforms.c2.value, { r: new THREE.Color(M.aurora[1]).r, g: new THREE.Color(M.aurora[1]).g, b: new THREE.Color(M.aurora[1]).b, duration: 1.4 });
    applyGrowth(growList, growN, true);
  }
  // etapas: 1 primer adorno · 3 luces · 5 guirnalda · 8 punta encendida · 12 tamaño completo
  const growScale = n => .48 + .66 * (1 - Math.exp(-n / 7.5));
  const orbGeos = { round: new THREE.SphereGeometry(.15, 24, 16), cube: new THREE.BoxGeometry(.22, .22, .22), tall: new THREE.SphereGeometry(.12, 20, 16).scale(1, 1.7, 1), flat: new THREE.CylinderGeometry(.17, .17, .07, 24).rotateX(Math.PI / 2) };
  Object.values(orbGeos).forEach(g => geoCache.set('orb' + g.uuid, g));
  let lastGrowN = -1;
  function applyGrowth(list, n, instant) {
    if (!tree) return;
    const prev = ornGroup.children.length;
    // un adorno por regalo, con el color, forma y acabado de su caja
    ornGroup.children.slice().forEach(o => { if (!list.find(g => g.id === o.userData.id)) ornGroup.remove(o); });
    list.slice(0, 60).forEach((g, i) => {
      if (ornGroup.children.find(o => o.userData.id === g.id)) return;
      const h = hashStr(g.id), fy = (i * .381966 + (h % 97) / 970) % 1, y = BASE + .3 + fy * (SH.step * SH.tiers - .9), a = i * 2.39996 + (h % 360) / 57, r = surfR(y, .88, .06) + (SH.kind === 'disc' ? .08 : 0);
      const fin = g.finish || 'gloss';
      const mat = fin === 'holo' ? new THREE.MeshPhysicalMaterial({ color: g.color, metalness: .3, roughness: .15, iridescence: 1, iridescenceIOR: 1.6 }) : new THREE.MeshPhysicalMaterial({ color: g.color, metalness: fin === 'metal' ? .9 : .4, roughness: fin === 'matte' ? .6 : .18, clearcoat: fin === 'matte' ? 0 : 1 });
      const o = new THREE.Mesh(orbGeos[g.shape] || orbGeos.round, mat); o.position.set(Math.cos(a) * r, y - .05, Math.sin(a) * r); o.rotation.y = -a; o.castShadow = true; o.userData.id = g.id;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .05, 10), new THREE.MeshStandardMaterial({ color: g.ribbon || '#d4af37', metalness: .8, roughness: .3 })); cap.position.y = (g.shape === 'tall' ? .2 : .15); o.add(cap);
      ornGroup.add(o);
      if (!instant) { o.scale.setScalar(.001); gsap.to(o.scale, { x: 1, y: 1, z: 1, duration: .9, delay: .2 + (i - prev) * .12, ease: 'elastic.out(1,.45)' }); }
    });
    const lightsOn = n >= 3, garlandOn = n >= 5, topOn = n >= 8;
    bulbData.forEach(b => b.to = lightsOn ? 1 : 0);
    if (instant) bulbData.forEach(b => b.on = b.to);
    else if (lightsOn) bulbData.forEach(b => { if (b.on < .5) { gsap.to(b, { on: 1, duration: .4, delay: b.t * 1.6 }); } });
    const gTo = garlandOn ? garland.userData.full : 0;
    if (instant) { garland.userData.show = gTo; garland.geometry.setDrawRange(0, gTo); }
    else gsap.to(garland.userData, { show: gTo, duration: 2.2, ease: 'power2.inOut', onUpdate: () => garland.geometry.setDrawRange(0, Math.floor(garland.userData.show / 3) * 3) });
    gsap.to(star.userData.mat, { emissiveIntensity: topOn ? 2.4 : 0, duration: instant ? 0 : 1.4 });
    gsap.to(star.userData.halo.material, { opacity: topOn ? .32 : 0, duration: instant ? 0 : 1.4 });
    topperLit = topOn ? 1 : 0;
    const sc = growScale(n); if (!instant) gsap.to(tree.scale, { x: sc, y: sc, z: sc, duration: 1.8, ease: 'elastic.out(1,.55)' });
    if (!instant && n > lastGrowN && lastGrowN >= 0) { const top = topY() * sc; setTimeout(() => { sparkle(new THREE.Vector3(0, top * .55, 0), '#ffe7a6', 90, 3.2, 1.6); sparkle(new THREE.Vector3(0, top + .6, 0), '#ffffff', 40, 2, 1.2) }, 350) }
    lastGrowN = n;
  }
  function growTo(list, n, instant) {
    const changed = n !== growN || list.length !== growList.length; growList = list; growN = n;
    if (changed || instant) applyGrowth(list, n, instant);
  }

  // ---------- Moñito, la mascota ----------
  const mascot = new THREE.Group(), mBody = new THREE.Group(); mascot.add(mBody);
  const MASCOT_HOME = new THREE.Vector3(-4.5, 2.3, 1.7);
  {
    const red = new THREE.MeshPhysicalMaterial({ color: '#e0453a', roughness: .38, clearcoat: .8, clearcoatRoughness: .3, sheen: .4, sheenColor: new THREE.Color('#ffb0a8') });
    const dark = new THREE.MeshPhysicalMaterial({ color: '#b8302a', roughness: .4, clearcoat: .6 });
    mascot.userData.loops = [];
    for (const sd of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.x = sd * .12; mBody.add(pivot);
      const loop = new THREE.Mesh(new THREE.TorusGeometry(.3, .13, 18, 48), red); loop.scale.set(1.35, .95, 1); loop.position.x = sd * .38; loop.rotation.z = sd * .28; loop.castShadow = true; pivot.add(loop);
      mascot.userData.loops.push(pivot);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .5, 6, 12), red); tail.position.set(sd * .17, -.42, 0); tail.rotation.z = sd * .42; tail.castShadow = true; mBody.add(tail);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(.27, 32, 24), dark); knot.scale.set(1, .95, .85); mBody.add(knot);
    const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .25 }), black = new THREE.MeshStandardMaterial({ color: '#141414', roughness: .2 });
    mascot.userData.eyes = [];
    for (const sd of [-1, 1]) {
      const eye = new THREE.Group(); eye.position.set(sd * .1, .04, .2);
      const w = new THREE.Mesh(new THREE.SphereGeometry(.07, 20, 14), white); eye.add(w);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(.04, 16, 12), black); pu.position.z = .045; eye.add(pu);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(.013, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })); gl.position.set(.015, .02, .08); eye.add(gl);
      knot.add(eye); mascot.userData.eyes.push(eye);
      const cheek = new THREE.Mesh(new THREE.CircleGeometry(.04, 16), new THREE.MeshBasicMaterial({ color: '#ff8f8f', transparent: true, opacity: .7 })); cheek.position.set(sd * .17, -.07, .225); cheek.rotation.y = sd * .5; knot.add(cheek);
    }
    const smile = new THREE.Mesh(new THREE.TorusGeometry(.045, .012, 8, 20, Math.PI), black); smile.rotation.z = Math.PI; smile.position.set(0, -.06, .235); knot.add(smile); mascot.userData.smile = smile;
    mascot.position.copy(MASCOT_HOME); mascot.scale.setScalar(1); world.add(mascot);
  }
  const bubbleWrap = document.createElement('div'), bubbleEl = document.createElement('div'); bubbleEl.className = 'say'; bubbleWrap.append(bubbleEl); const bubble = new CSS2DObject(bubbleWrap); bubble.position.set(0, .95, 0); mascot.add(bubble);
  let sayT = null, bdx = 0;
  function say(text, ms = 4200) {
    clearTimeout(sayT); bubbleEl.textContent = text; bubbleEl.classList.remove('on'); void bubbleEl.offsetWidth; bubbleEl.classList.add('on');
    if (ms) sayT = setTimeout(() => bubbleEl.classList.remove('on'), ms);
  }
  function hop(big = 1) {
    if (reduce) return;
    gsap.timeline().to(mBody.position, { y: .7 * big, duration: .32, ease: 'power2.out' }).to(mBody.position, { y: 0, duration: .5, ease: 'bounce.out' });
    gsap.fromTo(mBody.rotation, { y: 0 }, { y: Math.PI * 2 * (big > 1 ? 2 : 1), duration: .8, ease: 'power3.out' });
    mascot.userData.loops.forEach((l, i) => gsap.fromTo(l.rotation, { z: 0 }, { z: (i ? -1 : 1) * .5, duration: .12, repeat: 5, yoyo: true, ease: 'sine.inOut' }));
    gsap.fromTo(mBody.scale, { x: 1.25, y: .75, z: 1.25 }, { x: 1, y: 1, z: 1, duration: .7, ease: 'elastic.out(1.2,.35)' });
  }
  const mRay = new THREE.Raycaster();
  const pickMascot = e => { const r = renderer.domElement.getBoundingClientRect(); const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); mRay.setFromCamera(v, camera); return mRay.intersectObject(mascot, true).length > 0; };
  let blinkAt = 2;
  const _mq = new THREE.Vector3();

  // ---------- papel picado ----------
  const papel = [];
  {
    const c = document.createElement('canvas'); c.width = 128; c.height = 160; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 136);
    for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(8 + i * 16, 136, 8, 0, Math.PI); x.fill(); }
    x.globalCompositeOperation = 'destination-out';
    x.beginPath(); x.arc(64, 62, 22, 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'source-over'; x.beginPath(); x.arc(64, 62, 11, 0, Math.PI * 2); x.fill(); x.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; x.beginPath(); x.ellipse(64 + Math.cos(a) * 36, 62 + Math.sin(a) * 36, 7, 4, a, 0, Math.PI * 2); x.fill(); }
    for (const [px, py] of [[18, 18], [110, 18], [18, 112], [110, 112]]) { x.beginPath(); x.moveTo(px, py - 8); x.lineTo(px + 7, py); x.lineTo(px, py + 8); x.lineTo(px - 7, py); x.fill(); }
    for (let i = 0; i < 6; i++) { x.fillRect(10 + i * 20, 8, 8, 3); x.fillRect(10 + i * 20, 122, 8, 3); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const fg = new THREE.PlaneGeometry(.4, .5); fg.translate(0, -.25, 0);
    const cols = ['#ff4f8b', '#ff9f1c', '#2ec4b6', '#ffd23f', '#9b5de5', '#3bb273'];
    const mats = cols.map(col => new THREE.MeshStandardMaterial({ color: col, map: tex, alphaTest: .5, side: THREE.DoubleSide, roughness: .85, emissive: col, emissiveIntensity: .12 }));
    const posts = [[-5.1, -1.1], [-3.1, -4.2], [.4, -5.35], [3.7, -4.0], [5.15, -.8]].map(([px, pz]) => new THREE.Vector3(px, 3.6, pz));
    const poleMat = new THREE.MeshStandardMaterial({ color: '#6b4a32', roughness: .9 });
    posts.forEach(pp => { const pole = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, 3.6, 8), poleMat); pole.position.set(pp.x, 1.8, pp.z); pole.castShadow = true; world.add(pole); });
    let k = 0;
    for (let i = 0; i < posts.length - 1; i++) {
      const A = posts[i], B = posts[i + 1], mid = A.clone().lerp(B, .5); mid.y -= .45;
      const curve = new THREE.QuadraticBezierCurve3(A, mid, B);
      world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .01, 5), new THREE.MeshBasicMaterial({ color: '#3a2a20' })));
      const n = Math.floor(curve.getLength() / .48);
      for (let j = 1; j < n; j++) {
        const u = j / n, p0 = curve.getPoint(u), tg = curve.getTangent(u);
        const f = new THREE.Mesh(fg, mats[k++ % mats.length]); f.position.copy(p0); f.rotation.order = 'YXZ'; f.rotation.y = Math.atan2(-tg.z, tg.x); f.castShadow = true; world.add(f); papel.push(f);
      }
    }
  }

  // snow
  const SN = reduce ? 300 : mobile ? 900 : 1800, sp = new Float32Array(SN * 3), sv = new Float32Array(SN);
  for (let i = 0; i < SN; i++) { sp.set([(Math.random() - .5) * 34, Math.random() * 20 - 2, (Math.random() - .5) * 34], i * 3); sv[i] = .35 + Math.random() * .7; }
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: mobile ? .11 : .085, map: dotTex(), transparent: true, opacity: .75, depthWrite: false, color: '#ffffff' }));
  scene.add(snow);

  // sparkles
  const sparks = [];
  function sparkle(pos, color = '#ffe4a0', n = 60, power = 3, up = 2) {
    const p = new Float32Array(n * 3), v = []; for (let i = 0; i < n; i++) { p.set([pos.x, pos.y, pos.z], i * 3); const a = Math.random() * 6.28, b = Math.random() * 3.14; v.push(new THREE.Vector3(Math.cos(a) * Math.sin(b), Math.abs(Math.cos(b)) * up + .3, Math.sin(a) * Math.sin(b)).multiplyScalar(power * (.4 + Math.random() * .8))); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(gg, new THREE.PointsMaterial({ size: .16, map: dotTex(), color: new THREE.Color(color).multiplyScalar(2.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    scene.add(pts); sparks.push({ pts, v, life: 0, max: 1.6 });
  }

  // post
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .5, .4, 1.6); composer.addPass(bloom);
  // desenfoque de fondo (solo en escritorio, al abrir un regalo)
  const bokeh = new BokehPass(scene, camera, { focus: 6, aperture: 0, maxblur: .012 }); bokeh.enabled = false; composer.addPass(bokeh);
  // lente: aberración cromática, grano y onda expansiva
  const lens = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, ca: { value: mobile ? 0 : .0012 }, grain: { value: mobile ? .015 : .02 },
      wave: { value: 0 }, waveAmp: { value: 0 }, center: { value: new THREE.Vector2(.5, .5) }, flash: { value: 0 }, aspect: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float time, ca, grain, wave, waveAmp, flash, aspect; uniform vec2 center; varying vec2 vUv;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv;
        vec2 d = uv - center; d.x *= aspect; float r = length(d);
        float ring = exp(-pow((r - wave) * 14., 2.)) * waveAmp;
        uv -= normalize(d + 1e-5) / vec2(aspect, 1.) * ring * .045;
        vec2 off = (uv - .5) * (ca + ring * .02);
        vec3 c = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);
        c += vec3(1., .86, .55) * (flash + ring * .35);
        gl_FragColor = vec4(c, 1.);
      }` });
  composer.addPass(lens);
  composer.addPass(new OutputPass());
  // grano fino al final, ya en sRGB: antes de la conversión de color se volvía puntitos en los brillos
  const grainPass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, amt: { value: mobile ? 0 : .012 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time, amt; varying vec2 vUv;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(.299, .587, .114));
        c.rgb += (hs(gl_FragCoord.xy + fract(time) * 61.) - .5) * amt * (1. - l * .8); gl_FragColor = c; }` });
  grainPass.enabled = !mobile; composer.addPass(grainPass);

  // gifts
  const pile = new THREE.Group(); world.add(pile);
  const gifts = new Map(); let opts = {};
  const SLOTS = (() => { const s = []; [[2.15, 9, 0], [3.25, 13, .2], [4.3, 17, .1]].forEach(([r, n, off]) => { for (let i = 0; i < n; i++) { const a = off + i / n * Math.PI * 2; s.push([Math.cos(a) * r, Math.sin(a) * r]); } }); return s.sort((a, b) => (b[1] - Math.abs(b[0]) * .25) - (a[1] - Math.abs(a[0]) * .25)); })();
  const hashStr = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  function slotPos(i) {
    const s = SLOTS[i % SLOTS.length]; const layer = Math.floor(i / SLOTS.length);
    return new THREE.Vector3(s[0], layer * .95, s[1]);
  }
  function setGifts(list, o = {}) {
    opts = o; const seen = new Set(); let born = 0;
    list.forEach((s, i) => {
      seen.add(s.id); let g = gifts.get(s.id);
      const sig = [s.shape, s.finish, s.color, s.ribbon, s.pattern].join();
      if (g && g.userData.sig !== sig) { pile.remove(g); g = null; }
      if (!g) { g = buildGift(s); g.userData.sig = sig; g.userData.id = s.id; g.rotation.y = (hashStr(s.id) % 628) / 100; pile.add(g); gifts.set(s.id, g); if (!o.instant) { g.userData.pop = 0; gsap.to(g.userData, { pop: 1, duration: .9, delay: .25 + born++ * .07, ease: 'back.out(2.2)' }); } }
      const p = slotPos(i); g.position.set(p.x, p.y, p.z); g.userData.baseY = p.y;
      if (g.userData.focusLocked) return;
      setOpenedLook(g, !!s.opened);
      const label = o.labels ? (s.from || 'Alguien') : (o.mine?.has(s.id) ? 'Tuyo' : '');
      if (g.userData.tag) { g.remove(g.userData.tag); g.userData.tag = null; }
      if (label) { const el = document.createElement('div'); el.className = 'tag3d' + (o.mine?.has(s.id) ? ' mine' : ''); el.textContent = label; const t = new CSS2DObject(el); t.position.set(0, g.userData.h + .55, 0); g.add(t); g.userData.tag = t; }
    });
    for (const [id, g] of gifts) if (!seen.has(id)) { if (g.userData.tag) g.remove(g.userData.tag); pile.remove(g); gifts.delete(id); }
    growTo(list, o.growTo ?? list.length, !!o.growInstant);
  }

  // picking
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let hovered = null, downAt = null, clickCb = () => {}, focusMode = false;
  const pick = e => { const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera); const hit = ray.intersectObjects(pile.children, true)[0]; if (!hit) return null; let o = hit.object; while (o && o.parent !== pile) o = o.parent; return o; };
  renderer.domElement.addEventListener('pointermove', e => { if (focusMode) return; const g = pick(e); hovered = g; renderer.domElement.style.cursor = g ? 'pointer' : 'grab'; });
  renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => { if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 7) return; downAt = null; if (focusMode) return clickCb('__focus'); if (pickMascot(e)) { hop(); return clickCb('__mascot'); } const g = pick(e); if (g) return clickCb(g.userData.id); const tr = pickTree(e); if (tr) return clickCb(tr); clickCb(null); });

  // tocar el árbol: se sacude, brillan las luces y cae nieve; los adornos dicen de quién son
  const tRay = new THREE.Raycaster(); let bulbBoost = 1, starSpin = 0;
  function pickTree(e) {
    if (!tree) return null; const r = renderer.domElement.getBoundingClientRect();
    tRay.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = tRay.intersectObject(tree, true)[0]; if (!hit) return null;
    let o = hit.object; while (o && o !== tree) { if (o.parent === ornGroup) { jiggle(o); return '__orn:' + o.userData.id } if (o === star) { spinStar(); return '__star' } o = o.parent }
    shakeTree(); return '__tree';
  }
  function jiggle(o) { gsap.fromTo(o.rotation, { z: 0 }, { z: .5, duration: .12, yoyo: true, repeat: 5, ease: 'sine.inOut', onComplete: () => { o.rotation.z = 0 } }); gsap.fromTo(o.scale, { x: 1.5, y: 1.5, z: 1.5 }, { x: 1, y: 1, z: 1, duration: .9, ease: 'elastic.out(1,.4)' }); sparkle(o.getWorldPosition(new THREE.Vector3()), '#fff2c4', 24, 1.4, .8) }
  function spinStar() { gsap.to({ v: 0 }, { v: 1, duration: 1.6, ease: 'expo.out', onUpdate() { starSpin = this.targets()[0].v * Math.PI * 6 } }); gsap.fromTo(star.scale, { x: 1.5, y: 1.5, z: 1.5 }, { x: 1, y: 1, z: 1, duration: 1.2, ease: 'elastic.out(1,.4)' }); sparkle(star.getWorldPosition(new THREE.Vector3()), '#ffe08a', 60, 2.4, 1.4) }
  function shakeTree() {
    if (!tree) return; if (!reduce) gsap.fromTo(tree.rotation, { z: 0 }, { z: .035, duration: .08, yoyo: true, repeat: 7, ease: 'sine.inOut', onComplete: () => { tree.rotation.z = 0 } });
    ornGroup.children.forEach((o, i) => gsap.fromTo(o.rotation, { z: 0 }, { z: (i % 2 ? 1 : -1) * .35, duration: .14, yoyo: true, repeat: 3, delay: i * .01, ease: 'sine.inOut' }));
    gsap.fromTo({ v: 2.6 }, { v: 2.6 }, { v: 1, duration: 1.4, ease: 'power2.out', onUpdate() { bulbBoost = this.targets()[0].v } });
    const top = topY() * tree.scale.y; sparkle(new THREE.Vector3(0, top * .7, 0), '#ffffff', 70, 2.6, .4);
  }

  // etiquetas sin encimarse: las más cercanas ganan; nunca debajo del panel de texto
  let avoidFn = () => [], dcl = 0; const _dv = new THREE.Vector3();
  function declutter() {
    const items = [];
    for (const g of gifts.values()) { const t = g.userData.tag; if (!t) continue; const r = t.element.getBoundingClientRect(); if (!r.width) continue; items.push({ el: t.element, r, d: camera.position.distanceToSquared(g.getWorldPosition(_dv)) - (g === hovered ? 1e4 : 0) - (t.element.classList.contains('mine') ? 500 : 0) }) }
    items.sort((a, b) => a.d - b.d);
    const kept = avoidFn().filter(Boolean).map(el => el.getBoundingClientRect()).filter(r => r.width);
    if (bubbleEl.classList.contains('on')) kept.push(bubbleEl.getBoundingClientRect());
    for (const it of items) { const r = it.r, hit = kept.some(k => r.left < k.right + 6 && r.right > k.left - 6 && r.top < k.bottom + 4 && r.bottom > k.top - 4); it.el.classList.toggle('hid', hit); if (!hit) kept.push(r) }
  }

  // tomas de cámara para el resumen
  let cine = false, shotN = 0;
  function shot(kind, id) {
    const my = ++shotN; cine = true; controls.enabled = false; controls.autoRotate = false; controls.minDistance = 3; controls.maxPolarAngle = 1.62;
    const V = THREE.Vector3, sc = tree ? tree.scale.y : 1, top = topY() * sc; let pos, tgt;
    if (kind === 'gift' && gifts.get(id)) { const g = gifts.get(id), wp = g.getWorldPosition(new V()), dir = new V(wp.x, 0, wp.z).normalize(); if (dir.lengthSq() < .01) dir.set(0, 0, 1); tgt = wp.clone().add(new V(0, g.userData.h * .5 + .3, 0)); pos = wp.clone().add(dir.multiplyScalar(4.6)).add(new V(0, 2.4, 0)); }
    else if (kind === 'lights') { pos = new V(4.4, top * .62, 7.6); tgt = new V(0, top * .55, 0) }
    else if (kind === 'top') { pos = new V(1.8, top + 1.6, 7.4); tgt = new V(0, top - .3, 0) }
    else if (kind === 'orn') { pos = new V(-4, top * .5, 6.6); tgt = new V(0, top * .45, 0) }
    else if (kind === 'hero') { pos = new V(0, 4.6, 15); tgt = new V(0, top * .5, 0) }
    else { pos = new V(0, 7.5, 17.5); tgt = new V(0, top * .4, 0) }
    return flyTo(pos, tgt, 1.9).then(() => { if (my === shotN && cine && !reduce) { controls.autoRotateSpeed = .55; controls.autoRotate = true } });
  }
  function endCine() { if (!cine) return; cine = false; shotN++; controls.minDistance = 7; controls.maxPolarAngle = 1.48; controls.autoRotateSpeed = .45; controls.enabled = true; home(1.6) }
  function wave() { [...gifts.values()].forEach((g, i) => { const u = g.userData; gsap.timeline({ delay: i * .11 }).to(u, { jump: .9, duration: .28, ease: 'power2.out' }).to(u, { jump: 0, duration: .6, ease: 'bounce.out' }) }) }
  function pulse(id) { const g = gifts.get(id); if (!g) return; const u = g.userData; gsap.timeline().to(u, { jump: 1.1, duration: .3, ease: 'power2.out' }).to(u, { jump: 0, duration: .7, ease: 'bounce.out' }); sparkle(g.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, u.h + .4, 0)), '#ffe9a8', 50, 2.2, 1.2); const o = ornGroup?.children.find(x => x.userData.id === id); if (o) jiggle(o) }
  function fireworks() { const top = topY() * (tree ? tree.scale.y : 1); ['#ffd86b', '#ff7a8a', '#8fe3ff', '#b9ff9c'].forEach((c, i) => setTimeout(() => sparkle(new THREE.Vector3((Math.random() - .5) * 7, top + 1 + Math.random() * 2.5, (Math.random() - .5) * 3), c, 110, 4.2, 1), i * 420)) }

  // foto vertical del árbol para la tarjeta de compartir
  function snapshot(w = 1080, h = 1920) {
    const prev = { pr: renderer.getPixelRatio(), pos: camera.position.clone(), tgt: controls.target.clone(), bk: bokeh.enabled, rx: world.rotation.x, ry: world.rotation.y };
    bokeh.enabled = false; world.rotation.set(0, 0, 0);
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); composer.setPixelRatio(1); composer.setSize(w, h);
    camera.clearViewOffset(); camera.aspect = w / h; camera.fov = 44; camera.zoom = 1; camera.updateProjectionMatrix(); lens.uniforms.aspect.value = w / h;
    const top = topY() * (tree ? tree.scale.y : 1);
    camera.position.set(4.2, top * .55 + 3.2, 15.5); camera.lookAt(0, top * .5 - 1.7, 0);
    composer.render();
    const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h);
    renderer.setPixelRatio(prev.pr); composer.setPixelRatio(prev.pr); resize();
    camera.position.copy(prev.pos); controls.target.copy(prev.tgt); bokeh.enabled = prev.bk; world.rotation.x = prev.rx; world.rotation.y = prev.ry;
    return out;
  }

  // camera helpers
  let inset = { left: 0, right: 0, bottom: 0, top: 0 };
  function flyTo(pos, target, sec = 1.4) {
    gsap.killTweensOf(camera.position); gsap.killTweensOf(controls.target);
    gsap.to(controls.target, { x: target.x, y: target.y, z: target.z, duration: sec, ease: 'power3.inOut' });
    return gsap.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: sec, ease: 'power3.inOut' }).then(() => {});
  }
  let saved = null;
  function home(sec = 1.4) { controls.autoRotate = !reduce; return flyTo(HOME.pos, HOME.target, sec); }

  // focus / opening
  async function focusGift(id) {
    const g = gifts.get(id); if (!g) return;
    focusMode = true; controls.enabled = false; controls.autoRotate = false;
    if (!saved) saved = { pos: camera.position.clone(), target: controls.target.clone() };
    g.userData.focusLocked = true; setOpenedLook(g, false); if (g.userData.tag) g.userData.tag.visible = false;
    const wp = g.getWorldPosition(new THREE.Vector3());
    const dir = new THREE.Vector3(wp.x, 0, wp.z).normalize(); if (dir.lengthSq() < .01) dir.set(0, 0, 1);
    // en celular (vertical) más cerca y mirando un poco más arriba, para que el regalo quede grande y al centro
    const tall = camera.aspect < .9, h = g.userData.h;
    const target = wp.clone().add(new THREE.Vector3(0, h * (tall ? 1.15 : .55), 0));
    const pos = wp.clone().add(dir.clone().multiplyScalar(2.5 + h)).add(new THREE.Vector3(0, (tall ? 1.7 : 1.05) + h * .4, 0));
    stage.position.copy(wp).add(dir.clone().multiplyScalar(1.6)).add(new THREE.Vector3(0, 3.2, 0)); stage.target.position.copy(wp);
    gsap.to(stage, { intensity: 9, duration: 1.4, ease: 'power2.out' });
    gsap.to(renderer, { toneMappingExposure: 1.06, duration: 1.4 });
    await flyTo(pos, target, 1.3);
    setBlur(true, pos.distanceTo(target));
    g.userData.idle = true;
  }
  function jolt(id, n) {
    const g = gifts.get(id); if (!g) return; g.userData.idle = false;
    const by = g.userData.baseY, r0 = g.rotation.y, amp = .08 + n * .05;
    tween(.5, t => { g.position.y = by + Math.sin(t * Math.PI) * (.25 + n * .12); g.rotation.z = Math.sin(t * Math.PI * 4) * amp * (1 - t); g.rotation.x = Math.sin(t * Math.PI * 3) * amp * .6 * (1 - t); }, ease.lin).then(() => { g.position.y = by; g.rotation.z = g.rotation.x = 0; g.userData.idle = n < 3; });
    sparkle(g.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, g.userData.h, 0)), '#fff1c4', 14 + n * 10, 1.4, 1.2);
    if (focusMode && n >= 2 && !reduce) { gsap.fromTo(lens.uniforms.ca, { value: .006 * n }, { value: mobile ? 0 : .0012, duration: .5 }); gsap.fromTo(camera, { zoom: 1 + .015 * n }, { zoom: 1, duration: .5, ease: 'power2.out' }); }
  }
  async function unwrap(id) {
    const g = gifts.get(id); if (!g) return; const u = g.userData; u.idle = false;
    const top = g.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, u.h, 0));
    // bow pops off
    const b0 = u.bow.position.clone();
    tween(.7, t => { u.bow.position.set(b0.x - t * .9, b0.y + Math.sin(t * Math.PI * .9) * 1.6 + t * .4, b0.z + t * .6); u.bow.rotation.set(t * 3, t * 2, -t * 4); u.bow.scale.setScalar(Math.min(u.w, u.d) * .95 * (1 - t * .8)); }, ease.out).then(() => { u.bow.visible = false; });
    tween(.6, t => { u.ribs.scale.set(1, Math.max(.001, 1 - t), 1); u.ribs.position.y = u.bodyH * t; }, ease.in);
    await wait(.45);
    sparkle(top, '#ffe08a', 90, 3.4, 2.4);
    impact(top);
    // light beam
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(u.w * .35, u.w * .48, 6, 32, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe7a6').multiplyScalar(1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    beam.position.set(0, u.bodyH + 3, 0); g.add(beam);
    const inner = new THREE.PointLight('#ffd98a', 0, 6, 1.5); inner.position.y = u.bodyH; g.add(inner);
    const l0 = u.lidG.position.clone();
    await tween(1.1, t => { u.lidG.position.set(l0.x + t * .7, l0.y + t * 3.4, l0.z - t * .4); u.lidG.rotation.set(t * 1.6, t * .9, -t * 2.6); u.lidG.scale.setScalar(Math.max(.01, 1 - t * .9)); beam.material.opacity = t * .28; inner.intensity = t * 12; }, ease.out);
    u.lidG.visible = false; u.beam = beam; u.inner = inner;
  }
  function impact(at, big = 1) {
    if (reduce) return;
    const p = at.clone().project(camera); lens.uniforms.center.value.set(p.x * .5 + .5, p.y * .5 + .5);
    gsap.fromTo(lens.uniforms.wave, { value: 0 }, { value: 1.4, duration: 1.3, ease: 'power2.out' });
    gsap.fromTo(lens.uniforms.waveAmp, { value: 1 * big }, { value: 0, duration: 1.3, ease: 'power1.in' });
    gsap.fromTo(lens.uniforms.flash, { value: .3 * big }, { value: 0, duration: .8, ease: 'expo.out' });
    gsap.fromTo(bloom, { strength: 1.05 * big }, { strength: .5, duration: 1.4, ease: 'power2.out' });
    gsap.fromTo(camera, { zoom: 1 + .1 * big }, { zoom: 1, duration: 1.1, ease: 'elastic.out(1,.5)' });
    gsap.fromTo(world.position, { x: 0, y: 0 }, { x: .12 * big, y: .07 * big, duration: .7, ease: 'quake', clearProps: false, onComplete: () => world.position.set(0, 0, 0) });
  }
  function setBlur(on, dist) {
    if (mobile || reduce) return;
    if (on) { bokeh.enabled = true; bokeh.uniforms.focus.value = dist; gsap.to(bokeh.uniforms.aperture, { value: .0055, duration: 1.2 }); }
    else gsap.to(bokeh.uniforms.aperture, { value: 0, duration: .6, onComplete: () => { bokeh.enabled = false; } });
  }
  async function unfocus(next) {
    setBlur(false);
    gsap.to(stage, { intensity: 0, duration: .8 }); gsap.to(renderer, { toneMappingExposure: .95, duration: .8 });
    for (const g of gifts.values()) {
      const u = g.userData; if (!u.focusLocked) continue;
      u.focusLocked = false; u.idle = false; u.lidG.visible = true; u.lidG.scale.setScalar(1); u.bow.position.set(0, u.lidH / 2, 0); u.bow.rotation.set(0, 0, 0); u.bow.scale.setScalar(Math.min(u.w, u.d) * .95); u.ribs.scale.set(1, 1, 1); u.ribs.position.y = 0;
      if (u.beam) { g.remove(u.beam); u.beam.geometry.dispose(); u.beam = null; } if (u.inner) { g.remove(u.inner); u.inner = null; }
      if (u.tag) u.tag.visible = true; g.rotation.x = g.rotation.z = 0; g.position.y = u.baseY;
    }
    focusMode = false;
    if (next) return;
    controls.enabled = true;
    if (saved) { const s = saved; saved = null; await flyTo(s.pos, s.target, 1.2); }
    controls.autoRotate = !reduce;
  }

  // workbench (armar regalo)
  let bench = null, benchSpin = true;
  const BENCH = new THREE.Vector3(0, 2.1, 6.2);
  function showWorkbench(spec) {
    if (bench) world.remove(bench);
    const rotY = bench ? bench.rotation.y : -.6;
    const first = !bench; bench = buildGift(spec); bench.position.copy(BENCH); bench.rotation.y = rotY; world.add(bench); benchSpin = true;
    if (first) gsap.fromTo(bench.scale, { x: .001, y: .001, z: .001 }, { x: 1.25, y: 1.25, z: 1.25, duration: 1, delay: .3, ease: 'elastic.out(1,.5)' });
    else gsap.fromTo(bench.scale, { x: 1.5, y: .95, z: 1.5 }, { x: 1.25, y: 1.25, z: 1.25, duration: .8, ease: 'elastic.out(1.1,.35)' });
    if (!saved) { saved = { pos: camera.position.clone(), target: controls.target.clone() }; controls.autoRotate = false; const narrow = camera.aspect < .8; flyTo(new THREE.Vector3(0, narrow ? 4.2 : 3.4, narrow ? 13.8 : 11.3), BENCH.clone().add(new THREE.Vector3(0, narrow ? .2 : .45, 0)), 1.2); }
  }
  async function hideWorkbench() { if (bench) { world.remove(bench); bench = null; } if (saved) { const s = saved; saved = null; await flyTo(s.pos, s.target, 1.1); } controls.autoRotate = !reduce; }
  async function wrapWorkbench(spec, text, from, index) {
    const g = bench; if (!g) return; benchSpin = false; const u = g.userData;
    const narrow = camera.aspect < .8; flyTo(new THREE.Vector3(0, narrow ? 4.6 : 3.9, narrow ? 15.5 : 13.2), BENCH.clone().add(new THREE.Vector3(0, 1.1, 0)), 1);
    const ry = g.rotation.y % (Math.PI * 2);
    await tween(.8, t => { g.rotation.y = lerp(ry, -.5, t); });
    // abrir: tapa arriba, cintas fuera
    u.bow.visible = false; u.ribs.visible = false; u.lidRibs.forEach(c => c.visible = false);
    const l0 = u.lidG.position.clone();
    await tween(.6, t => { u.lidG.position.y = l0.y + t * 1.6; u.lidG.rotation.z = t * .25; }, ease.out);
    // carta
    const letter = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.05), new THREE.MeshStandardMaterial({ map: letterTex(text, from), roughness: .9, side: THREE.DoubleSide }));
    letter.position.set(0, u.h + 1.5, .2); letter.rotation.x = -.15; g.add(letter);
    await tween(.9, t => { letter.position.y = u.h + 1.5 - t * .4; letter.rotation.y = Math.sin(t * Math.PI) * .2; }, ease.out);
    await wait(.6);
    await tween(.5, t => { letter.scale.set(lerp(1, .55, t), lerp(1, .32, t), 1); letter.rotation.x = -.15 - t * 1.2; }, ease.io);
    await tween(.55, t => { letter.position.y = lerp(u.h + 1.1, u.bodyH * .5, t); letter.scale.x = lerp(.55, .4, t); }, ease.in);
    g.remove(letter); letter.geometry.dispose(); letter.material.map.dispose(); letter.material.dispose();
    // tapa cae
    await tween(.45, t => { u.lidG.position.y = lerp(l0.y + 1.6, l0.y, t); u.lidG.rotation.z = .25 * (1 - t); }, ease.in);
    sparkle(g.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, u.h * 1.25, 0)), '#ffffff', 26, 1.6, .6);
    // cintas crecen
    u.ribs.visible = true; u.lidRibs.forEach(c => c.visible = true); u.bow.visible = false;
    await tween(.55, t => { u.ribs.scale.set(1, Math.max(.001, t), 1); u.ribs.position.y = u.bodyH * (1 - t); }, ease.out);
    u.bow.visible = true; const bs = Math.min(u.w, u.d) * .95;
    await tween(.6, t => u.bow.scale.setScalar(bs * Math.max(.001, t)), ease.back);
    await wait(.35);
    // vuelo a la pila
    const from3 = g.position.clone(), to = slotPos(index), s0 = g.scale.x, r0 = g.rotation.y, r1 = (hashStr(spec.id || 'x') % 628) / 100;
    await tween(1.25, t => { g.position.set(lerp(from3.x, to.x, t), lerp(from3.y, to.y, t) + Math.sin(t * Math.PI) * 2.6, lerp(from3.z, to.z, t)); g.scale.setScalar(lerp(s0, 1, t)); g.rotation.y = lerp(r0, r0 + Math.PI * 2, t); }, ease.io);
    sparkle(to.clone().add(new THREE.Vector3(0, .1, 0)), '#ffffff', 50, 2, .5);
    impact(world.localToWorld(to.clone()), .5);
    world.remove(g); bench = null;
  }

  // resize & loop
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h); composer.setSize(w, h); labels.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h;
    const ox = (inset.right - inset.left) / 2, oy = (inset.bottom - inset.top) / 2;
    if (ox || oy) camera.setViewOffset(w, h, ox, oy, w, h); else camera.clearViewOffset();
    // en pantallas angostas alejamos la cámara
    camera.fov = w / h < .8 ? 54 : 38;
    const far = w / h < .8 ? 1.08 : w / h < 1.1 ? 1.15 : 1;
    HOME.pos.set(0, 5.2 * far, 15.5 * far);
    camera.updateProjectionMatrix(); lens.uniforms.aspect.value = w / h;
  }
  addEventListener('resize', resize); resize();
  camera.position.copy(HOME.pos);
  if (!reduce) { camera.position.set(0, 30, 52); controls.target.set(0, 9, 0); controls.autoRotate = false; }
  function intro() {
    if (reduce) { auroraMat.uniforms.amount.value = 1; return Promise.resolve(); }
    gsap.to(auroraMat.uniforms.amount, { value: 1, duration: 4, delay: .6, ease: 'power1.inOut' });
    gsap.fromTo(snow.material, { opacity: 0 }, { opacity: .75, duration: 2 });
    gsap.killTweensOf(camera.position); gsap.killTweensOf(controls.target);
    gsap.to(controls.target, { x: HOME.target.x, y: HOME.target.y, z: HOME.target.z, duration: 3.4, ease: 'expo.inOut' });
    return gsap.to(camera.position, { x: HOME.pos.x, y: HOME.pos.y, z: HOME.pos.z, duration: 3.4, ease: 'expo.inOut', onComplete: () => { controls.autoRotate = true; } }).then(() => {});
  }

  // paralaje con el puntero (escritorio)
  const par = { x: 0, y: 0 }, parT = { x: 0, y: 0 };
  if (!mobile && !reduce) addEventListener('pointermove', e => { parT.x = (e.clientX / innerWidth - .5); parT.y = (e.clientY / innerHeight - .5); });

  // ---------- video vertical para historias ----------
  let rec = null;
  function record({ w = 720, h = 1280, sec = 12, overlay }) {
    if (rec) return Promise.reject(new Error('ocupado'));
    const mime = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
    if (!mime) return Promise.reject(new Error('sin_video'));
    const out = document.createElement('canvas'); out.width = w; out.height = h; const ctx = out.getContext('2d');
    const prev = { pr: renderer.getPixelRatio(), pos: camera.position.clone(), tgt: controls.target.clone(), auto: controls.autoRotate, en: controls.enabled };
    controls.enabled = false; controls.autoRotate = false; bokeh.enabled = false;
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); composer.setPixelRatio(1); composer.setSize(w, h);
    camera.clearViewOffset(); camera.aspect = w / h; camera.fov = 50; camera.zoom = 1; camera.updateProjectionMatrix(); lens.uniforms.aspect.value = w / h;
    labelLayer.style.visibility = 'hidden';
    const mr = new MediaRecorder(out.captureStream(30), { mimeType: mime, videoBitsPerSecond: 6e6 }); const chunks = [];
    mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    return new Promise(resolve => {
      rec = { ctx, w, h, t0: performance.now(), sec, overlay, end: () => mr.stop() };
      mr.onstop = () => {
        rec = null; labelLayer.style.visibility = '';
        renderer.setPixelRatio(prev.pr); composer.setPixelRatio(prev.pr); resize();
        camera.position.copy(prev.pos); controls.target.copy(prev.tgt); controls.enabled = prev.en; controls.autoRotate = prev.auto;
        resolve({ blob: new Blob(chunks, { type: mime.split(';')[0] }), ext: mime.includes('mp4') ? 'mp4' : 'webm', preview: out });
      };
      mr.start(250);
    });
  }

  // una sola imagen vertical (para historias), más ligera que el video
  function snapshot({ w = 1080, h = 1920, overlay, cam = { r: 15.5, y: 3.6, ty: 1.1 } }) {
    if (rec) return Promise.reject(new Error('ocupado'));
    const out = document.createElement('canvas'); out.width = w; out.height = h; const ctx = out.getContext('2d');
    const prev = { pr: renderer.getPixelRatio(), pos: camera.position.clone(), tgt: controls.target.clone(), auto: controls.autoRotate, en: controls.enabled };
    controls.enabled = false; controls.autoRotate = false; bokeh.enabled = false;
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); composer.setPixelRatio(1); composer.setSize(w, h);
    camera.clearViewOffset(); camera.aspect = w / h; camera.fov = 50; camera.zoom = 1; camera.updateProjectionMatrix(); lens.uniforms.aspect.value = w / h;
    labelLayer.style.visibility = 'hidden';
    // solo el árbol, su isla y sus regalos sobre un fondo liso
    const keep = new Set([world, tree, pile]), hid = [];
    const hide = o => { if (!keep.has(o) && o.visible && (o.isMesh || o.isPoints || o.isGroup || o.isSprite)) { o.visible = false; hid.push(o) } };
    scene.children.forEach(hide); world.children.forEach(hide);
    const pv = { bg: scene.background, fog: scene.fog, exp: renderer.toneMappingExposure, st: stage.intensity, rc: rim.material.color.clone() };
    const gp = pile.children.map(g => g.position.clone()); pile.children.forEach(g => { g.position.x *= .72; g.position.z *= .72 });
    const bc = document.createElement('canvas'); bc.width = 540; bc.height = 960; const bx = bc.getContext('2d');
    const rg = bx.createRadialGradient(270, 400, 20, 270, 400, 620); rg.addColorStop(0, '#2f5a4d'); rg.addColorStop(.55, '#142a21'); rg.addColorStop(1, '#0a1511'); bx.fillStyle = rg; bx.fillRect(0, 0, 540, 960);
    bx.save(); bx.translate(270, 560); bx.scale(1, .2); const pool = bx.createRadialGradient(0, 0, 0, 0, 0, 260); pool.addColorStop(0, '#f3dca0aa'); pool.addColorStop(.5, '#e9b94944'); pool.addColorStop(1, '#e9b94900'); bx.fillStyle = pool; bx.beginPath(); bx.arc(0, 0, 260, 0, 7); bx.fill(); bx.restore();
    const btx = new THREE.CanvasTexture(bc); btx.colorSpace = THREE.SRGBColorSpace; scene.background = btx; scene.fog = null; renderer.toneMappingExposure = 1;
    stage.position.set(3, 12, 8); stage.target.position.set(0, 1.5, 0); stage.intensity = 6;
    return new Promise(resolve => {
      rec = { still: true, n: 0, ctx, w, h, overlay, cam, end: () => {
        rec = null; labelLayer.style.visibility = '';
        hid.forEach(o => o.visible = true); pile.children.forEach((g, i) => gp[i] && g.position.copy(gp[i])); btx.dispose(); scene.background = pv.bg; scene.fog = pv.fog; renderer.toneMappingExposure = pv.exp; stage.intensity = pv.st;
        renderer.setPixelRatio(prev.pr); composer.setPixelRatio(prev.pr); resize();
        camera.position.copy(prev.pos); controls.target.copy(prev.tgt); controls.enabled = prev.en; controls.autoRotate = prev.auto;
        out.toBlob(b => resolve(b), 'image/jpeg', .9);
      } };
    });
  }

  const clock = new THREE.Clock(); let running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) clock.getDelta(); });
  function loop() {
    requestAnimationFrame(loop); if (!running) return;
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime, now = performance.now();
    for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i]; const p = Math.min(1, (now - tw.t0) / tw.d); tw.fn(tw.e(p)); if (p >= 1) { tweens.splice(i, 1); tw.res(); } }
    // snow
    const a = snowGeo.attributes.position.array; for (let i = 0; i < SN; i++) { a[i * 3 + 1] -= sv[i] * dt * (reduce ? .3 : 1); a[i * 3] += Math.sin(t * .6 + i) * dt * .12; if (a[i * 3 + 1] < -1.5) a[i * 3 + 1] = 17; } snowGeo.attributes.position.needsUpdate = true;
    // bulbs twinkle
    if (bulbs) { const c = new THREE.Color(); bulbData.forEach((b, i) => { const k = 1.6 + 1.9 * (.5 + .5 * Math.sin(t * b.sp + b.ph)); bulbs.setColorAt(i, c.copy(b.c).multiplyScalar(lerp(.08, k * bulbBoost, b.on))); }); bulbs.instanceColor.needsUpdate = true; }
    if (star) { star.rotation.y = t * .6 + starSpin; if (topperLit && !gsap.isTweening(star.userData.mat)) star.userData.mat.emissiveIntensity = 2.2 + Math.sin(t * 2) * .5; }
    lanterns.forEach((l, i) => l.material.color.setRGB(4, 2.8 + Math.sin(t * 3 + i) * .2, 1.4));
    warm.intensity = 13 + Math.sin(t * 1.7) * 1.2;
    // hover & idle
    for (const g of gifts.values()) { const u = g.userData; if (u.focusLocked) { if (u.idle) { g.rotation.z = Math.sin(t * 2.2) * .03; g.position.y = u.baseY + Math.abs(Math.sin(t * 2.2)) * .04; } continue; } u.hover = lerp(u.hover, g === hovered ? 1 : 0, .15); g.position.y = u.baseY + u.hover * .18 + (u.jump || 0); g.scale.setScalar(Math.max(.001, u.pop) * (1 + u.hover * .05)); }
    if (bench && benchSpin) { bench.rotation.y += dt * .5; bench.position.y = BENCH.y + Math.sin(t * 1.6) * .08; }
    // sparks
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.life += dt; const p = s.pts.geometry.attributes.position.array; s.v.forEach((v, k) => { v.y -= dt * 2.2; p[k * 3] += v.x * dt; p[k * 3 + 1] += v.y * dt; p[k * 3 + 2] += v.z * dt; }); s.pts.geometry.attributes.position.needsUpdate = true; s.pts.material.opacity = Math.max(0, 1 - s.life / s.max); if (s.life > s.max) { scene.remove(s.pts); s.pts.geometry.dispose(); s.pts.material.dispose(); sparks.splice(i, 1); } }
    // mascota: flota, mira a la cámara y parpadea
    mascot.position.y = MASCOT_HOME.y + Math.sin(t * 1.6) * .12; mascot.rotation.z = Math.sin(t * 1.1) * .06;
    _mq.copy(camera.position); world.worldToLocal(_mq); _mq.y = mascot.position.y + (_mq.y - mascot.position.y) * .25; mascot.lookAt(_mq);
    mascot.userData.loops.forEach((l, i) => { if (!gsap.isTweening(l.rotation)) l.rotation.z = Math.sin(t * 3 + i) * .06; });
    if (t > blinkAt) { mascot.userData.eyes.forEach(e => gsap.fromTo(e.scale, { y: 1 }, { y: .1, duration: .07, yoyo: true, repeat: 1 })); blinkAt = t + 2 + Math.random() * 3.5; }
    papel.forEach((f, i) => { f.rotation.x = Math.sin(t * 1.8 + i * .7) * .28 + Math.sin(t * 3.1 + i) * .06; });
    auroraMat.uniforms.time.value = t; glitter.value = t; lens.uniforms.time.value = t; grainPass.uniforms.time.value = t;
    if (!focusMode && !bench && !rec) { par.x = lerp(par.x, parT.x, .04); par.y = lerp(par.y, parT.y, .04); world.rotation.y = par.x * .12; world.rotation.x = par.y * .035; }
    if (rec && rec.still) {
      const k = rec.cam; camera.position.set(Math.sin(.45) * k.r, k.y, Math.cos(.45) * k.r); camera.lookAt(0, k.ty, 0); camera.updateProjectionMatrix();
      composer.render();
      if (++rec.n >= 4) { rec.ctx.drawImage(renderer.domElement, 0, 0, rec.w, rec.h); rec.overlay?.(rec.ctx, rec.w, rec.h); rec.end() }
      return;
    }
    if (rec) {
      const e = (performance.now() - rec.t0) / 1000, p = Math.min(1, e / rec.sec), q = ease.io(p);
      const ang = -1.2 + q * 2.4, rad = lerp(17, 10.8, ease.out(Math.min(1, p * 1.6))), cy = lerp(10, 4.4, ease.out(Math.min(1, p * 1.4)));
      camera.position.set(Math.sin(ang) * rad, cy, Math.cos(ang) * rad); camera.lookAt(0, lerp(4.5, 2.8, q), 0); camera.updateProjectionMatrix();
      composer.render();
      rec.ctx.drawImage(renderer.domElement, 0, 0, rec.w, rec.h); rec.overlay?.(rec.ctx, e, rec.w, rec.h);
      if (e >= rec.sec) rec.end();
      return;
    }
    camera.updateProjectionMatrix();
    controls.update();
    composer.render(); labels.render(scene, camera);
    if (++dcl % 5 === 0) declutter();
    // el globo de Moñito nunca se sale de la pantalla
    if (bubbleEl.classList.contains('on')) { const r = bubbleEl.getBoundingClientRect(), L = r.left - bdx, R = r.right - bdx, nd = Math.max(0, 12 - L) - Math.max(0, R - (innerWidth - 12)); if (Math.abs(nd - bdx) > .5) { bdx = nd; bubbleEl.style.setProperty('--dx', bdx.toFixed(1) + 'px') } }
  }
  buildTree('pine'); loop();

  return {
    setMood: s => { if (s !== mood) buildTree(s); },
    say, hop, record, recording: () => !!rec,
    showMascot: on => { gsap.to(mascot.scale, { x: on ? 1 : .001, y: on ? 1 : .001, z: on ? 1 : .001, duration: .6, ease: on ? 'back.out(2)' : 'power2.in' }); if (!on) bubbleEl.classList.remove('on'); },
    setTree: (s, lk) => { const nl = { ...look, ...(lk || {}) }; if (s !== mood || JSON.stringify(nl) !== JSON.stringify(look)) buildTree(s, nl); },
    getLook: () => ({ ...look }),
    setGifts, onPick: cb => { clickCb = cb; },
    focusGift, jolt, unwrap, unfocus, home, intro, snapshot,
    // vista para explorar: la cámara se acerca al árbol y el usuario lo gira con el dedo
    explore: on => {
      if (!on) return home(1.1);
      const d = new THREE.Vector3(camera.position.x, 0, camera.position.z); if (d.lengthSq() < .01) d.set(0, 0, 1); d.normalize();
      return flyTo(d.multiplyScalar(10.5).add(new THREE.Vector3(0, 4.4, 0)), new THREE.Vector3(0, 2.3, 0), 1.1);
    },
    calm: () => { gsap.to(stage, { intensity: 3, duration: 1 }); gsap.to(renderer, { toneMappingExposure: .9, duration: 1 }); },
    showWorkbench, hideWorkbench, wrapWorkbench,
    sparkleAtTree: () => sparkle(new THREE.Vector3(0, 6, 0), '#ffe08a', 120, 3, 1.5),
    setInset: i => { inset = { left: 0, right: 0, bottom: 0, top: 0, ...i }; resize(); },
    giftCount: () => gifts.size,
    setAvoid: fn => { avoidFn = fn },
    shot, endCine, wave, pulse, fireworks, snapshot,
  };
}
