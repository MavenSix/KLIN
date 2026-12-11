// Still-loop entry. window.KILN.render({pose:'A'|'B', accent:'plasma'|'green', w, h}) draws one frame on the paper backdrop.
import * as THREE from 'three';
import {createLaptop, loadFont} from './laptop.js';
import {createStage, POSES} from './stage.js';

const W = 1000, H = 1000;
const cv = document.createElement('canvas');
cv.width = W; cv.height = H; cv.style.cssText = 'position:fixed;left:0;top:0;width:1000px;height:1000px';
document.body.appendChild(cv);
document.body.style.margin = '0';

const state = {ready: false, built: {}, stage: null};
async function init() {
  await loadFont();
  state.stage = createStage(cv, {width: W, height: H, pixelRatio: 1, bg: 'paper', bloom: 0.4});
  state.ready = true;
}
function laptopFor(accent) {
  if (!state.built[accent]) {
    const lp = createLaptop(accent);
    lp.screen.draw({cursorRow: 12, cursorCol: 9});
    state.built[accent] = lp;
  }
  return state.built[accent];
}
window.KILN = {
  get ready() { return state.ready; },
  info(accent = 'plasma') { return laptopFor(accent).stats; },
  render({pose = 'A', accent = 'plasma', yaw, open, explode, bg = 'paper'} = {}) {
    const P = POSES[pose];
    const st = state.stage;
    st.setMode(bg);
    for (const k of Object.keys(state.built)) st.scene.remove(state.built[k].root);
    const lp = laptopFor(accent);
    st.scene.add(lp.root);
    lp.setPose({open: open ?? P.open, explode: explode ?? P.explode});
    lp.setScreenLevel(1, bg === 'dark' ? 3 : 1);
    lp.root.rotation.y = THREE.MathUtils.degToRad(yaw ?? P.yaw);
    st.camera.fov = P.fov; st.camera.updateProjectionMatrix();
    st.camera.position.set(...P.cam);
    st.camera.lookAt(...P.target);
    st.render();
    return lp.stats;
  },
};
init().catch((e) => { console.error('init failed', e); document.title = 'init failed: ' + e.message; });
