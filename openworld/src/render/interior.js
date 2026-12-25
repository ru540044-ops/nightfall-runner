// 家の中を見せる: 部屋の形・明かり・窓の外の本物の街（窓から見える景色は、外に置いたカメラで 1 面ずつ写し続ける）
import { BEND } from '../world/bend.js';
import * as THREE from 'three';
import { U } from './shared.js';

const FACE = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], UP = [[0, -1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, -1, 0]], SIDE = { E: 0, W: 1, S: 4, N: 5 };
const PANE = { vertexShader: 'varying vec3 vW; varying vec2 vQ; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vQ = uv; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `
uniform samplerCube tOut; uniform float uGain; uniform vec2 uTurn; uniform vec3 uMid; uniform vec3 uIn; uniform vec3 uWall; uniform vec3 uOval; varying vec3 vW; varying vec2 vQ;
void main() { float rim = 0.; if (uOval.x > 0.) { vec2 q = vec2(mod(vQ.x * uOval.y, uOval.x) - uOval.x * .5, (vQ.y - .5) * uOval.z), e = abs(q) - vec2(.03, .075); float s = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - .092; if (s > .034) discard; if (s > 0.) { gl_FragColor = vec4(vec3(1., .97, .92) * uIn.r * (1.3 - .5 * smoothstep(.0, .034, .034 - s) + .22 * q.y / .17) + vec3(.012), 1.); return; } rim = smoothstep(-.022, 0., s); }
  vec3 v = normalize(vW - cameraPosition), d = (cameraPosition - uMid) + v * 26.; d = vec3(d.x * uTurn.x + d.z * uTurn.y, d.y, d.z * uTurn.x - d.x * uTurn.y); float f = uOval.x < 0. ? 0. : pow(max(1. - abs(dot(v, uWall)), 0.), 4.); gl_FragColor = vec4(textureCube(tOut, d).rgb * uGain * (1. - f * .8) + (uOval.x < 0. ? vec3(0.) : uIn * (.02 + f * .5)), 1.); gl_FragColor.rgb *= 1. - .6 * rim; }` };
export function createInterior({ scene, renderer, camera, surface, clouds = null, size = 768 }) {
  let mesh = null, panes = [], rt = null, eye = null, faces = [], next = 0, home = null, quick = 0; const cam = new THREE.PerspectiveCamera(90, 1, 0.3, 4200), look = new THREE.Vector3(), sky = new THREE.Color();
  cam.coordinateSystem = THREE.WebGLCoordinateSystem;
  const quad = (w) => { const g = new THREE.PlaneGeometry(w.w, w.h), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PANE, uniforms: { tOut: { value: null }, uGain: { value: 1 }, uTurn: { value: new THREE.Vector2(1, 0) }, uMid: { value: new THREE.Vector3() }, uIn: { value: new THREE.Color() }, uWall: { value: new THREE.Vector3(w.nx, 0, w.nz) }, uOval: { value: new THREE.Vector3(w.oval || 0, w.w, w.h) } } })); m.position.set(w.x - (w.oval > 0 ? 0 : w.nx * 0.03), w.y, w.z - w.nz * 0.03); if (w.side === 'R') m.rotation.x = Math.PI / 2; else m.rotation.y = Math.atan2(w.nx, w.nz); m.layers.set(1); scene.add(m); return m; };
  /** 1 つの向きの外の景色を写す */
  function shoot(i) { const old = renderer.getRenderTarget(), f = FACE[i], u = UP[i]; cam.position.set(...eye); cam.up.set(...u); cam.lookAt(look.set(eye[0] + f[0], eye[1] + f[1], eye[2] + f[2])); cam.updateMatrixWorld(); const E = scene.environmentIntensity; scene.environmentIntensity = home.env ?? E; const r = U.uRoom.value, w = U.uWet.value, a = U.uAir.value.x; U.uRoom.value = 0; U.uWet.value = home.wet; U.uAir.value.x = home.air; renderer.setRenderTarget(rt, i); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(old); U.uRoom.value = r; U.uWet.value = w; U.uAir.value.x = a; scene.environmentIntensity = E; }
  return {
    get on() { return !!home; }, get eye() { return eye; },
    /** h = buildHome の結果、at = 窓の景色を写す場所、open(dx, dz) = その向きの見通し（m）、sky = 雲の上（街のかわりに、空と雲だけを写す） */
    enter(h, at, open, sky = false) {
      this.leave(); home = { h, env: 1, wet: 0, air: 0, sky }; const J = BEND.to(at[0], at[1], at[2], {}), turn = BEND.yaw(at[0], at[1], at[2], 0); eye = [J.x, J.y, J.z]; cam.layers.set(sky ? 2 : 0); cam.far = sky ? 14000 : 30000; cam.updateProjectionMatrix(); clouds?.show(sky); if (sky) clouds?.at(...eye, 0); mesh = surface.mesh(h.solid, h.at[0], h.at[2]); mesh.layers.set(1); scene.add(mesh); rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); panes = h.wins.map(quad);
      // 窓の外がすぐ壁の時は、見通しのよい向きの景色に替える
      const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]], far = dirs.map(([x, z]) => open(x, z)), id = { E: 0, S: 1, W: 2, N: 3 }, best = far.indexOf(Math.max(...far)), used = new Set([2]); h.wins.forEach((w, i) => { const own = id[w.side] ?? 0, to = w.oval < 0 || far[own] > 14 ? own : best, k = ((to - own) * Math.PI) / 2 - turn, m = panes[i].material.uniforms; m.tOut.value = rt.texture; m.uTurn.value.set(Math.cos(k), -Math.sin(k)); if (h.open) m.uMid.value.set(h.at[0] + h.plan.w / 2, h.at[1] + 1.4, h.at[2] + h.plan.d / 2); else m.uMid.value.set(w.x, w.y, w.z); for (const q of [to, (to + 1) % 4, (to + 3) % 4]) used.add(SIDE['ESWN'[q]]); }); used.add(3); if (h.open) for (const q of [0, 1, 4, 5]) used.add(q); faces = [...used];
      for (let i = 0; i < 8; i++) { const b = h.bulbs[i], w = (h.glow || h.wins)[i]; U.uRoomB.value[i].set(b?.x || 0, b?.y || 0, b?.z || 0, b?.k || 0); U.uRoomW.value[i].set(w?.x || 0, w?.y || 0, w?.z || 0, w ? w.w * w.h : 0); U.uRoomN.value[i].set(w?.nx || 0, w?.nz || 0); }
      camera.layers.set(1); quick = 2;
    },
    leave() { if (!home) return; home = null; clouds?.show(false); scene.remove(mesh); mesh.geometry.dispose(); mesh = null; for (const p of panes) { scene.remove(p); p.geometry.dispose(); p.material.dispose(); } panes = []; rt.dispose(); rt = null; U.uRoom.value = 0; camera.layers.set(0); },
    /** 空と灯りの値を決めた後に、毎こま呼ぶ。L = daylight の結果、every = 何こまごとに 1 面写すか */
    update(L, lit, every, tick) {
      if (!home) return null; const day = L.day * (1 - 0.45 * L.over); home.env = 0.92 + 0.5 * L.night; home.wet = U.uWet.value; home.air = U.uAir.value.x; U.uRoom.value = 1; U.uWet.value = 0; U.uAir.value.x = 0; U.uRoomLit.value = lit; sky.setRGB(1.02, 0.98, 0.93).multiplyScalar(1.75 * day + 0.03); if (L.day > 0.3) sky.lerp(new THREE.Color(1.3, 1.02, 0.72).multiplyScalar(day), Math.max(0, 0.35 - L.el) * 1.2); if (home.h.open) sky.multiplyScalar(2.2).addScalar(0.05); U.uRoomSky.value.copy(sky);
      for (const p of panes) { const u = p.material.uniforms; u.uGain.value = 0.58; u.uIn.value.setRGB(1, 0.78, 0.52).multiplyScalar(lit * (home.sky ? 0.2 + 0.3 * day : 0.5)); }
      const all = quick > 0; if (all) { quick--; for (const i of faces) { rt.texture.generateMipmaps = i === faces[faces.length - 1]; shoot(i); } } else if (tick % (home.sky ? 2 : every) === 0) { next = (next + 1) % faces.length; rt.texture.generateMipmaps = home.sky || next === faces.length - 1; shoot(faces[next]); }
      return { expo: 1.5 + 0.8 * day * (1 - lit * 0.3), env: 0.06 + 0.1 * day };
    },
    /** 部屋にいる間に、外の街を外の明かりで描く（SNS の写真） */
    outside(f) { if (!home) return f(); const r = U.uRoom.value, w = U.uWet.value, a = U.uAir.value.x; U.uRoom.value = 0; U.uWet.value = home.wet; U.uAir.value.x = home.air; const v = f(); U.uRoom.value = r; U.uWet.value = w; U.uAir.value.x = a; return v; },
    again() { quick = 2; },
    /** 部屋にいたまま、外の街を映す（配信を見ている間）。false = 部屋にもどる */
    pause(v) { if (!home) return; if (v) { U.uRoom.value = 0; U.uWet.value = home.wet; U.uAir.value.x = home.air; camera.layers.set(0); } else { camera.layers.set(1); quick = 1; } },
    /** 空の上: 進んだ道のり（m）に合わせて、雲を後ろへ流す */
    fly(miles) { if (home?.sky) clouds?.at(...eye, miles); },
  };
}
