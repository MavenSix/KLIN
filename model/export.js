// Builds the KILN laptop headless, expands instances, scales to metres and exports GLB plus hi-res screen textures.
import * as THREE from 'three';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {createLaptop, loadFont, SCREEN_LINES, ACCENTS} from './laptop_export.js';

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// 3840 x 2880 screen: 640 x 480 logical dots, 6 px pitch, 4 px dot, 2 px gap. Ground and lit dots are separate images.
function hiresScreen(A) {
  const logical = cv(640, 480); const lg = logical.getContext('2d', {willReadFrequently: true});
  lg.fillStyle = '#fff'; lg.textBaseline = 'top'; lg.font = '600 22px KilnMono, monospace';
  const pad = 26, rowH = 27;
  SCREEN_LINES.forEach((ln, i) => lg.fillText(ln, pad, pad + i * rowH));
  const row = 12, col = 9;
  lg.fillRect(pad + col * 13.2, pad + row * rowH + 3, 12, 20);
  lg.fillRect(pad, 452, 588, 3);
  lg.fillRect(pad, 424, 150, 3);
  const px = lg.getImageData(0, 0, 640, 480).data;
  const K = 6, D = 4, W = 640 * K, H = 480 * K;
  const ground = cv(W, H), gg = ground.getContext('2d');
  gg.fillStyle = A.deep; gg.fillRect(0, 0, W, H);
  const fc = new THREE.Color(A.fill);
  const rg = gg.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 2300);
  rg.addColorStop(0, `rgba(${Math.round(fc.r * 255)},${Math.round(fc.g * 255)},${Math.round(fc.b * 255)},0.55)`);
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  gg.fillStyle = rg; gg.fillRect(0, 0, W, H);
  gg.fillStyle = `rgba(${Math.min(255, Math.round(fc.r * 255 * 1.2))},${Math.min(255, Math.round(fc.g * 255 * 1.2))},${Math.min(255, Math.round(fc.b * 255 * 1.2))},0.2)`;
  for (let y = 0; y < 480; y++) for (let x = 0; x < 640; x++) gg.fillRect(x * K, y * K, D, D);
  const lit = cv(W, H), lc = lit.getContext('2d');
  lc.fillStyle = '#000'; lc.fillRect(0, 0, W, H);
  lc.fillStyle = A.main;
  for (let y = 0; y < 480; y++) for (let x = 0; x < 640; x++) if (px[(y * 640 + x) * 4 + 3] > 110) lc.fillRect(x * K, y * K, D, D);
  return {ground: ground.toDataURL('image/png'), lit: lit.toDataURL('image/png')};
}

function expandInstances(root) {
  const list = [];
  root.traverse((o) => { if (o.isInstancedMesh) list.push(o); });
  const m = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  let n = 0;
  for (const im of list) {
    const parent = im.parent;
    const base = (parent && parent.name) ? parent.name : 'part';
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m); m.decompose(pos, q, sc);
      const mesh = new THREE.Mesh(im.geometry, im.material);
      mesh.position.copy(pos); mesh.quaternion.copy(q); mesh.scale.copy(sc);
      mesh.name = `${base}__${im.material.name || 'mat'}__i${n++}`;
      parent.add(mesh);
    }
    parent.remove(im);
  }
  return n;
}

async function run() {
  await loadFont();
  const A = ACCENTS.plasma;
  const lp = createLaptop('plasma');
  lp.parts.glowLight.removeFromParent();
  const names = lp.parts;
  lp.root.name = 'kiln'; names.base.name = 'base'; names.lid.name = 'lid'; names.hinge.name = 'hinge';
  const expanded = expandInstances(lp.root);
  // screen map comes from the hi-res files, so keep the GLB small
  lp.root.traverse((o) => { if (o.isMesh && o.material && o.material.name === 'screen') { o.material.map = null; } });
  // unique mesh names for the rest
  const seen = new Map();
  lp.root.traverse((o) => { if (o.isMesh) { const b = o.name || (o.material && o.material.name) || 'mesh'; const c = (seen.get(b) || 0) + 1; seen.set(b, c); if (!o.name || c > 1) o.name = `${b}_${c}`; } });
  lp.root.scale.setScalar(0.01);
  lp.root.updateMatrixWorld(true);
  const exporter = new GLTFExporter();
  const glb = await new Promise((res, rej) => exporter.parse(lp.root, res, rej, {binary: true, onlyVisible: false, maxTextureSize: 2048}));
  const bytes = new Uint8Array(glb);
  let bin = ''; const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  const screen = hiresScreen(A);
  return {glb: btoa(bin), glbBytes: bytes.length, stats: lp.stats, expanded, screenGround: screen.ground, screenLit: screen.lit};
}
window.EXPORT = {run};
