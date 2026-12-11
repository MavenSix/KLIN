// Stage: renderer, soft key light with shadow, room environment, a shadow-catching floor, bloom for the plasma.
// No custom shaders, so no NaN can travel through the bloom chain.
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

function gradientBackground(top, bottom, w = 8, h = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createStage(canvasEl, {width, height, pixelRatio = 1, bg = 'paper', shadows = true, shadowSize = 2048} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas: canvasEl, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true});
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = (bg === 'dark' ? 0.95 : 1.0);
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const MODES = {
    paper: {top: '#c4ccd1', bottom: '#b4bcc2', floor: 0.28, env: 0.55, key: 2.6, fill: 0.6, bloom: 0.4, thr: 0.92, exposure: 1.0},
    dark: {top: '#140703', bottom: '#050200', floor: 0.6, env: 0.55, key: 1.35, fill: 0.4, bloom: 0.75, thr: 1.0, exposure: 0.95},
  };
  const palette = MODES[bg];
  scene.background = gradientBackground(palette.top, palette.bottom);

  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = palette.env;

  const key = new THREE.DirectionalLight(0xfff2e0, palette.key);
  key.position.set(-34, 70, 40);
  key.castShadow = shadows;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.camera.left = -45; key.shadow.camera.right = 45; key.shadow.camera.top = 45; key.shadow.camera.bottom = -45;
  key.shadow.camera.near = 10; key.shadow.camera.far = 200;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 5;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdde6ff, palette.fill);
  fill.position.set(50, 30, -20); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xff7a2e, bg === 'dark' ? 0.9 : 0); rim.position.set(40, 25, -60); scene.add(rim);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({opacity: palette.floor}));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; floor.receiveShadow = true; scene.add(floor);

  const camera = new THREE.PerspectiveCamera(28, width / height, 1, 600);

  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(width, height);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), palette.bloom, 0.7, palette.thr);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  function resize(w, h, pr = pixelRatio) {
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    composer.setPixelRatio(pr); composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function render() { composer.render(); }
  function setMode(mode) {
    const m = MODES[mode];
    scene.background = gradientBackground(m.top, m.bottom);
    scene.environmentIntensity = m.env; key.intensity = m.key; fill.intensity = m.fill; rim.intensity = mode === 'dark' ? 0.9 : 0; bloomPass.threshold = m.thr; renderer.toneMappingExposure = m.exposure;
    floor.material.opacity = m.floor; bloomPass.strength = m.bloom;
  }
  return {renderer, scene, camera, composer, bloomPass, key, fill, floor, resize, render, setMode};
}

// camera presets for the still loop
export const POSES = {
  A: {open: 112, explode: 0, yaw: 48, cam: [-30, 74, 48], target: [-1, 4, 1], fov: 30, spin: 0},
  B: {open: 100, explode: 1, yaw: 24, cam: [-24, 54, 84], target: [0, 15, 3], fov: 30, spin: 0},
  C: {open: 100, explode: 0, yaw: 0, cam: [-3, 30, 36], target: [-2, 3, 0], fov: 30, spin: 0},
  D: {open: 100, explode: 0, yaw: 0, cam: [0, 14, 44], target: [0, 12, 0], fov: 30, spin: 0},
  H: {open: 100, explode: 0.55, yaw: 28, cam: [-30, 52, 74], target: [0, 10, 0], fov: 30, spin: 0},
  R: {open: 106, explode: 0, yaw: 30, cam: [-34, 38, 62], target: [-1, 6, 1], fov: 30, spin: 0},
};
