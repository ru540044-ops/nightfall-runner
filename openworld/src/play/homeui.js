// 自分の家: 寝る・休む・着替える・食べる・手ばなす
import { homeOf } from './data.js';
import { spotAt } from './spots.js';
import { dueOf, eat, leaveHome } from './wallet.js';

export function createHomeUi(X, P) {
  const { G, save, dialog, hud, clock } = X; let spots = []; const S = {
    /** 国が変わった時・家が増えた時に、場所を出し直す */
    lay() { spots = save.homes.map((h) => homeOf(h.id)).filter((o) => o && o.land === G.land.id).map((o) => ({ o, ...spotAt(G.land, o.at[0], o.at[1]) })); return spots; }, get spots() { return spots; },
    near(m) { return m.y < 3 ? spots.find((q) => Math.hypot(q.x - m.x, q.z - m.z) < 3.4) || null : null; },
    open(q) {
      const h = save.homes.find((v) => v.id === q.o.id), at = { x: G.me.x, z: G.me.z }, due = dueOf(h), top = () => dialog.show({ who: q.o.name, near: at, text: `おかえりなさい。${due ? `（毎日 ${P.$(due)}${h.left ? `・あと ${h.left} 日` : ''}）` : ''}`, picks: [{ t: '朝まで寝る', f: () => { dialog.close(); P.sleep(); } }, { t: '夕方まで休む', off: clock.hour > 16.5 || clock.hour < 5, f: () => { dialog.close(); P.sleep(17.4, '夕方になりました'); } }, { t: 'ごはんを作る', note: P.$(350), f: () => { if (!P.pay(350)) return hud.say('お金が足りません。'); eat(save, { food: 55, mood: 12 }); clock.hour += 0.5; hud.say('おいしくできました。'); top(); } }, { t: '着替える', f: () => P.shop.wear() }, { t: q.o.rent ? '部屋を引きはらう' : 'この家を売る', f: sure }, { t: '出かける' }] }), sure = () => dialog.show({ who: q.o.name, near: at, text: q.o.rent ? '本当に引きはらいますか？' : '本当に売りますか？ 買った値段の 9 割から、ローンの残りを引いた分が戻ります。', picks: [{ t: 'はい', f: () => { const b = leaveHome(save, q.o.id); S.lay(); P.pins(); dialog.close(); hud.say(b ? `家を売りました。+${P.$(b)}` : '部屋を引きはらいました。', 4); } }, { t: 'いいえ', f: top }] }); top();
    },
  }; return S;
}
