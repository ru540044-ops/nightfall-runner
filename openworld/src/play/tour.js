// 旅行: 4 つの街（星渡市・サンタルナ・東京・ニューヨーク）を行き来する。スマホの「旅行」と、管理者の /land が使う
import { LANDS } from '../world/lands.js';
import { REAL } from '../world/real/lands.js';

/** 行き先 [id, 名前, 国, 説明] */
export const TOURS = [['tokyo', '東京', '日本', '本物の大きさの東京。渋谷・新宿・浅草・お台場まで'], ['newyork', 'ニューヨーク', 'アメリカ', '本物の大きさのマンハッタン。橋と、まわりの街も'], ['jp', '星渡市', '日本', '店・家・仕事・温泉がある街'], ['us', 'サンタルナ', 'アメリカ', '海と砂漠と、カジノの街']];
export const nameOfLand = (id) => TOURS.find((q) => q[0] === id)?.[1] || id;
const BASE = { jp: 'jp', tokyo: 'jp', us: 'us', newyork: 'us' };
/** 着くまでにかかる時間 [時間]。同じ国 = 2、海の向こう = 12 */
export const hoursOf = (a, b) => (BASE[a] === BASE[b] ? 2 : 12);

export function createTour(X, P) {
  const { G, hud, veil, clock } = X; let on = false;
  /** 今は行けない訳。行ける時は '' */
  const no = () => (on ? '出発の準備をしています。' : P.flight.on || G.mode === 'fly' || P.hold > 0 ? '飛行機に乗っている間は、使えません。' : G.mode === 'train' ? '電車から降りると使えます。' : P.cops.level > 0 ? '警察に追われている間は、使えません。' : P.watch?.on || P.busy ? '今は使えません。' : '');
  const T = {
    no, get on() { return on; },
    /** 街 id へ行く。本物の街は、先にデータを取ってから入る */
    async go(id, title = `${nameOfLand(id)}へ`) {
      if (on || !LANDS[id] || id === G.land.id) return false; on = true; veil.set(true, title, REAL.has(id) ? '街の地図を読みこんでいます…' : '街を作っています…'); P.hold = 30; P.after = null; const h = hoursOf(G.land.id, id);
      try { if (REAL.has(id)) await X.city(id); } catch (e) { console.error('[街]', e); on = false; P.hold = 0; veil.set(false); hud.say('街のデータを読みこめませんでした。電波の良い所で、もう一度ためしてください。', 5); return false; }
      if (P.work.job) P.work.quit(); P.fish.stop(); P.basket.stop(); if (P.corner.seat) P.corner.stand(); if (G.mode === 'car') G.exit(); if (G.room) P.rooms.drop(); if (!clock.real) clock.pass(h); X.visit(id); X.keep();
      P.hold = 1.2; P.after = () => { P.wait = 1; on = false; hud.say(G.land.real ? `${G.land.name}に着きました。本物と同じ道と建物の街です。電車も、本物の線路を走っています。` : `${nameOfLand(id)}に着きました。`, 6); }; return true;
    },
    /** スマホの画面 */
    page(close) { const why = no(); return { title: '旅行', text: why || `今いる街: ${nameOfLand(G.land.id)}\n押すと、すぐに出発します。お金はかかりません。\n東京とニューヨークは、作っている途中です。街を歩く人と車は、これから増えます。${G.land.credit ? '\n地図のデータ: ' + G.land.credit : ''}`, rows: TOURS.map(([id, n, c, t]) => ({ t: n, sub: `${c}・${t}`, note: id === G.land.id ? '今ここ' : '行く', on: id === G.land.id, off: !!why || id === G.land.id, f: () => { close(); T.go(id); } })) }; },
  }; return T;
}
