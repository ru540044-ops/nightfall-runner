// 飛行機での旅: カウンターで買う → 離陸 → 幕の間に国を入れ替える → 着陸 → 空港の前に降りる
import { LANDS } from '../world/lands.js';
import { createMesher } from '../world/jp/mesh.js';
import { pack } from '../world/chunk.js';
import { jet } from '../world/us/shapes.js';
import { money } from './money.js';

export const TRIPS = { jp: { to: 'us', name: 'アメリカ・サンタルナ', fare: 24800, fly: 'SL 107 便', hours: '約 10 時間', shift: -7, days: 0 }, us: { to: 'jp', name: '日本・星渡市', fare: 24800, fly: 'AS 108 便', hours: '約 12 時間', shift: 5, days: 1 } };
const TAKE = 11, LANDING = 10, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => t * t * (3 - 2 * t);
/** 飛行機の位置。k = 'take' | 'land'、t 秒。戻り [進んだ割合 -1..1, 高さ, 機首の上げ] */
export function flightPose(k, t) { if (k === 'take') { const s = -0.82 + 0.021 * t * t * (1 + t * 0.012), up = clamp((t - 6.2) / 4.8); return [s, up * up * 78, ease(clamp((t - 5.6) / 1.6)) * 0.2 * (1 - 0.2 * up)]; } const q = clamp(t / LANDING), down = clamp(1 - t / 6.4); return [-1.06 + 1.5 * (1 - (1 - q) ** 1.7), down ** 1.25 * 62, 0.075 * clamp((7.6 - t) / 1.4)]; }
export function createTravel({ G, scene, surface, camera, clock, save, hud, dialog, veil, visit, busy }) {
  let mesh = null, phase = '', t = 0, trip = null, land = null; const show = () => { if (!mesh) { mesh = surface.mesh(pack(jet(createMesher(0, 0).at(0, 0, 0), { c: 0x1f4a8a, c2: 0xd9a520 })), 0, 0); mesh.matrixAutoUpdate = true; mesh.rotation.order = 'YXZ'; } scene.add(mesh); };
  function pose(k, dt) {
    const [x, z, len] = land.air.run, [s, y, up] = flightPose(k, t), px = x + s * len * 0.5; mesh.position.set(px, 0.15 + y, z); mesh.rotation.set(-up, Math.PI / 2, 0); const near = k === 'take' ? 34 + t * 1.6 : 58 - Math.min(20, t * 2.4), side = k === 'take' ? 1 : 1; camera.position.set(px + (k === 'take' ? 26 - t * 2.2 : 34 - t * 3), 3.2 + y * 0.82 + t * 0.12, z - side * near); camera.lookAt(px, 4 + y, z); if (camera.fov !== 52) { camera.fov = 52; camera.updateProjectionMatrix(); } G.me.x = px; G.me.z = z; void dt;
  }
  const T = {
    get phase() { return phase; },
    /** カウンターの近くか */
    near(m) { const a = G.land?.air; return !!a && Math.abs(m.y) < 2 && Math.hypot(m.x - a.desk[0], (m.z - a.desk[1]) * 2) < 14; },
    desk() { const a = G.land.air, o = TRIPS[G.land.id], ok = save.yen >= o.fare; dialog.show({ who: a.name + ' 国際線カウンター', text: `${o.name}行き ${o.fly}、${o.hours}の空の旅です。片道 ${money(o.fare, G.land)}。${ok ? 'ご搭乗になりますか？' : 'お金が足りないようです。お仕事をしてから、またお越しください。'}`, picks: [{ t: '乗る', note: money(o.fare, G.land), off: !ok, f: () => { dialog.close(); T.start(); } }, { t: 'やめておく' }], near: { x: G.me.x, z: G.me.z } }); },
    start(free = false) { trip = TRIPS[G.land.id]; if (!free) save.yen -= trip.fare; land = G.land; t = 0; phase = 'take'; G.mode = 'fly'; hud.mode('fly'); hud.prompt(''); show(); },
    /** 1 こま。飛んでいない時は何もしない */
    step(dt) {
      if (!phase) return; t += dt;
      if (phase === 'take') { pose('take', dt); veil.set(t > TAKE - 0.9, trip.name + 'へ', trip.hours + 'の空の旅'); if (t > TAKE) { phase = 'cross'; t = 0; scene.remove(mesh); const h = clock.hour + trip.shift; clock.hour = h; clock.addDays(trip.days + (h >= 24 ? 1 : 0)); land = null; const L = LANDS[trip.to](), [x, z, len] = L.air.run; visit(trip.to, [x - len * 0.2, 0.2, z, 0]); land = G.land; G.mode = 'fly'; hud.mode('fly'); camera.position.set(x - len * 0.3, 40, z - 60); camera.lookAt(x, 0, z); } }
      else if (phase === 'cross') { veil.set(true, trip.name + 'へ', '着陸の準備をしています…'); if ((t > 2.5 && !busy()) || t > 25) { phase = 'land'; t = 0; show(); } }
      else { pose('land', dt); veil.set(t > LANDING - 0.7, 'ようこそ、' + trip.name + 'へ', ''); if (t > LANDING) { scene.remove(mesh); phase = ''; const a = G.land.air.out; G.place(a); hud.mode('walk'); setTimeout(() => veil.set(false), 500); hud.say(G.land.roads.side > 0 ? 'ここは左側通行です。空港の前で、車を借りられます。' : 'アメリカは右側通行です。運転に気をつけてください。', 6); T.onArrive?.(G.land.id); } }
    },
  };
  return T;
}
