// KILN FC-1: a rugged field laptop built from boxes, extrusions and canvas textures. Units are centimetres.
// Layout: x right, y up, z toward the viewer. The base is 26 wide (x) and 19.8 deep (z). The hinge sits at the back.
// Lid local frame: x across, y up the lid from the hinge, z out of the screen. 90 degrees open is rotation.x = 0.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import monoUrl from './jbmono600.woff2';

export const ACCENTS = {
  plasma: {name: 'gas plasma', main: '#F9824A', hot: '#FF6600', deep: '#1A0800', fill: '#632A00', mask: '#2a1407', trace: '#b85a1e', glow: '#ff6a1a'},
  green: {name: 'default green', main: '#16B364', hot: '#2BE08A', deep: '#04140B', fill: '#0B3A22', mask: '#0f3d22', trace: '#35b06b', glow: '#18c26e'},
};

const mulberry = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;

let fontReady = null;
export function loadFont() {
  if (!fontReady) {
    const f = new FontFace('KilnMono', `url(${monoUrl})`, {weight: '600'});
    fontReady = f.load().then((ff) => { document.fonts.add(ff); return ff; });
  }
  return fontReady;
}

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, {srgb = true, aniso = 8} = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

// ---------- screen: plasma dot matrix, 640 x 480 logical pixels, each 3 x 3 canvas pixels with a 1 pixel gap ----------
export const SCREEN_LINES = [
  'KILN FC-1 FIELD COMPUTER      BIOS 2.03',
  '640K BASE MEMORY ......... OK',
  '',
  'A>DIR',
  '',
  ' FIELDLOG  EXE    41,216  11-17-86',
  ' SURVEY    DAT    88,064  11-14-86',
  ' PLAT      SYS     3,128  11-02-86',
  ' CALIB     COM     1,912  10-30-86',
  '        4 FILE(S)  1,204,224 BYTES FREE',
  '',
  'A>FIELDLOG /OPEN SITE-07',
  'LOADING ...',
];

