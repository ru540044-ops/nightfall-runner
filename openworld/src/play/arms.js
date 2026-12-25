// 持っている武器: 持ちかえる・弾をこめる・店で買う（日本 = バットと木刀は雑貨店、銃は盗難商。アメリカ = 質屋と工具店）
import { ARMS, addBox, boxPrice, cycle, gain, priceOf, reload } from './fight-rules.js';

export function createArsenal(X, P) {
  const { G, save, hud, sound, dialog } = X, A = save.arms; A.now = ''; let load = 0;
  const S = {
    get id() { return A.now; }, /** 手に描く物（札束も） */ get prop() { return P.cash?.on ? P.cash.held : A.now; }, get spec() { return ARMS[A.now] || null; }, get gun() { return !!ARMS[A.now]?.gun; }, get club() { return !!A.now && !ARMS[A.now].gun; }, get owns() { return A.have.some((k) => ARMS[k].gun); }, get loading() { return load > 0; }, get text() { const W = S.spec; return W?.gun ? (load > 0 ? '…' : `${A.in[A.now] || 0} / ${A.box[A.now] || 0}`) : ''; },
    away() { A.now = ''; load = 0; P.cash?.put(false); },
    /** 次の物へ: 武器 → 札束 → しまう */
    next() { load = 0; if (P.cash.on) { P.cash.put(false); sound.blows.draw(); return hud.say('札束をしまいました。' + (A.have.length ? '' : G.land.base === 'us' ? '武器は、質屋か工具店で買えます。' : 'バットと木刀は雑貨店で、銃は夜の盗難商から買えます。'), A.have.length ? 1.4 : 4); } A.now = cycle(A); if (!A.now) { sound.blows.draw(); return P.cash.put(true); } load = 0; sound.blows.draw(); G.people.arms.warm(A.now); hud.say(ARMS[A.now].gun ? `${ARMS[A.now].n}。前に向けると、人が手を上げます。` : ARMS[A.now].n, 2.2); },
    take(k) { P.cash?.put(false); A.now = A.now === k ? '' : k; load = 0; if (A.now) G.people.arms.warm(k); sound.blows.draw(); },
    /** 弾を 1 回ぶん使う。撃てたら true */
    use() { if (load > 0) return false; if ((A.in[A.now] || 0) > 0) { A.in[A.now]--; return true; } S.load(); return false; },
    load() { const W = S.spec; if (!W?.gun || load > 0 || (A.in[A.now] || 0) >= W.mag) return; if (!A.box[A.now]) { sound.blows.empty(); return hud.say('弾がありません。武器を売っている所で買えます。', 2.4); } load = W.load; sound.blows.load(); },
    step(dt) { if (load > 0 && (load -= dt) <= 0) reload(A, A.now); },
    /** 店の窓。ids = 売り物、back = もどる所 */
    shop(who, ids, back, text = 'どれにする？') {
      const at = { x: G.me.x, z: G.me.z }, L = G.land.base, rows = ids.flatMap((k) => { const W = ARMS[k], y = priceOf(k, L), b = W.gun ? boxPrice(k, L) : 0, mine = A.have.includes(k); return [{ t: `${W.n}　${W.text}`, note: mine ? '持っている' : P.$(y), off: mine || save.yen < y, f: () => { if (P.pay(y)) { gain(A, k); P.pins(); S.shop(who, ids, back, `${W.n}だ。「武器」のボタンで、手に持てる。`); } } }, ...(mine && W.gun ? [{ t: `${W.n}の弾 ${W.mag} 発（今 ${(A.in[k] || 0) + (A.box[k] || 0)}）`, note: P.$(b), off: save.yen < b, f: () => { if (P.pay(b)) { addBox(A, k); S.shop(who, ids, back, 'まいど。'); } } }] : [])]; });
      dialog.show({ who, text, near: at, picks: [...rows, { t: '戻る', f: back }] });
    },
  }; return S;
}
export const CLUBS = ['bat', 'sword'], GUNS = ['pistol', 'shotgun', 'ak'];
