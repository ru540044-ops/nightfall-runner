// 自分の家の中: 入る・出る・寝る・料理・お風呂・着替え・模様替え。部屋は街のずっと上に作り、窓には下の街を映す
import { TONES } from '../world/home/plans.js';
import { buildHome, planOf } from '../world/home/build.js';
import { add, dueOf, eat, leaveHome } from './wallet.js';

const UP = 500, TONE_YEN = 98_000, LABEL = { bed: 'ベッドに入る', cook: '料理する', sofa: 'くつろぐ', wear: '着替える', pc: 'パソコンを使う', bath: 'お風呂に入る' };
const MEALS = [['トーストと目玉焼き', 220, { food: 24, mood: 5 }], ['カレーライス', 480, { food: 48, mood: 12 }], ['ステーキとサラダ', 1600, { food: 70, mood: 26 }], ['お弁当を作って持っていく', 420, null]];
export function createHouse(X, P) {
  const { G, save, dialog, hud, clock, veil, sound, interior } = X; let h = null, home = null, out = null, first = false, shot = 0, lamp = 0; const at = () => ({ x: G.me.x, z: G.me.z }), show = (who, text, picks) => dialog.show({ who, text, picks, near: at() }), bye = { t: 'やめる' };
  const fade = (title, text, sec, f) => { dialog.close(); veil.set(true, title, text); P.hold = sec; P.after = () => { f(); veil.set(false); }; };
  /** 部屋を作って、中に立たせる */
  function build(place) {
    const p = planOf(home.o.id), rec = save.homes.find((q) => q.id === home.o.id); h = buildHome(home.o.id, [home.x - p.door[0], UP, home.z - p.door[1]], rec?.tone || 0); G.solids.remove('room'); const n = G.land.roads.nearest(home.x, home.z), eye = [n.x, p.view, n.z], S = G.solids; if (place) { G.place(h.door); G.room = H; } S.add('room', h.solids);
    interior.enter(h, eye, (dx, dz) => S.ray(eye[0], eye[1], eye[2], eye[0] + dx * 90, eye[1], eye[2] + dz * 90) * 90); shot = clock.hour;
  }
  const H = {
    get on() { return !!G.room; }, get out() { return out; }, get data() { return h; }, get eye() { return interior.eye; },
    enter(q) {
      if (P.cops.level >= 1) return hud.say('警察に追われている間は、家に入れません。', 3); const m = G.me; out = [m.x, m.y, m.z, m.yaw + Math.PI]; home = q; first = G.cam.first;
      fade(q.o.name, 'ただいま', 0.9, () => { build(true); G.cam.first = true; G.cam.pitch = -0.05; const due = dueOf(save.homes.find((v) => v.id === q.o.id) || q.o); hud.say(due ? `おかえりなさい。この家の支払いは、毎日 ${P.$(due)}です。` : 'おかえりなさい。', 4); });
    },
    exit() { fade('いってきます', '', 0.7, () => { const p = out; H.drop(); G.place(p); }); },
    /** 部屋を片づける（立つ場所は変えない） */
    drop() { if (!G.room) return; G.room = null; interior.leave(); G.solids.remove('room'); G.cam.first = first; h = null; },
    near(m) {
      if (!h) return null; if (Math.hypot(h.door[0] - m.x, h.door[2] - m.z) < 0.85) return { what: 'act', label: '外に出る', f: H.exit }; let b = null, d = 1.05; for (const s of h.spots) { const q = Math.hypot(s.x - m.x, s.z - m.z); if (q < d) { d = q; b = s; } } return b && { what: 'act', label: LABEL[b.act], f: DO[b.act] };
    },
    step(dt) { if (!G.room) return; lamp += ((clock.hour < 6.4 || clock.hour > 16.6 || clock.w.cloud > 0.9 ? 1 : 0) - lamp) * Math.min(1, dt * 1.5); if (Math.abs(clock.hour - shot) > 0.7) { shot = clock.hour; interior.again(); } }, get lamp() { return lamp; },
  };
  const spend = (yen, f) => { if (P.pay(yen)) f(); else hud.say('お金が足りません。', 2.5); }, up = (n) => { save.mood = Math.min(100, save.mood + n); }, rest = () => ({ t: '夕方まで休む', off: clock.hour > 16.5 || clock.hour < 5, f: () => { dialog.close(); P.sleep(17.4, '夕方になりました'); } });
  const DO = {
    bed: () => show('ベッド', 'ふかふかです。', [{ t: '朝まで寝る', f: () => { dialog.close(); P.sleep(); } }, rest(), bye]),
    sofa: () => show('居間', '何をしますか？', [{ t: 'テレビを見る（1 時間）', f: () => fade('テレビを見ています', '', 1.4, () => { clock.hour += 1; up(16); hud.say(['旅の番組を見ました。遠くへ行きたくなります。', '映画を見ました。いい終わり方でした。', '歌の番組を見て、つい口ずさみました。'][Math.floor(Math.random() * 3)], 3); }) }, rest(), bye]),
    cook: () => show('台所', '何を作りますか？', [...MEALS.map(([t, yen, it]) => ({ t, note: P.$(yen), f: () => spend(yen, () => fade('料理をしています', t, 1.3, () => { clock.hour += 0.5; if (it) { eat(save, it); hud.say('おいしくできました。', 2.5); } else { add(save, 'bento'); hud.say('お弁当を、持ち物に入れました。', 3); } })) })), bye]),
    bath: () => fade('お風呂', 'いい湯です…', 1.6, () => { clock.hour += 0.5; up(30); hud.say('さっぱりしました。', 2.5); }),
    wear: () => P.shop.wear(),
    pc: () => { const rec = save.homes.find((q) => q.id === home.o.id), o = home.o, due = dueOf(rec); show('パソコン', due ? `この家の支払い: 毎日 ${P.$(due)}${rec.left ? `（あと ${rec.left} 日）` : ''}` : 'この家の支払いは、ありません。', [{ t: '部屋を模様替えする', f: style }, { t: o.rent ? '部屋を引きはらう' : 'この家を売る', f: () => show(o.name, o.rent ? '本当に引きはらいますか？' : '本当に売りますか？ 買った値段の 9 割から、ローンの残りを引いた分が戻ります。', [{ t: 'はい', f: () => fade('さようなら', o.name, 1.2, () => { const p = out, b = leaveHome(save, o.id); H.drop(); G.place(p); P.home.lay(); P.pins(); hud.say(b ? `家を売りました。+${P.$(b)}` : '部屋を引きはらいました。', 4); }) }, bye]) }, bye]); },
  };
  const style = () => { const rec = save.homes.find((q) => q.id === home.o.id), mine = (rec.tones ||= [0]); show('家具と内装の店', '家具・カーテン・壁の色を、まとめて替えます。', [...TONES.map(([n], i) => ({ t: n + ((rec.tone || 0) === i ? '（今の部屋）' : ''), note: mine.includes(i) ? '持っている' : P.$(TONE_YEN), off: (rec.tone || 0) === i, f: () => { const go = () => fade('模様替え', n, 1.2, () => { rec.tone = i; if (!mine.includes(i)) mine.push(i); build(false); hud.say('部屋の感じが、がらっと変わりました。', 3); }); if (mine.includes(i)) go(); else spend(TONE_YEN, () => { sound.cash(); go(); }); } })), bye]); };
  return H;
}
