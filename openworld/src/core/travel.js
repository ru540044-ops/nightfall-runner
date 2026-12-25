// 飛行機での旅: カウンターで買う → 離陸 → 幕の間に国を入れ替える → 着陸 → 空港の前に降りる
import { LANDS } from '../world/lands.js';
import { createMesher } from '../world/jp/mesh.js';
import { BEND } from '../world/bend.js';
import { pack } from '../world/chunk.js';
import { lookLens } from '../render/lens.js';
import { jet } from '../world/us/shapes.js';
import { routesOf } from './routes.js';

/** 街ごとの、いつもの便 */
export const TRIPS = Object.fromEntries(['jp', 'us', 'tokyo', 'newyork'].map((k) => [k, routesOf(k)[0]]));
const TAKE = 11, LANDING = 10, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t);
/** 飛行機の位置。k = 'take' | 'land'、t 秒。戻り [進んだ割合 -1..1, 高さ, 機首の上げ] */
export function flightPose(k, t) { if (k === 'take') { const s = -0.82 + 0.021 * t * t * (1 + t * 0.012), up = clamp((t - 6.2) / 4.8); return [s, up * up * 78, ease(clamp((t - 5.6) / 1.6)) * 0.2 * (1 - 0.2 * up)]; } const q = clamp(t / LANDING), down = clamp(1 - t / 6.4); return [-1.06 + 1.5 * (1 - (1 - q) ** 1.7), down ** 1.25 * 62, 0.075 * clamp((7.6 - t) / 1.4)]; }
/** 本物の街: 海の上を飛んでいる所だけを見せる。戻り [進んだ割合, 高さの足し分, 機首の上げ] */
export function skyPose(k, t) { return k === 'take' ? [-0.72 + t * 0.12, ease(clamp(t / TAKE)) * 70, 0.05 + 0.1 * ease(clamp(t / 3))] : [-0.7 + t * 0.105, -ease(clamp(t / LANDING)) * 60, 0.035]; }
/** load(街) = 本物の街のデータを取る（終わったら visit できる） */
export function createTravel({ G, scene, surface, camera, clock, save, hud, dialog, veil, visit, busy, load = null }) {
  let mesh = null, phase = '', t = 0, trip = null, land = null; const show = () => { if (!mesh) { mesh = surface.mesh(pack(jet(createMesher(0, 0).at(0, 0, 0), { c: 0x1f4a8a, c2: 0xd9a520 })), 0, 0); mesh.matrixAutoUpdate = true; mesh.rotation.order = 'YXZ'; } scene.add(mesh); };
  /** 滑走路 (rx, rz) と同じ平らな面の上で、(x, y, z) から (tx, ty, tz) を見る */
  const level = (x, y, z, tx, ty, tz, rx, rz) => { lookLens(camera, x, y, z, tx, ty, tz); const a = camera.at, o = BEND.to(rx, 0, rz, {}); camera.position.set(x + o.x - rx, y + o.y, z + o.z - rz); camera.rotation.set(a.pitch, a.yaw, 0); };
  function pose(k, dt) {
    const [x, z, len] = land.air.run, L = land.air.lift || 0, q = L ? skyPose(k, t) : flightPose(k, t), s = q[0], y = q[1] + L, up = q[2], px = x + s * len * 0.5; const o = BEND.to(x, 0, z, {}); mesh.position.set(px + o.x - x, 0.15 + y + o.y, o.z); mesh.rotation.set(-up, Math.PI / 2, 0); const near = k === 'take' ? 34 + t * 1.6 : 58 - Math.min(20, t * 2.4), side = land.air.side || 1; level(px + (k === 'take' ? 26 - t * 2.2 : 34 - t * 3), L ? y + (k === 'take' ? 9 - t * 0.5 : 4 + t * 0.6) : 3.2 + y * 0.82 + t * 0.12, z - side * near, px, 4 + y, z, x, z); if (camera.fov !== 52) { camera.fov = 52; camera.updateProjectionMatrix(); } G.me.x = px; G.me.z = z; void dt;
  }
  /** 国と時刻を入れ替える */
  const swap = () => {
    phase = 'cross'; t = 0; const h = clock.hour + trip.shift; clock.hour = h; clock.addDays(trip.days + (h >= 24 ? 1 : 0)); const A = LANDS[trip.to]().air, [x, z, len] = A.run;
    visit(trip.to, [x - len * 0.2, 0.2, z, 0]); land = G.land; G.mode = 'fly'; hud.mode('fly'); hud.prompt(''); level(x - len * 0.3, 40 + (A.lift || 0), z - 60 * (A.side || 1), x, A.lift || 0, z, x, z);
  };
  const T = {
    get phase() { return phase; },
    /** カウンターの近くか */
    near(m) { const a = G.land?.air; return !!a && Math.abs(m.y) < 2 && (a.near ? Math.hypot(m.x - a.desk[0], m.z - a.desk[1]) < a.near : Math.hypot(m.x - a.desk[0], (m.z - a.desk[1]) * 2) < 14); },
    /** 離陸の場面から始める（席の代金は flight.js が受け取る） */
    start(way = null) { trip = way?.to ? way : TRIPS[G.land.id]; land = G.land; t = 0; phase = 'take'; G.mode = 'fly'; hud.mode('fly'); hud.prompt(''); show(); },
    /** 幕の間に、国と時刻を入れ替える */
    cross(way = null) {
      trip = way?.to ? way : trip || TRIPS[G.land.id]; phase = 'cross'; t = 0; if (LANDS[trip.to]().real && load) { phase = 'load'; G.mode = 'fly'; hud.mode('fly'); hud.prompt(''); load(trip.to).then(() => { if (phase === 'load') swap(); }, () => { phase = ''; trip = null; G.place(land.air.out); hud.mode('walk'); veil.set(false); T.onLost?.(); hud.say('天気が悪く、もとの空港に引き返しました。電波の良い所で、もう一度ためしてください。', 7); }); } else swap();
    },
    /** 1 こま。飛んでいない時は何もしない */
    step(dt) {
      if (!phase) return; t += dt;
      if (phase === 'take') { pose('take', dt); veil.set(t > TAKE - 0.9, trip.name + 'へ', trip.hours + 'の空の旅'); if (t > TAKE) { scene.remove(mesh); phase = ''; if (!T.onUp?.()) T.cross(); } }
      else if (phase === 'load') veil.set(true, trip.name + 'へ', '街の地図を読みこんでいます…');
      else if (phase === 'cross') { veil.set(true, trip.name + 'へ', '着陸の準備をしています…'); if ((t > 2.5 && !busy()) || t > 25) { phase = 'land'; t = 0; show(); } }
      else { pose('land', dt); veil.set(t > LANDING - 0.7, 'ようこそ、' + trip.name + 'へ', ''); if (t > LANDING) { scene.remove(mesh); phase = ''; const a = G.land.air.out; G.place(a); hud.mode('walk'); setTimeout(() => veil.set(false), 500); trip = null; const q = T.onArrive?.(G.land.id); hud.say((q ? q + '　' : '') + (G.land.air.back || '') + (G.land.roads.side > 0 ? 'ここは左側通行です。' + (G.land.air.back ? '' : '空港の前で、車を借りられます。') : 'アメリカは右側通行です。運転に気をつけてください。'), 7); } }
    },
  };
  return T;
}
