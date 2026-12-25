// 街の店の中: 入る・席に座る・注文する・食べる・立ち読み。売り物としくみは shopui.js の窓をそのまま使う
import { buildRoom } from '../world/home/build.js';
import { CORNERS, ROOM_OF, TINT } from '../world/corner/plans.js';
import { goldPile } from '../world/corner/bank.js';
import { DISHES } from '../world/shop/dishes.js';
import { UP } from './room.js';
import { TITLE } from './shopui.js';
import { isOpen } from './shops.js';

export const hasRoom = (kind) => !!ROOM_OF[kind];
export function createCorner(X, P) {
  const { G, save, hud, dialog, clock, sound, prop } = X, R = P.rooms, act = (label, f) => ({ what: 'act', label, f }); let shop = null, Q = null, folk = [], seat = null, read = 0, dark = false;
  const play = (p, clip) => { if (p.clip === clip) return; p.from = p.clip; p.fromT = p.t; p.blend = 0; p.clip = clip; p.t = 0; }, order = () => P.shop.open(shop, seat ? '席を立つ' : 'もう少し見る', seat ? S.stand : null);
  const S = {
    get on() { return !!shop; }, get kind() { return shop?.kind || ''; }, get seat() { return seat; }, get night() { return dark; },
    /** quiet = 夜、裏口から（人がいない・暗い）。now = すぐに作る（お風呂からもどる時） */
    enter(t, quiet = false, now = false) {
      if (!quiet && !now && !isOpen(t.kind, clock.hour)) return P.shop.open(t); if (!quiet && P.heist.shut(t)) return hud.say(P.heist.shut(t), 3.5); if (P.cops.level > 0) return hud.say('警察に追われている間は、店に入れません。', 3); const m = G.me, s = Math.sin(t.yaw || 0), c = Math.cos(t.yaw || 0), f = (m.x - t.x) * s + (m.z - t.z) * c, k = Math.max(0, 1.3 - f);
      R.from([m.x + s * k, 0.2, m.z + c * k, t.yaw || 0]); const go = () => {
        shop = t; dark = quiet; const id = ROOM_OF[t.kind], base = CORNERS[id]; Q = { ...base, items: base.items.map((q) => (q[4]?.id === '*' ? [q[0], q[1], q[2], q[3], { ...q[4], id: t.id || 'h0' }, q[5] || 0] : q)) }; const o = [t.x - Q.door[0], UP, t.z - Q.door[1]];
        folk = quiet ? [] : [...Q.staff.map((q) => [q, 0]), ...Q.guests.map((q) => [q, 1])].map(([[k0, x, z, yaw = 0, a, b], g]) => { const sit = k0 === 'sit', kind = sit ? a : k0; G.people.kind(kind); return { kind, x: o[0] + x, y: UP + (sit ? 0.02 : 0), z: o[2] + z, yaw, home: yaw, clip: sit ? 'sit' : g ? 'idle2' : 'idle', t: x * 1.7 + z, fromT: 0, blend: 1, from: null, size: 1, skin: 1, top: sit ? undefined : a, low: sit ? undefined : b, hair: null, guest: g, sit }; });
        R.open(buildRoom(Q, { ...Q.tone, ...TINT[t.kind] }, o, id), { x: t.x, z: t.z, view: Q.view, lit: quiet ? 0.3 : 1, stand: 1.4, near: S.near, people: S.people, step: S.step, leave: S.leave });
      }; if (now) return go(); sound.bell(); P.fade(TITLE[t.kind], quiet ? '裏口から' : '', 0.7, go);
    },
    /** 銭湯の浴室へ（貸し切り） */
    yu() { const yen = 520, t = shop, out = R.out; dialog.show({ who: '番台さん', text: `お風呂は、${P.$(yen)}です。今なら、貸し切りですよ。`, near: { x: G.me.x, z: G.me.z }, picks: [{ t: '入る', note: P.$(yen), off: !P.can(yen), f: () => { const no = P.bathing.shut(); if (no) return hud.say(no, 3.5); if (P.pay(yen)) P.bathing.open('sento', { x: t.x, z: t.z, view: [t.x, t.z], k: 0, begin: S.leave, back() { R.from(out); R.back(); S.enter(t, false, true); } }); } }, { t: 'やめておく' }] }); },
    /** 強盗: 店の人は手を上げ、お客はしゃがむ */
    panic() { for (const p of folk) { if (p.sit) continue; p.scared = 1; play(p, p.guest ? 'cower' : 'hands'); } }, gold() { const O = R.data.at; prop.show(goldPile, O[0] + 9, UP, O[2] + 1.1, 0.3); },
    leave() { P.heist.out(); dark = false; shop = Q = seat = null; folk = []; read = 0; prop.hide(); }, exit() { P.fade('', '', 0.5, () => R.back()); },
    near(m) {
      if (seat) return act('注文する', order); const raid = P.heist.on; if (R.atDoor(m, 1)) return act(raid ? '外へ逃げる' : '店を出る', S.exit); if (raid) return null; const O = R.data.at; let b = null, d = 1.15; for (const q of Q.seats) { const v = Math.hypot(O[0] + q[0] - m.x, O[2] + q[1] - m.z); if (v < d) { d = v; b = act('席に座る', () => S.sit(q)); } } for (const q of Q.spots) { const v = Math.hypot(O[0] + q[1] - m.x, O[2] + q[2] - m.z) - 0.1; if (v < d) { d = v; b = q[0] === 'vault' ? act(dark ? '金庫を開ける' : q[3], () => P.heist.vault(shop)) : dark ? null : act(q[3], q[0] === 'read' ? S.read : q[0] === 'yu' ? S.yu : order); } } return b;
    },
    sit(q) { const O = R.data.at, m = G.me; seat = q; G.seat = { eye: 1.17 }; m.play('sit', 1e6); m.x = O[0] + q[0]; m.z = O[2] + q[1]; m.vx = m.vz = 0; m.speed = 0; m.yaw = q[2]; S.was = G.cam.first; G.cam.first = true; G.cam.yaw = q[2] + Math.PI; G.cam.pitch = -0.2; G.cam.snap(); order(); },
    stand() { if (!seat) return; const O = R.data.at, m = G.me, q = seat; seat = null; G.seat = null; m.act = null; prop.hide(); const s = Math.sin(q[2]), c = Math.cos(q[2]), x = O[0] + q[0], z = O[2] + q[1]; for (const [a, b] of [[-s * 0.75, -c * 0.75], [c * 1.15, -s * 1.15], [-c * 1.15, s * 1.15]]) { const p = { x: x + a, z: z + b }; if (!G.solids.push(p, 0.28, UP + 0.45, UP + 1.6)) { m.x = p.x; m.z = p.z; break; } } G.cam.first = S.was; G.cam.snap(); },
    /** 食べ物が来た時（shopui から） */
    serve(it) { if (!seat || !it.food) return; const O = R.data.at, f = DISHES[it.dish]; prop.show((K) => f(K), O[0] + seat[3], UP + seat[5], O[2] + seat[4], seat[2] + Math.PI); G.cam.yaw = seat[2] + Math.PI; G.cam.pitch = -0.72; },
    read() { if (read > 0) return; read = 3; G.me.play('phone', 3); save.mood = Math.min(100, save.mood + 2); hud.say(['旅の特集でした。どこかへ行きたくなります。', '新しい車の記事を、つい最後まで読みました。', '料理の写真を見て、おなかがすいてきました。', 'まんがの続きが、気になるところで終わりました。'][Math.floor(Math.random() * 4)], 3.5); },
    step(dt) { if (read > 0) read -= dt; const m = G.me; if (seat && G.mode !== 'walk') seat = null; for (const p of folk) { p.t += dt; if (p.blend < 1) p.blend = Math.min(1, p.blend + dt * 4); if (p.sit) continue; if (p.scared) { let q = Math.atan2(m.x - p.x, m.z - p.z) - p.yaw; q -= Math.round(q / 6.28319) * 6.28319; p.yaw += q * Math.min(1, dt * 4); continue; } const d = Math.hypot(m.x - p.x, m.z - p.z), a = !p.guest && d < 4 ? Math.atan2(m.x - p.x, m.z - p.z) : p.home; let q = a - p.yaw; q -= Math.round(q / 6.28319) * 6.28319; p.yaw += q * Math.min(1, dt * 4); if (!p.guest && d < 3 && !p.met) { p.met = 1; play(p, 'bow'); p.hold = 1.8; } if (p.hold > 0 && (p.hold -= dt) <= 0) play(p, 'idle'); } if (!dialog.open && seat && I2()) S.stand(); },
    people(people, D) { for (const p of folk) people.add(p, D(p), p.from); },
  }, I2 = () => X.I.jump || Math.hypot(X.I.x, X.I.y) > 0.6; return S;
}
