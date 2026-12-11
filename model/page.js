// Landing page runtime: one fixed WebGL stage behind scrolling copy. Scroll position picks the camera, the lid angle,
// the explode amount and the marked layer. Sections carry data-cam; the teardown section has its own scroll range.
import * as THREE from 'three';
import {createLaptop, loadFont, SCREEN_LINES} from './laptop.js';
import {createStage} from './stage.js';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const rad = THREE.MathUtils.degToRad;

// open: lid angle in degrees. explode: 0 to 1. yaw: turn of the machine. shift: fraction of the viewport width the machine moves right.
const CAMS = {
  hero:   {open: 106, explode: 0, yaw: 30, cam: [-34, 38, 62], target: [-1, 6, 1], fov: 30, shift: 0.225, shiftY: 0},
  screen: {open: 100, explode: 0, yaw: 0, cam: [0, 15, 46], target: [0, 12, 0], fov: 30, shift: -0.2, shiftY: 0},
  keys:   {open: 100, explode: 0, yaw: -38, cam: [8, 36, 46], target: [2, 4, -1], fov: 30, shift: 0.3, shiftY: 0},
  tear0:  {open: 100, explode: 0, yaw: 28, cam: [-30, 52, 74], target: [0, 10, 0], fov: 30, shift: 0.2, shiftY: 0},
  tear1:  {open: 100, explode: 1, yaw: 24, cam: [-24, 54, 92], target: [0, 15, 3], fov: 30, shift: 0.2, shiftY: 0},
  rugged: {open: 104, explode: 0, yaw: 34, cam: [-44, 24, 68], target: [-12, 3, 2], fov: 30, shift: -0.31, shiftY: -0.09},
  spec:   {open: 100, explode: 0, yaw: 52, cam: [-34, 60, 56], target: [0, 4, 0], fov: 30, shift: 0.22, shiftY: 0},
};
const NUM = ['open', 'explode', 'yaw', 'fov', 'shift', 'shiftY'];
const VEC = ['cam', 'target'];
const mix = (a, b, t) => {
  const o = {};
  for (const k of NUM) o[k] = lerp(a[k], b[k], t);
  for (const k of VEC) o[k] = a[k].map((v, i) => lerp(v, b[k][i], t));
  return o;
};
const copyCam = (c) => ({...c, cam: [...c.cam], target: [...c.target]});

function glOk() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
function fail(msg) {
  root.classList.add('no-gl');
  const st = document.getElementById('status');
  if (st) { st.textContent = msg; st.hidden = false; }
}

