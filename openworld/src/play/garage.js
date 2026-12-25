// 自分の車: 買う・呼ぶ・借りる・売る
import { PAINTS } from '../cars/models.js';
import { MODELS } from '../cars/models.js';
import { NEW_CARS, RENT, USED } from './data.js';
import { curbNear } from './spots.js';
import { garage } from './wallet.js';

export function createGarage(X, P) {
  const { G, save, hud, clock, sound } = X, list = () => save.owned, out = (e) => G.rides.find((r) => r.own === e);
  /** 道の端の、空いている所へ車を置く */
  function put(o) { const m = G.me; let p = curbNear(G.land, m.x, m.z); if (G.rides.some((r) => Math.hypot(r.x - p[0], r.z - p[1]) < 5)) { const s = Math.sin(p[2]), c = Math.cos(p[2]); p = [p[0] - s * 7, p[1] - c * 7, p[2]]; } for (const c of [...G.traffic.cars]) if (Math.hypot(c.x - p[0], c.z - p[1]) < 7) G.traffic.remove(c); const r = G.newRide({ ...o, x: p[0], y: 0.05, z: p[1], yaw: p[2], owned: true }); G.rides.push(r); P.pins(); return r; }
  const S = {
    list, out, room: () => garage(save), left: () => garage(save) - list().length, full: () => list().length >= garage(save), price: (k) => MODELS[k].price, news: () => NEW_CARS[G.land.base].map((k) => [k, MODELS[k]]), used: () => USED.filter(([, , l]) => !l || l === G.land.base).map(([k, y]) => [k, MODELS[k], y]), rents: () => RENT[G.land.base].map(([k, y]) => [k, MODELS[k], y]),
    buy(kind, yen, color, old = false) { if (S.full()) return hud.say('置く場所がありません。家を持つと、置ける車が増えます。', 4); if (!P.pay(yen)) return hud.say('お金が足りません。'); const e = { kind, color: color ?? PAINTS[Math.floor(Math.random() * PAINTS.length)], old }; list().push(e); S.call(e); hud.say(`${MODELS[kind].name}が、あなたの車になりました！`, 4.5); },
    call(e) { if (G.mode !== 'walk' || G.me.y > 3) return hud.say('地上で、車から降りて呼んでください。'); const r = out(e); if (r) G.rides.splice(G.rides.indexOf(r), 1); const n = put(e); n.own = e; hud.say(`${n.model.name}を、近くの道に回しました。`, 3.5); sound.horn(); },
    sell(e) { const i = list().indexOf(e); if (i < 0) return; const r = out(e); if (r && G.ride === r) return hud.say('降りてから売りましょう。'); if (r) G.rides.splice(G.rides.indexOf(r), 1); list().splice(i, 1); P.earn(S.worth(e), MODELS[e.kind].name); P.pins(); }, worth: (e) => Math.round((e.old ? (USED.find(([k]) => k === e.kind)?.[1] || MODELS[e.kind].price * 0.2) * 0.7 : MODELS[e.kind].price * 0.6)),
    rent(kind, yen) { if (G.mode !== 'walk' || G.me.y > 3) return hud.say('地上で、車から降りて借りてください。'); if (!P.pay(yen)) return hud.say('お金が足りません。'); const r = put({ kind, color: PAINTS[Math.floor(Math.random() * 7)] }); r.rent = clock.day; hud.say(`${r.model.name}を借りました。あすの朝まで使えます。`, 4.5); },
    /** 管理者のコマンドで出す車（車庫には入らない） */
    spawn(kind, color = MODELS[kind].fixed) { const L = G.rides.filter((r) => r.gift && r !== G.ride); if (L.length > 3) G.rides.splice(G.rides.indexOf(L[0]), 1); const r = put({ kind, color: color ?? PAINTS[Math.floor(Math.random() * 7)] }); r.gift = 1; return r; },
    /** キャンピングカー: 運転するか、中で寝る */
    camp(r) { const { dialog } = X, m = G.me, bed = (to, text) => () => { if (P.cops.level > 0) return hud.say('追われている間は、眠れません。', 3); dialog.close(); P.sleep(to, text); }; dialog.show({ who: r.model.name, text: 'ベッドと台所のある、動く家です。', near: { x: m.x, z: m.z }, picks: [{ t: '運転する', f: () => { dialog.close(); G.enter(r); } }, { t: '中で、朝まで寝る', f: bed(7) }, { t: '夕方まで休む', off: clock.hour > 16.5 || clock.hour < 5, f: bed(17.4, '夕方になりました') }, { t: 'やめる', f: () => dialog.close() }] }); },
    /** 日付が変わった時: 借りた車を返す */
    day() { const n = G.rides.length; G.rides = G.rides.filter((r) => !(r.rent && r.rent < clock.day && r !== G.ride)); if (G.rides.length < n) hud.say('レンタカーを返しました。', 3); },
  }; return S;
}
