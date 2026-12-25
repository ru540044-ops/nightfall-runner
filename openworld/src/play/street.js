// 道ばたの楽しみ: キッチンカー・ホットドッグの屋台・公衆電話・公衆トイレ
import { ALWAYS } from '../world/always.js';
import { usable } from '../world/civic/places.js';
import { eat } from './wallet.js';

const act = (label, f) => ({ what: 'act', label, f }), LABEL = { kitchen: 'キッチンカーで買う', dog: 'ホットドッグを買う', booth: '公衆電話を使う', wc: 'トイレに入る' };
// [名前, 値段, おなか, 元気]
export const STREET_MENU = { kitchen: [['タコライス', 850, 34, 6], ['クレープ いちご', 620, 14, 12], ['チキンオーバーライス', 950, 42, 7], ['冷たいレモネード', 420, 3, 9]], dog: [['ホットドッグ', 600, 26, 6], ['チーズドッグ', 760, 32, 8], ['プレッツェル', 480, 16, 5], ['コーラ', 320, 2, 8]] };
export function createStreet(X, P) {
  const { G, save, hud, dialog, clock, sound } = X; let L = [], look = 0, washed = -9;
  const talk = (who, text, picks) => dialog.show({ who, text, picks, near: { x: G.me.x, z: G.me.z } }), up = (n) => { save.mood = Math.min(100, save.mood + n); };
  const shop = (k) => talk(k === 'dog' ? 'ホットドッグの屋台' : 'キッチンカー', k === 'dog' ? '「できたてだよ！ ケチャップはたっぷりでいい？」' : '「いらっしゃい！ 今日のおすすめは、タコライスです。」', [...STREET_MENU[k].map(([n, y, f, m]) => ({ t: n, note: P.$(y), off: save.yen < y, f: () => { if (!P.pay(y)) return; dialog.close(); eat(save, { food: f, mood: m }); P.treat({ food: f, mood: m, yen: y }); G.me.play('bow', 1); hud.say(`${n}を食べました。おいしい！`, 3); } })), { t: 'やめる' }]);
  const DO = {
    kitchen: () => (!ALWAYS.on && (clock.hour < 10 || clock.hour >= 21) ? hud.say('キッチンカーは、10 時から 21 時までです。', 3) : shop('kitchen')), dog: () => (!ALWAYS.on && clock.hour < 9 ? hud.say('屋台は、9 時からです。', 3) : shop('dog')),
    wc: () => { if (clock.day * 24 + clock.hour - washed < 1) return hud.say('さっき行ったばかりです。', 2.5); washed = clock.day * 24 + clock.hour; P.fade('', '', 1, () => { up(6); hud.say('すっきりしました。手も洗いました。', 3); }); },
    booth: () => talk('公衆電話', '10 円玉を入れて、かけます。電話の電池が無くても使えます。', [{ t: '時報を聞く', note: P.$(10), f: () => { if (!P.pay(10)) return; const h = Math.floor(clock.hour), m = Math.floor((clock.hour % 1) * 60); dialog.close(); sound.blip(1); hud.say(`「ただいまから、${h < 12 ? '午前' : '午後'} ${h % 12} 時 ${m} 分をお知らせします。ピッ、ピッ、ポーン」`, 5); } }, { t: '友だちに電話する', off: !Object.keys(save.friends).length, f: () => talk('公衆電話', 'だれにかけますか？', [...Object.entries(save.friends).slice(0, 10).map(([id, f]) => ({ t: f.name, note: P.$(10), f: () => { if (P.pay(10)) { dialog.close(); P.pals.call(id); } } })), { t: 'やめる' }]) }, { t: '天気を聞く', note: P.$(10), f: () => { if (!P.pay(10)) return; dialog.close(); hud.say(clock.w.rain > 0.3 ? '「雨です。かさをお持ちください。」' : clock.w.cloud > 0.7 ? '「くもりです。」' : '「晴れです。よい一日を。」', 4); } }, { t: 'やめる' }]),
  };
  return {
    get list() { return L; }, near(m) { if (m.y > 3) return null; let b = null, d = 1.5; for (const q of L) { const v = Math.hypot(q.x - m.x, q.z - m.z); if (v < d) { d = v; b = q; } } return b && act(LABEL[b.kind], DO[b.kind]); },
    step(dt) { if ((look -= dt) > 0) return; look = 0.6; L = G.room || G.mode !== 'walk' ? [] : usable(G.land.id, G.me.x, G.me.z); },
    /** キッチンカーと屋台の人 */ people(people, D) { for (const q of L) { if (q.kind !== 'kitchen' && q.kind !== 'dog') continue; const o = q.kind === 'dog' ? 2.1 : 2.35, k = { x: q.x - Math.sin(q.yaw) * o, z: q.z - Math.cos(q.yaw) * o }; people.add({ kind: q.kind === 'dog' ? 'worker' : 'casual', x: k.x, y: q.kind === 'dog' ? 0.14 : 0.62, z: k.z, yaw: q.yaw, clip: 'idle2', t: G.time + q.x, fromT: 0, blend: 1, top: [0.7, 0.1, 0.06], low: [0.05, 0.05, 0.06], hair: null, seed: 0.4 }, D(k)); } },
  };
}