export function makeScreen(A) {
  const logical = canvas(640, 480);
  const lg = logical.getContext('2d', {willReadFrequently: true});
  const out = canvas(1920, 1440);
  const og = out.getContext('2d');
  const t = tex(out);
  // static ground and unlit cells are drawn once and copied on every redraw
  const ground = canvas(1920, 1440);
  {
    const gg = ground.getContext('2d');
    gg.fillStyle = A.deep; gg.fillRect(0, 0, 1920, 1440);
    const fc = new THREE.Color(A.fill);
    const rg = gg.createRadialGradient(960, 720, 100, 960, 720, 1150);
    rg.addColorStop(0, `rgba(${Math.round(fc.r * 255)},${Math.round(fc.g * 255)},${Math.round(fc.b * 255)},0.55)`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    gg.fillStyle = rg; gg.fillRect(0, 0, 1920, 1440);
    gg.fillStyle = `rgba(${Math.round(fc.r * 255 * 1.2)},${Math.round(fc.g * 255 * 1.2)},${Math.round(fc.b * 255 * 1.2)},0.2)`;
    for (let y = 0; y < 480; y++) for (let x = 0; x < 640; x++) gg.fillRect(x * 3, y * 3, 2, 2);
  }
  const api = {canvas: out, tex: t, lines: SCREEN_LINES};
  api.draw = (opts = {}) => {
    const lines = opts.lines || api.lines;
    lg.clearRect(0, 0, 640, 480);
    lg.fillStyle = '#fff';
    lg.textBaseline = 'top';
    lg.font = '600 22px KilnMono, monospace';
    const pad = 26, rowH = 27;
    lines.forEach((ln, i) => lg.fillText(ln, pad, pad + i * rowH));
    if (opts.cursor !== false) {
      const row = Math.max(0, Math.min(lines.length - 1, opts.cursorRow ?? lines.length - 1));
      lg.fillRect(pad + (opts.cursorCol ?? 0) * 13.2, pad + row * rowH + 3, 12, 20);
    }
    lg.fillRect(pad, 452, 588, 3);
    lg.fillRect(pad, 424, 150, 3);
    const px = lg.getImageData(0, 0, 640, 480).data;
    og.drawImage(ground, 0, 0);
    og.fillStyle = A.main;
    for (let y = 0; y < 480; y++) {
      for (let x = 0; x < 640; x++) {
        if (px[(y * 640 + x) * 4 + 3] > 110) og.fillRect(x * 3, y * 3, 2, 2);
      }
    }
    t.needsUpdate = true;
  };
  return api;
}

// ---------- other canvas textures ----------
function pcbTexture(A, seed, w = 1024, h = 700) {
  const c = canvas(w, h), g = c.getContext('2d');
  const r = mulberry(seed);
  g.fillStyle = A.mask; g.fillRect(0, 0, w, h);
  g.strokeStyle = A.trace; g.lineWidth = 3; g.globalAlpha = 0.55;
  for (let i = 0; i < 150; i++) {
    let x = r() * w, y = r() * h;
    g.beginPath(); g.moveTo(x, y);
    const n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      if (r() < 0.5) x += (r() - 0.5) * 240; else y += (r() - 0.5) * 240;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.globalAlpha = 0.8; g.fillStyle = A.trace;
  for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  return tex(c);
}

function labelTexture(w, h, draw) {
  const c = canvas(w, h), g = c.getContext('2d');
  draw(g, w, h);
  return tex(c);
}

function stripeTexture() {
  const c = canvas(64, 64), g = c.getContext('2d');
  g.fillStyle = '#17130f'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#2b251e'; g.lineWidth = 3;
  for (let i = -64; i < 128; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); }
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------- small builders ----------
function rbox(w, h, d, mat, r = 0.08, seg = 2) {
  const rr = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  const m = new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, seg, rr) : new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function put(parent, m, x = 0, y = 0, z = 0) { m.position.set(x, y, z); parent.add(m); return m; }
function cyl(rt, rb, h, mat, seg = 32) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
function roundedRectShape(cx, cy, w, h, r) {
  const s = new THREE.Shape();
  const x = cx - w / 2, y = cy - h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
function holeRect(cx, cy, w, h) {
  const p = new THREE.Path();
  p.moveTo(cx - w / 2, cy - h / 2); p.lineTo(cx - w / 2, cy + h / 2); p.lineTo(cx + w / 2, cy + h / 2); p.lineTo(cx + w / 2, cy - h / 2); p.lineTo(cx - w / 2, cy - h / 2);
  return p;
}
function extruded(shape, depth, mat, bevel = 0.05) {
  const g = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10});
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}

const dummy = new THREE.Object3D();
function instanced(geo, mat, items) {
  const im = new THREE.InstancedMesh(geo, mat, items.length);
  items.forEach((it, i) => {
    dummy.position.set(it.x, it.y, it.z);
    dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    dummy.scale.set(it.sx || 1, it.sy || 1, it.sz || 1);
    dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
  });
  im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true;
  return im;
}

function screws(parent, pts, mats, axis = 'y', r = 0.2) {
  // axis y: head faces up; axis z: head faces out along +z
  const head = new THREE.CylinderGeometry(r, r * 0.92, 0.12, 14);
  const slot = new THREE.BoxGeometry(r * 1.5, 0.05, r * 0.28);
  const heads = [], slots = [];
  for (const [x, y, z] of pts) {
    const rx = axis === 'z' ? Math.PI / 2 : 0;
    heads.push({x, y, z, rx});
    const off = axis === 'z' ? {x, y, z: z + 0.05} : {x, y: y + 0.05, z};
    slots.push({...off, rx, ry: 0.5}, {...off, rx, ry: 0.5 + Math.PI / 2});
  }
  parent.add(instanced(head, mats.screw, heads));
  parent.add(instanced(slot, mats.dark, slots));
  return heads.length;
}

// A flat band swept along a curve, width along the up vector, thickness across it.
function sweepBand(curve, n, halfW, halfT, mat, tileLen = 2) {
  const pts = curve.getSpacedPoints(n);
  const up = new THREE.Vector3(0, 1, 0);
  const pos = [], nor = [], uv = [], idx = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const frames = [];
  let dist = 0;
  for (let i = 0; i <= n; i++) {
    const t = curve.getTangentAt(Math.min(1, i / n)).normalize();
    const s = new THREE.Vector3().crossVectors(up, t).normalize();
    const u = new THREE.Vector3().crossVectors(t, s).normalize();
    if (i > 0) dist += pts[i].distanceTo(pts[i - 1]);
    frames.push({p: pts[i], t, s, u, dist});
    for (let k = 0; k < 4; k++) {
      const [a0, b0] = corners[k], [a1, b1] = corners[(k + 1) % 4];
      const nrm = [new THREE.Vector3().copy(u).multiplyScalar(-1), s, u, new THREE.Vector3().copy(s).multiplyScalar(-1)][k];
      for (const [a, b, v] of [[a0, b0, 0], [a1, b1, 1]]) {
        pos.push(pts[i].x + s.x * a * halfT + u.x * b * halfW, pts[i].y + s.y * a * halfT + u.y * b * halfW, pts[i].z + s.z * a * halfT + u.z * b * halfW);
        nor.push(nrm.x, nrm.y, nrm.z);
        uv.push(dist / tileLen, (k + v) / 4);
      }
    }
  }
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) {
      const a = i * 8 + k * 2, b = a + 1, c = (i + 1) * 8 + k * 2, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
  return {mesh: m, frames};
}

// ---------- keyboard layout ----------
const ROWS = [
  [['ESC', 1], ['F1', 1], ['F2', 1], ['F3', 1], ['F4', 1], ['F5', 1], ['F6', 1], ['F7', 1], ['F8', 1], ['F9', 1], ['F10', 1], ['DEL', 1]],
  [['`', 1], ['1', 1], ['2', 1], ['3', 1], ['4', 1], ['5', 1], ['6', 1], ['7', 1], ['8', 1], ['9', 1], ['0', 1], ['-', 1], ['=', 1], ['BKSP', 1.6]],
  [['TAB', 1.5], ['Q', 1], ['W', 1], ['E', 1], ['R', 1], ['T', 1], ['Y', 1], ['U', 1], ['I', 1], ['O', 1], ['P', 1], ['[', 1], [']', 1]],
  [['CAPS', 1.8], ['A', 1], ['S', 1], ['D', 1], ['F', 1], ['G', 1], ['H', 1], ['J', 1], ['K', 1], ['L', 1], [';', 1], ["'", 1], ['ENTER', 1.7]],
  [['SHIFT', 2.3], ['Z', 1], ['X', 1], ['C', 1], ['V', 1], ['B', 1], ['N', 1], ['M', 1], [',', 1], ['.', 1], ['/', 1], ['SHIFT', 1.9]],
  [['CTRL', 1.4], ['FN', 1], ['WIN', 1], ['ALT', 1.2], ['', 5.4], ['ALT', 1.2], ['CTRL', 1.4]],
];

// ---------- the laptop ----------
export function createLaptop(accentKey = 'plasma') {
  const A = ACCENTS[accentKey];
  const root = new THREE.Group();
  const stats = {meshes: 0, keys: 0, screws: 0, instances: 0};

  const C = (hex, extra = {}) => ({color: new THREE.Color(hex), ...extra});
  const mats = {
    dark: new THREE.MeshStandardMaterial(C('#1b1713', {roughness: 0.62, metalness: 0.0})),
    graphite: new THREE.MeshStandardMaterial(C('#2b2620', {roughness: 0.5, metalness: 0.05})),
    rubber: new THREE.MeshStandardMaterial(C('#121010', {roughness: 0.88})),
    putty: new THREE.MeshStandardMaterial(C('#c9c0ad', {roughness: 0.58})),
    puttyShade: new THREE.MeshStandardMaterial(C('#b4aa97', {roughness: 0.62})),
    metal: new THREE.MeshStandardMaterial(C('#a9a8a4', {roughness: 0.35, metalness: 0.9})),
    screw: new THREE.MeshStandardMaterial(C('#6f6c66', {roughness: 0.6, metalness: 0.6})),
    steel: new THREE.MeshStandardMaterial(C('#5d5a55', {roughness: 0.45, metalness: 0.85})),
    gold: new THREE.MeshStandardMaterial(C('#c8a24a', {roughness: 0.3, metalness: 1})),
    key: new THREE.MeshStandardMaterial(C('#231e19', {roughness: 0.55})),
    accent: new THREE.MeshStandardMaterial(C(A.main, {roughness: 0.42, metalness: 0.05})),
    accentHot: new THREE.MeshStandardMaterial(C(A.hot, {roughness: 0.4, emissive: new THREE.Color(A.hot), emissiveIntensity: 0.25})),
    glassDark: new THREE.MeshPhysicalMaterial(C('#07050a', {roughness: 0.05, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03})),
    lcd: new THREE.MeshPhysicalMaterial(C('#8e9296', {roughness: 0.15, metalness: 0.4, clearcoat: 0.6})),
    sheet: new THREE.MeshStandardMaterial(C('#cfcdc7', {roughness: 0.8})),
    flex: new THREE.MeshStandardMaterial(C('#d9a13a', {roughness: 0.6})),
    pcbA: new THREE.MeshStandardMaterial({map: pcbTexture(A, 11), roughness: 0.5}),
    pcbB: new THREE.MeshStandardMaterial({map: pcbTexture(A, 29), roughness: 0.5}),
    chip: new THREE.MeshStandardMaterial(C('#141214', {roughness: 0.4, metalness: 0.2})),
  };

  for (const [k, v] of Object.entries(mats)) v.name = k;

  // ------ base layers (each a group so it can lift on explode). rest = y when assembled, gap = lift at explode = 1 ------
  const base = new THREE.Group(); root.add(base);
  const layers = [];
  const layer = (name, rest, gap) => { const g = new THREE.Group(); g.name = name; base.add(g); layers.push({g, rest, gap, name}); g.position.y = rest; return g; };
  const chassis = layer('chassis', 0, 0);
  const bay = layer('bay', 0.4, 3.4);
  const board = layer('mainboard', 1.7, 6.2);
  const shield = layer('shield', 2.1, 8.4);
  const deck = layer('deck', 2.3, 10.6);
  const kbd = layer('keyboard', 2.3, 12.6);

  // chassis tray, walls, ribs
  put(chassis, rbox(26, 0.5, 19.8, mats.dark, 0.1), 0, 0.25, 0);
  put(chassis, rbox(26, 2.5, 0.8, mats.dark, 0.1), 0, 1.25, 9.5);
  put(chassis, rbox(26, 2.5, 0.8, mats.dark, 0.1), 0, 1.25, -9.5);
  put(chassis, rbox(0.9, 2.5, 18.4, mats.dark, 0.1), -12.55, 1.25, 0);
  put(chassis, rbox(0.9, 2.5, 18.4, mats.dark, 0.1), 12.55, 1.25, 0);
  const ribs = [];
  for (let i = -5; i <= 5; i++) ribs.push({x: i * 2.1, y: 0.7, z: 0, sx: 1, sy: 1, sz: 1});
  chassis.add(instanced(new THREE.BoxGeometry(0.22, 0.6, 18), mats.steel, ribs));
  const rib2 = [];
  for (let i = -3; i <= 3; i++) rib2.push({x: 0, y: 0.72, z: i * 2.4});
  chassis.add(instanced(new THREE.BoxGeometry(24.6, 0.5, 0.18), mats.steel, rib2));
  // standoffs, with the long screws that hold the stack
  const posts = [];
  for (const x of [-11.6, 11.6]) for (const z of [-8.6, -2.8, 3.2, 8.6]) posts.push({x, y: 1.3, z});
  chassis.add(instanced(new THREE.CylinderGeometry(0.34, 0.34, 1.9, 12), mats.metal, posts));
  // front wall: vents, card slot, LEDs
  const vents = [];
  for (let i = 0; i < 10; i++) vents.push({x: -10.2 + i * 0.55, y: 1.4, z: 9.92});
  chassis.add(instanced(new THREE.BoxGeometry(0.22, 1.2, 0.06), mats.rubber, vents));
  for (const [x, hot] of [[-8.3, true], [-7.6, false], [-6.9, false]]) {
    const led = cyl(0.12, 0.12, 0.1, hot ? mats.accentHot : mats.steel, 12); led.rotation.x = Math.PI / 2; put(chassis, led, x, 1.9, 9.93);
  }
  // left slab, taller than the base
  const slab = new THREE.Group(); slab.position.set(-14.7, 0, -5.6); chassis.add(slab);
  put(slab, rbox(3.5, 5.6, 9.6, mats.dark, 0.25, 3), 0, 2.8, 0);
  const grooves = [];
  for (let i = 0; i < 8; i++) grooves.push({x: -1.78, y: 0.9 + i * 0.58, z: 0});
  slab.add(instanced(new THREE.BoxGeometry(0.08, 0.14, 7.8), mats.rubber, grooves));
  put(slab, rbox(0.8, 1.0, 2.2, mats.graphite, 0.12), -1.5, 4.6, 3.0);
  put(slab, rbox(1.0, 0.5, 1.6, mats.accent, 0.08), -1.8, 2.0, 3.6);
  // right clip frame
  const clip = new THREE.Group(); clip.position.set(13.5, 0, 0); chassis.add(clip);
  put(clip, rbox(1.3, 5.2, 1.8, mats.dark, 0.14), 0, 2.6, -8.9);
  put(clip, rbox(1.2, 3.8, 1.5, mats.dark, 0.14), 0, 2.2, -2.2);
  put(clip, rbox(1.3, 4.6, 2.2, mats.dark, 0.14), 0, 2.3, 4.6);
  put(clip, rbox(1.0, 0.8, 13.6, mats.graphite, 0.12), 0.1, 4.7, -3.2);
  put(clip, rbox(0.8, 0.5, 4.4, mats.dark, 0.1), 0.4, 3.2, 2.2);
  put(clip, rbox(0.7, 0.9, 1.7, mats.accent, 0.1), 0.85, 1.8, 3.0);
  for (const z of [-8.9, -2.2, 4.6]) { const pin = cyl(0.28, 0.28, 0.9, mats.metal, 14); pin.rotation.z = Math.PI / 2; put(clip, pin, 0.7, 3.4, z); }
  // lens barrel at the front, glossy glass, a thin hot ring
  const lens = new THREE.Group(); lens.position.set(-4.4, 1.5, 11.4); chassis.add(lens);
  const barrel = cyl(2.75, 2.75, 3.2, mats.rubber, 40); barrel.rotation.x = Math.PI / 2; put(lens, barrel);
  for (const z of [-0.9, 0, 0.9]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(2.78, 0.1, 8, 40), mats.graphite); ring.position.z = z; ring.castShadow = true; lens.add(ring); }
  const bore = cyl(2.05, 2.05, 0.4, mats.dark, 36); bore.rotation.x = Math.PI / 2; put(lens, bore, 0, 0, 1.55);
  const glass = cyl(1.75, 1.75, 0.12, mats.glassDark, 36); glass.rotation.x = Math.PI / 2; put(lens, glass, 0, 0, 1.4);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.07, 8, 40), mats.accentHot); rim.position.z = 1.72; lens.add(rim);
  // strap and cable ties
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-15.2, 2.2, -4.2), new THREE.Vector3(-18.6, 1.9, -0.6), new THREE.Vector3(-19.8, 1.5, 5.2),
    new THREE.Vector3(-17.2, 1.3, 10.6), new THREE.Vector3(-11.6, 1.5, 12.6), new THREE.Vector3(-7.4, 1.7, 12.4),
  ], false, 'centripetal');
  const stripe = stripeTexture(); stripe.repeat.set(1, 1);
  const strapMat = new THREE.MeshStandardMaterial({map: stripe, roughness: 0.8, bumpMap: stripe, bumpScale: 0.4});
  strapMat.name = 'strap';
  const band = sweepBand(strapCurve, 90, 1.05, 0.3, strapMat, 1.6);
  chassis.add(band.mesh);
  for (const f of [0.18, 0.46, 0.74]) {
    const fr = band.frames[Math.round(f * 90)];
    const tie = rbox(0.9, 2.5, 0.5, mats.rubber, 0.1);
    const m4 = new THREE.Matrix4().makeBasis(fr.s, fr.u, fr.t);
    tie.quaternion.setFromRotationMatrix(m4); tie.position.copy(fr.p); chassis.add(tie);
  }
  // cable bundle going into the left slab: three thin cylinders along the band start
  for (let i = 0; i < 3; i++) {
    const w = cyl(0.12, 0.12, 3.4, mats.graphite, 8); w.rotation.z = Math.PI / 2; put(chassis, w, -16.6, 1.5 + i * 0.35, -4.2 + (i - 1) * 0.3);
  }

  // bay: battery, drive with a round platter
  put(bay, rbox(11.2, 1.2, 8.2, mats.graphite, 0.15), 3.2, 0.6, -2.8);
  put(bay, rbox(10.4, 0.1, 7.0, mats.dark, 0.05), 3.2, 1.24, -2.8);
  const bmark = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.8), new THREE.MeshBasicMaterial({map: labelTexture(256, 52, (g, w, h) => { g.fillStyle = '#2b2620'; g.fillRect(0, 0, w, h); g.fillStyle = A.main; g.font = '600 26px KilnMono, monospace'; g.fillText('KILN  BP-7', 12, 36); }), toneMapped: true}));
  bmark.material.name = 'decal_battery'; bmark.name = 'decal_battery';
  bmark.rotation.x = -Math.PI / 2; put(bay, bmark, 3.2, 1.3, 0.9);
  put(bay, rbox(8.2, 1.0, 6.0, mats.metal, 0.12), -7.2, 0.5, 4.4);
  const platter = new THREE.Mesh(new THREE.CircleGeometry(2.3, 40), new THREE.MeshStandardMaterial({color: '#7d7c78', metalness: 1, roughness: 0.38}));
  platter.material.name = 'platter'; platter.name = 'platter';
  platter.rotation.x = -Math.PI / 2; put(bay, platter, -6.4, 1.02, 4.4);
  const hub = cyl(0.55, 0.55, 0.12, mats.steel, 20); put(bay, hub, -6.4, 1.08, 4.4);
  const arm = rbox(3.0, 0.1, 0.35, mats.steel, 0.05); arm.rotation.y = 0.5; put(bay, arm, -8.2, 1.08, 3.0);

  // mainboard: pcb, one big chip, small parts
  put(board, rbox(24, 0.2, 16.4, mats.pcbA, 0.04), 0, 0.1, 0);
  put(board, rbox(3.6, 0.45, 3.6, mats.chip, 0.12), 3.6, 0.42, -2.6);
  put(board, rbox(2.6, 0.1, 2.6, mats.metal, 0.05), 3.6, 0.68, -2.6);
  put(board, rbox(2.8, 0.38, 2.8, mats.chip, 0.1), -3.2, 0.38, 3.6);
  put(board, rbox(3.2, 0.2, 2.6, mats.gold, 0.05), 8.6, 0.28, 4.8);
  const rr = mulberry(5);
  const smalls = [], silvers = [];
  for (let i = 0; i < 64; i++) {
    const it = {x: -10.8 + rr() * 21.6, y: 0.3, z: -7.4 + rr() * 14.8, sx: 0.5 + rr() * 1.4, sy: 0.4 + rr() * 0.8, sz: 0.4 + rr() * 1.0};
    (rr() < 0.7 ? smalls : silvers).push(it);
  }
  board.add(instanced(new THREE.BoxGeometry(0.7, 0.4, 0.7), mats.chip, smalls));
  board.add(instanced(new THREE.BoxGeometry(0.45, 0.3, 0.45), mats.metal, silvers));
  const caps = [];
  for (let i = 0; i < 14; i++) caps.push({x: -10.4 + rr() * 8, y: 0.45, z: -7.5 + rr() * 3});
  board.add(instanced(new THREE.CylinderGeometry(0.32, 0.32, 0.7, 12), mats.gold, caps));
  put(board, rbox(8, 0.12, 0.8, mats.flex, 0.02), -8.0, 0.3, 7.6);

  // shield plate
  put(shield, rbox(24.4, 0.16, 16.8, mats.metal, 0.05), 0, 0.08, 0);
  const holes = [];
  for (let i = 0; i < 40; i++) holes.push({x: -9 + (i % 10) * 2, y: 0.17, z: -4 + Math.floor(i / 10) * 2.6});
  shield.add(instanced(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 10), mats.rubber, holes));
  stats.screws += screws(shield, [[-11.2, 0.17, -7.6], [11.2, 0.17, -7.6], [-11.2, 0.17, 7.6], [11.2, 0.17, 7.6], [0, 0.17, 0]], mats);

  // deck: putty plate with a keyboard well, plus palm features
  {
    const shape = roundedRectShape(0, 0, 26, 19.8, 0.9);
    // shape y = -world z. keyboard well world z in [-7.5, 0.3]
    shape.holes.push(holeRect(-3.7, 3.6, 16.6, 7.8));
    const plate = extruded(shape, 0.7, mats.putty, 0.05);
    plate.rotation.x = -Math.PI / 2; plate.position.y = 0;
    deck.add(plate);
  }
  const DECK_TOP = 0.75;
  put(deck, rbox(8.8, 0.08, 6.8, mats.puttyShade, 0.15), -6.6, DECK_TOP + 0.02, 5.5);        // trackpad panel
  put(deck, rbox(8.2, 0.03, 6.2, mats.putty, 0.1), -6.6, DECK_TOP + 0.07, 5.5);
  // optical joystick
  const optRing = cyl(1.45, 1.45, 0.14, mats.dark, 40); put(deck, optRing, 0.2, DECK_TOP + 0.07, 5.0);
  const optLens = cyl(1.0, 1.0, 0.18, mats.glassDark, 40); put(deck, optLens, 0.2, DECK_TOP + 0.09, 5.0);
  const optDot = cyl(0.26, 0.26, 0.2, mats.steel, 16); put(deck, optDot, 0.2, DECK_TOP + 0.11, 5.0);
  // label plate in the accent colour, invented wordmark
  const labelMat = new THREE.MeshStandardMaterial({map: labelTexture(256, 128, (g, w, h) => { g.fillStyle = A.main; g.fillRect(0, 0, w, h); g.fillStyle = '#1A0800'; g.font = '600 62px KilnMono, monospace'; g.fillText('KILN', 18, 70); g.font = '600 24px KilnMono, monospace'; g.fillText('FC-1  FIELD', 18, 108); }), roughness: 0.45});
  labelMat.name = 'label';
  put(deck, rbox(3.6, 0.1, 1.8, labelMat, 0.06), 4.1, DECK_TOP + 0.05, 4.9).name = 'label_plate';
  // card slot, ports, latch with silver slide
  put(deck, rbox(6.2, 0.05, 0.6, mats.rubber, 0.05), -6.6, DECK_TOP + 0.02, 9.0);
  put(deck, rbox(1.8, 0.05, 0.5, mats.rubber, 0.05), 2.2, DECK_TOP + 0.02, 9.0);
  put(deck, rbox(2.6, 0.5, 1.5, mats.accent, 0.12), 10.2, DECK_TOP + 0.2, 8.1);
  put(deck, rbox(1.3, 0.12, 0.6, mats.metal, 0.05), 10.2, DECK_TOP + 0.5, 8.1);
  // right module: pad of six keys over a dial block
  const padKeys = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) padKeys.push({x: 7.6 + c * 1.55, y: DECK_TOP + 0.3, z: -6.4 + r * 1.55, sx: 1, sy: 1, sz: 1});
  const padGeo = new RoundedBoxGeometry(1.3, 0.6, 1.3, 3, 0.14);
  deck.add(instanced(padGeo, mats.key, padKeys));
  stats.keys += padKeys.length;
  put(deck, rbox(6.8, 0.1, 5.0, mats.dark, 0.14), 8.7, DECK_TOP + 0.04, -5.0 + 0.0);
  const dialBlock = rbox(6.6, 0.9, 6.0, mats.dark, 0.3, 3); put(deck, dialBlock, 8.8, DECK_TOP + 0.4, 0.9);
  const dial = cyl(2.25, 2.25, 0.5, mats.graphite, 48); put(deck, dial, 8.6, DECK_TOP + 1.05, 0.9);
  const knurl = [];
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; knurl.push({x: 8.6 + Math.cos(a) * 2.25, y: DECK_TOP + 1.05, z: 0.9 + Math.sin(a) * 2.25, ry: -a}); }
  deck.add(instanced(new THREE.BoxGeometry(0.16, 0.5, 0.34), mats.steel, knurl));
  const knob = cyl(1.5, 1.6, 0.6, mats.dark, 40); put(deck, knob, 8.6, DECK_TOP + 1.5, 0.9);
  put(deck, rbox(0.22, 0.12, 1.2, mats.accentHot, 0.04), 8.6, DECK_TOP + 1.82, 0.5);
  put(deck, rbox(1.7, 0.5, 1.0, mats.accent, 0.1), 11.2, DECK_TOP + 0.5, 3.2);
  const ringO = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 20), mats.metal); ringO.rotation.x = Math.PI / 2; ringO.position.set(11.3, DECK_TOP + 0.9, -1.6); deck.add(ringO);
  // deck screws
  const deckScrews = [];
  for (const x of [-12.2, -4, 4, 12.2]) for (const z of [-9.2, 9.2]) deckScrews.push([x, DECK_TOP + 0.04, z]);
  for (const z of [-3, 3]) { deckScrews.push([-12.2, DECK_TOP + 0.04, z]); deckScrews.push([12.2, DECK_TOP + 0.04, z]); }
  stats.screws += screws(deck, deckScrews, mats);
  // loose screws that lift away with the deck layer
  const loose = new THREE.Group(); deck.add(loose);

  // keyboard: base plate, keycaps, legends plane, trackpoint
  put(kbd, rbox(16.8, 0.3, 8.0, mats.dark, 0.06), -3.7, 0.15, -3.6);
  const keyGeo = new RoundedBoxGeometry(1, 0.9, 1, 3, 0.14);
  const pitch = 1.1, rowPitch = 1.18, keyW = pitch - 0.14;
  const keyItems = [];
  const legends = [];
  const X0 = -11.9, Z0 = -6.95;
  ROWS.forEach((row, ri) => {
    let x = X0;
    row.forEach(([label, wu]) => {
      const w = wu * pitch;
      const cx = x + w / 2, cz = Z0 + ri * rowPitch;
      keyItems.push({x: cx, y: 0.55, z: cz, sx: w - 0.14, sy: 1, sz: keyW});
      if (label) legends.push({label, x: cx, z: cz, w: w - 0.14});
      x += w;
    });
  });
  stats.keys += keyItems.length;
  kbd.add(instanced(keyGeo, mats.key, keyItems));
  const LW = 17.2, LH = 8.2, PXC = 120;
  const legCanvas = canvas(Math.round(LW * PXC), Math.round(LH * PXC)); const lgc = legCanvas.getContext('2d');
  lgc.fillStyle = '#d8cdb6'; lgc.textAlign = 'center'; lgc.textBaseline = 'middle';
  const LCX = -3.6, LCZ = -3.6;
  for (const l of legends) {
    const px = (l.x - LCX + LW / 2) * PXC, py = (l.z - LCZ + LH / 2) * PXC;
    const big = l.label.length === 1;
    lgc.font = `600 ${big ? 54 : 34}px KilnMono, monospace`;
    lgc.fillText(l.label, px, py);
  }
  const legMat = new THREE.MeshBasicMaterial({map: tex(legCanvas), transparent: true, depthWrite: false, toneMapped: true, polygonOffset: true, polygonOffsetFactor: -2});
  legMat.color.setScalar(0.82);
  const legPlane = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), legMat);
  legMat.name = 'decal_legends'; legPlane.name = 'decal_legends';
  legPlane.rotation.x = -Math.PI / 2; put(kbd, legPlane, LCX, 1.012, LCZ);
  put(kbd, cyl(0.24, 0.3, 0.55, mats.accent, 16), -3.45, 0.75, -2.3);

  // ------ hinge: barrel, label strip, accent sleeves, end brackets ------
  const hinge = new THREE.Group(); root.add(hinge);
  const barrelH = cyl(0.78, 0.78, 18.8, mats.graphite, 36); barrelH.rotation.z = Math.PI / 2; put(hinge, barrelH, 0, 0, 0);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 1.0), new THREE.MeshBasicMaterial({map: labelTexture(1024, 96, (g, w, h) => { g.fillStyle = '#d6d0c3'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1713'; g.font = '600 34px KilnMono, monospace'; g.fillText('KILN FC-1  FIELD COMPUTER  S/N 0007  MADE FOR THE SITE', 18, 58); for (let i = 0; i < 70; i++) g.fillRect(18 + i * 14, 74, 3 + (i % 3), 14); }), toneMapped: true}));
  strip.material.name = 'decal_hinge'; strip.name = 'decal_hinge';
  strip.rotation.y = 0; strip.position.set(0, 0.0, 0.795); hinge.add(strip);
  for (const sx of [-1, 1]) {
    const sleeve = cyl(0.9, 0.9, 2.2, mats.accent, 32); sleeve.rotation.z = Math.PI / 2; put(hinge, sleeve, sx * 8.3, 0, 0);
    const cap = cyl(0.62, 0.62, 0.35, mats.steel, 24); cap.rotation.z = Math.PI / 2; put(hinge, cap, sx * 9.7, 0, 0);
    put(hinge, rbox(1.6, 1.8, 1.9, mats.dark, 0.16), sx * 10.9, -0.1, 0);
    put(hinge, rbox(1.0, 1.2, 1.3, mats.graphite, 0.14), sx * 6.2, -0.3, 0);
  }
  stats.screws += screws(hinge, [[-10.9, 0.95, 0], [10.9, 0.95, 0]], mats);

  // ------ lid ------
  const lid = new THREE.Group(); root.add(lid);
  const lidLayers = [];
  const lidLayer = (name, rest, gap) => { const g = new THREE.Group(); g.name = name; lid.add(g); lidLayers.push({g, rest, gap, name}); g.position.z = rest; return g; };
  const LIDW = 21, LIDH = 17.5;
  const lShell = lidLayer('lid shell', -0.65, 0);
  const lBoard = lidLayer('display board', 0.25, 1.6);
  const lBack = lidLayer('backlight', 0.55, 3.4);
  const lLcd = lidLayer('lcd', 0.85, 5.2);
  const lGlass = lidLayer('glass', 1.05, 7.0);
  const lBezel = lidLayer('bezel', 1.0, 9.2);
  // shell: back plate with a raised rim, a latch ear at the top, rubber corners
  put(lShell, rbox(LIDW, LIDH, 0.6, mats.dark, 0.3, 3), 0, LIDH / 2 + 0.6, -0.25);
  {
    const sh = roundedRectShape(0, LIDH / 2 + 0.6, LIDW, LIDH, 0.5);
    sh.holes.push(holeRect(0, LIDH / 2 + 0.6, LIDW - 1.4, LIDH - 1.4));
    const wall = extruded(sh, 1.9, mats.dark, 0.04); wall.position.z = -0.3; lShell.add(wall);
  }
  put(lShell, rbox(3.2, 1.2, 1.0, mats.dark, 0.2), -2.2, LIDH + 1.0, 0.2);
  put(lShell, rbox(2.4, 0.5, 0.8, mats.graphite, 0.12), -2.2, LIDH + 1.45, 0.2);
  // display board with flex
  put(lBoard, rbox(17.6, 4.2, 0.16, mats.pcbB, 0.03), 0, 3.4, 0);
  const lc = new THREE.Group(); lBoard.add(lc);
  put(lc, rbox(2.4, 0.3, 2.4, mats.chip, 0.1), 3.0, 3.4, 0.25);
  put(lc, rbox(1.8, 0.12, 1.8, mats.metal, 0.05), 3.0, 3.4, 0.45);
  const lsm = [];
  for (let i = 0; i < 22; i++) lsm.push({x: -8 + rr() * 16, y: 1.8 + rr() * 3.2, z: 0.2, sx: 0.5 + rr() * 1.2, sy: 0.5 + rr() * 0.8, sz: 0.5});
  lBoard.add(instanced(new THREE.BoxGeometry(0.6, 0.5, 0.5), mats.chip, lsm));
  put(lBoard, rbox(7.5, 1.4, 0.08, mats.flex, 0.02), -3.5, 6.4, 0.08);
  // backlight sheet
  put(lBack, rbox(17.6, 13.4, 0.14, mats.sheet, 0.05), 0, 9.1, 0);
  put(lBack, rbox(17.9, 0.5, 0.25, mats.steel, 0.08), 0, 2.4, 0.0);
  // lcd panel
  put(lLcd, rbox(17.2, 13.0, 0.3, mats.lcd, 0.06), 0, 9.3, 0);
  // glass with the plasma screen printed on it
  put(lGlass, rbox(17.0, 12.8, 0.1, mats.glassDark, 0.05), 0, 9.4, 0);
  const screen = makeScreen(A);
  const screenMat = new THREE.MeshBasicMaterial({map: screen.tex, toneMapped: false});
  const SW = 16.0, SH = 12.0;
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat);
  screenMat.name = 'screen'; screenMesh.name = 'screen';
  put(lGlass, screenMesh, 0, 9.4, 0.07);
  // bezel: ring with an opening, thicker at the bottom, eight screws, wordmark, badge, speaker holes
  {
    const shape = roundedRectShape(0, LIDH / 2 + 0.6, LIDW, LIDH, 0.5);
    shape.holes.push(holeRect(0, 9.4, SW + 0.15, SH + 0.15));
    const ring = extruded(shape, 0.7, mats.dark, 0.06);
    lBezel.add(ring);
  }
  const bz = 0.82;
  stats.screws += screws(lBezel, [[-9.8, 1.0, bz], [9.8, 1.0, bz], [-9.8, 16.2, bz], [9.8, 16.2, bz], [0, 0.8, bz], [-9.8, 8.6, bz], [9.8, 8.6, bz], [3.6, 17.3, bz]], mats, 'z', 0.22);
  const wordMat = new THREE.MeshBasicMaterial({map: labelTexture(512, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#d9d0bd'; g.textAlign = 'center'; g.font = '600 78px KilnMono, monospace'; g.fillText('KILN', w / 2, 92); }), transparent: true, toneMapped: true});
  wordMat.color.setScalar(0.8);
  wordMat.name = 'decal_wordmark';
  { const wm = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), wordMat); wm.name = 'decal_wordmark'; put(lBezel, wm, 0, 1.25, bz + 0.01); }
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), new THREE.MeshBasicMaterial({map: labelTexture(512, 128, (g, w, h) => { g.fillStyle = '#d4cbb8'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 50); g.fill(); g.fillStyle = '#1b1713'; g.textAlign = 'center'; g.font = '600 52px KilnMono, monospace'; g.fillText('PLASMA FC-1', w / 2, 82); }), toneMapped: true}));
  badge.material.name = 'decal_badge'; badge.name = 'decal_badge';
  put(lBezel, badge, 6.2, 17.0, bz + 0.01);
  const fc = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.8), new THREE.MeshBasicMaterial({map: labelTexture(256, 96, (g, w, h) => { g.fillStyle = '#2b2620'; g.fillRect(0, 0, w, h); g.fillStyle = A.main; g.textAlign = 'center'; g.font = '600 30px KilnMono, monospace'; g.fillText('640x480', w / 2, 40); g.fillText('FIELD', w / 2, 76); }), toneMapped: true}));
  fc.material.name = 'decal_fc'; fc.name = 'decal_fc';
  put(lBezel, fc, 8.6, 1.1, bz + 0.01);
  put(lBezel, rbox(0.55, 0.55, 0.12, mats.accentHot, 0.05), -8.4, 0.95, bz + 0.03);
  const grille = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) grille.push({x: -7.6 + i * 0.45, y: 17.0 + j * 0.35, z: bz + 0.01});
  lBezel.add(instanced(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8), mats.rubber, grille.map((g) => ({...g, rx: Math.PI / 2}))));
  // plasma spill light, lives in the lid so it follows the angle
  const glowLight = new THREE.PointLight(new THREE.Color(A.glow), 0, 60, 1.6);
  glowLight.position.set(0, 9.4, 6); lid.add(glowLight);

  // ------ pose ------
  const HINGE = new THREE.Vector3(0, 3.3, -9.0);
  const state = {open: 100, explode: 0};
  function setPose(p = {}) {
    Object.assign(state, p);
    const e = state.explode;
    for (const L of layers) L.g.position.y = L.rest + e * L.gap;
    for (const L of lidLayers) L.g.position.z = L.rest + e * L.gap;
    // hinge and lid ride on the deck layer, then lift
    const hingeY = HINGE.y - 2.3 + (2.3 + e * layers.find((l) => l.name === 'keyboard').gap) + e * 4.2;
    // open: 100 is the photo pose. explode: the lid lies flat, screen up, hinge edge toward the viewer.
    const flat = e;
    const openRot = -(state.open - 90) * Math.PI / 180;
    const rotX = lerp(openRot, -Math.PI / 2, smooth(flat));
    lid.rotation.x = rotX;
    hinge.rotation.x = lerp(0, 0, flat);
    const hz = lerp(HINGE.z, 9.2, smooth(flat));
    hinge.position.set(0, hingeY, hz);
    lid.position.set(0, hingeY + lerp(0, 1.8, smooth(flat)), hz);
  }
  function smooth(t) { t = clamp01(t); return t * t * (3 - 2 * t); }
  setPose({open: 100, explode: 0});

  function setScreenLevel(level, gain = 1) {
    screenMat.color.setScalar(level * gain);
    glowLight.intensity = level * 45;
  }
  const layerNames = ['bezel', 'glass', 'lcd', 'backlight', 'display board', 'lid shell', 'hinge', 'keyboard', 'deck', 'shield', 'mainboard', 'bay', 'chassis'];
  function layerY(name) {
    const e = state.explode;
    const bl = layers.find((l) => l.name === name); if (bl) return bl.g.position.y + 0.5;
    const ll = lidLayers.find((l) => l.name === name || l.name === 'lid ' + name); if (ll) { const v = new THREE.Vector3(); ll.g.getWorldPosition(v); return v.y; }
    if (name === 'hinge') return hinge.position.y;
    return 0;
  }
  setScreenLevel(1);

  // count meshes and instances for the density line
  root.traverse((o) => { if (o.isInstancedMesh) { stats.instances += o.count; stats.meshes++; } else if (o.isMesh) stats.meshes++; });

  return {root, setPose, state, screen, setScreenLevel, layerNames, layerY, stats, A, parts: {base, lid, hinge, layers, lidLayers, glowLight}};
}