async function boot() {
  const canvasEl = document.getElementById('stage');
  const statusEl = document.getElementById('status');
  await loadFont();
  const narrow = () => window.innerWidth < 820;
  const pr = () => Math.min(window.devicePixelRatio || 1, narrow() ? 1.5 : 1.75);
  let W = window.innerWidth, H = window.innerHeight;
  const stage = createStage(canvasEl, {width: W, height: H, pixelRatio: pr(), bg: 'dark', shadowSize: narrow() ? 1024 : 2048});
  const {scene, camera, renderer} = stage;
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
  canvasEl.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('The graphics context was lost. Reload the page to bring the 3D view back.'); });

  const lp = createLaptop('plasma');
  scene.add(lp.root);

  // warm pool of light under the machine so it does not float on black
  {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(128, 128, 4, 128, 128, 128);
    r.addColorStop(0, 'rgba(255,102,0,0.34)'); r.addColorStop(0.45, 'rgba(99,42,0,0.16)'); r.addColorStop(1, 'rgba(26,8,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}));
    pool.rotation.x = -Math.PI / 2; pool.position.y = -0.06; scene.add(pool);
  }

  // marker frame for the layer in the list: four thin bars, resized per layer so it hugs the part
  const marker = new THREE.Group();
  const bars = [];
  {
    const mm = new THREE.MeshBasicMaterial({color: new THREE.Color(1.0, 0.42, 0.05).multiplyScalar(1.5), toneMapped: false});
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), mm); marker.add(m); bars.push(m); }
    marker.visible = false; lp.root.add(marker);
  }
  const LID_KEYS = new Set(['bezel', 'glass', 'lcd', 'backlight', 'display board', 'lid shell']);
  let markW = 0, markD = 0;
  function sizeMarker(key) {
    let w = 28, d = 21.4, z = 0;
    if (LID_KEYS.has(key)) { w = 22.6; d = 19; z = 0; }
    else if (key === 'hinge') { w = 21; d = 2.6; z = 9.2; }
    if (w === markW && d === markD && marker.position.z === z) return;
    markW = w; markD = d; marker.position.z = z;
    const t = 0.14;
    bars[0].scale.set(w, 1, t); bars[0].position.set(0, 0, d / 2);
    bars[1].scale.set(w, 1, t); bars[1].position.set(0, 0, -d / 2);
    bars[2].scale.set(t, 1, d); bars[2].position.set(w / 2, 0, 0);
    bars[3].scale.set(t, 1, d); bars[3].position.set(-w / 2, 0, 0);
  }

  // ---- layer list ----
  const items = [...document.querySelectorAll('#layers li')];
  const layerButtons = items.map((li) => li.querySelector('button'));
  const layerKeys = items.map((li) => li.dataset.layer);
  const layerScreen = items.map((li) => li.dataset.screen);

  // ---- anchors ----
  let anchors = [];
  let tear = {top: 0, h: 1};
  const secs = [...document.querySelectorAll('[data-cam]')];
  function measure() {
    W = window.innerWidth; H = window.innerHeight;
    const sy = window.scrollY;
    anchors = [];
    for (const el of secs) {
      const r = el.getBoundingClientRect();
      const top = r.top + sy, h = r.height;
      if (el.id === 'teardown') {
        tear = {top, h};
        const span = Math.max(1, h - H);
        anchors.push({y: top, cam: CAMS.tear0}, {y: top + span * 0.22, cam: CAMS.tear1}, {y: top + span, cam: CAMS.tear1});
      } else {
        anchors.push({y: Math.max(0, top + h / 2 - H / 2), cam: CAMS[el.dataset.cam]});
      }
    }
    anchors.sort((a, b) => a.y - b.y);
    if (anchors.length) anchors[0].y = 0;
    stage.resize(W, H, pr());
  }
  function camAt(y) {
    if (!anchors.length) return CAMS.hero;
    if (y <= anchors[0].y) return anchors[0].cam;
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i], b = anchors[i + 1];
      if (y < b.y) return mix(a.cam, b.cam, smooth((y - a.y) / Math.max(1, b.y - a.y)));
    }
    return anchors[anchors.length - 1].cam;
  }

  // ---- chapter indicator ----
  const chapLinks = [...document.querySelectorAll('#chapters a')];
  const chapSecs = chapLinks.map((a) => document.querySelector(a.getAttribute('href')));
  function setChapter(y) {
    let idx = 0;
    chapSecs.forEach((s, i) => { if (s && s.getBoundingClientRect().top + window.scrollY - H * 0.55 <= y) idx = i; });
    chapLinks.forEach((a, i) => { if (i === idx) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }

  // ---- screen text ----
  let screenKey = '';
  function drawScreen(key, lines, cursorRow, cursorCol) {
    if (key === screenKey) return;
    screenKey = key;
    lp.screen.draw({lines, cursorRow, cursorCol, cursor: key.endsWith('|1')});
  }
  const pad2 = (n) => String(n).padStart(2, '0');

  // ---- state and loop ----
  let cur = copyCam(CAMS.hero);
  let pointerX = 0, pointerY = 0, px = 0, py = 0;
  window.addEventListener('pointermove', (e) => { pointerX = e.clientX / window.innerWidth - 0.5; pointerY = e.clientY / window.innerHeight - 0.5; }, {passive: true});
  let markY = 0, activeLayer = -1;
  const t0 = performance.now();
  let last = t0, first = true;
  lp.setScreenLevel(reduce ? 1 : 0.25, 3);

  const layerList = document.getElementById('layers');
  function setActiveButtons(i) {
    layerButtons.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const li = items[i];
    if (li && layerList && layerList.scrollHeight > layerList.clientHeight) layerList.scrollTop = li.offsetTop - layerList.clientHeight / 2 + li.offsetHeight / 2;
  }

  function frame(now) {
    if (window.KILN_PAGE) window.KILN_PAGE.frames++;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    const y = window.scrollY;
    const target = camAt(y);
    const k = reduce ? 1 : 1 - Math.exp(-dt * 5.5);
    for (const key of NUM) cur[key] = lerp(cur[key], target[key], k);
    for (const key of VEC) cur[key] = cur[key].map((v, i) => lerp(v, target[key][i], k));
    px = lerp(px, pointerX, reduce ? 0 : 0.06); py = lerp(py, pointerY, reduce ? 0 : 0.06);

    lp.setPose({open: cur.open, explode: cur.explode});
    const drift = reduce ? 0 : Math.sin(t * 0.25) * 3;
    lp.root.rotation.y = rad(cur.yaw + drift + px * 7);
    camera.fov = cur.fov;
    const mob = narrow();
    const mult = mob ? clamp(0.95 / (W / H), 1, 2.2) : 1;
    const tx = mob ? cur.target[0] * 0.35 : cur.target[0];
    camera.position.set(tx + (cur.cam[0] - cur.target[0]) * mult + px * 2.2, cur.target[1] + (cur.cam[1] - cur.target[1]) * mult - py * 2.2, cur.target[2] + (cur.cam[2] - cur.target[2]) * mult);
    camera.lookAt(tx, cur.target[1], cur.target[2]);
    const sh = narrow() ? 0 : cur.shift;
    const shY = narrow() ? 0.17 : cur.shiftY;
    if (sh !== 0 || shY !== 0) camera.setViewOffset(W, H, -sh * W, shY * H, W, H); else camera.clearViewOffset();
    camera.updateProjectionMatrix();

    // warm-up of the plasma
    if (!reduce && t < 1.8) lp.setScreenLevel(lerp(0.25, 1, 1 - Math.pow(1 - clamp(t / 1.6), 3)), 3);
    else if (t < 2.0 || first) lp.setScreenLevel(1, 3);

    // marked layer inside the teardown range
    const span = Math.max(1, tear.h - H);
    const p = (y - tear.top) / span;
    let idx = -1;
    if (p > 0.24 && p <= 1.02) idx = clamp(Math.floor(((p - 0.24) / 0.76) * layerKeys.length), 0, layerKeys.length - 1);
    if (idx !== activeLayer) { activeLayer = idx; setActiveButtons(idx); }
    if (idx >= 0 && cur.explode > 0.85) {
      const ty = lp.layerY(layerKeys[idx]);
      markY = marker.visible ? lerp(markY, ty, reduce ? 1 : 0.18) : ty;
      sizeMarker(layerKeys[idx]);
      marker.position.y = markY;
      marker.visible = true;
    } else marker.visible = false;

    // screen: boot listing, or the marked layer
    const blink = reduce ? 1 : Math.floor(t * 1.6) % 2;
    if (idx >= 0 && cur.explode > 0.85) {
      const lines = ['KILN FC-1 FIELD COMPUTER', 'STACK VIEW', '', `A>LAYER ${pad2(idx + 1)} OF ${pad2(layerKeys.length)}`, '', ' ' + layerKeys[idx].toUpperCase(), ' ' + layerScreen[idx]];
      drawScreen(`L${idx}|${blink}`, lines, 3, lines[3].length);
    } else {
      const dots = reduce ? 3 : (Math.floor(t * 1.6) % 3) + 1;
      const lines = [...SCREEN_LINES.slice(0, 12), 'LOADING ' + '.'.repeat(dots)];
      drawScreen(`H${dots}|${blink}`, lines, 12, lines[12].length);
    }

    stage.render();
    setChapter(y);
    if (first) { first = false; if (statusEl) statusEl.hidden = true; root.classList.add('gl-ready'); requestAnimationFrame(measure); }
    requestAnimationFrame(frame);
  }

  // layer buttons jump the page to the point where that layer is marked
  layerButtons.forEach((b, i) => b.addEventListener('click', () => {
    const span = Math.max(1, tear.h - H);
    const y = tear.top + span * (0.24 + ((i + 0.5) / layerKeys.length) * 0.76);
    window.scrollTo({top: y, behavior: reduce ? 'auto' : 'smooth'});
  }));

  let rz = 0;
  window.addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(measure); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  window.addEventListener('load', measure);
  measure();
  requestAnimationFrame(frame);
  const snap = () => { const t = camAt(window.scrollY); for (const k of NUM) cur[k] = t[k]; for (const k of VEC) cur[k] = [...t[k]]; px = py = 0; pointerX = pointerY = 0; };
  window.KILN_PAGE = {lp, stage, cur, measure, snap, CAMS, frames: 0, get anchors() { return anchors; }};
}

if (!glOk()) fail('This page draws a 3D model with WebGL, and your browser did not start it. A still of the machine is shown instead.');
else boot().catch((e) => { console.error(e); fail('The 3D view did not start. Reload the page, or try a browser with WebGL turned on. A still of the machine is shown instead.'); });
