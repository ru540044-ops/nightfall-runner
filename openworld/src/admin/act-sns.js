// 管理者のコマンド（表 3: SNS と生配信）を、ゲームに効かせる係
import { ASKS } from '../play/live-asks.js';
import { RIVALS, rivalPt, weekOf } from '../play/live-grow.js';
import { dealFor, many } from '../sns/fame.js';
import { stirUp } from '../sns/trend.js';
import { CHAT, GIFT, RUMOR } from './commands-sns.js';

const stop = (t) => { throw new Error(t); };
export function createSnsAct(X, P) {
  const { G, save, clock } = X, L = save.live, sns = () => { P.sns.start(); return P.sns.S; }, mine = () => sns().posts.find((q) => !q.story) || stop('まだ投稿がありません。先に、スマホの「hitokoma」で投稿してください'), live = () => (P.stream.on ? P.stream.desk : stop('配信中に使ってください。スマホの「LIVE」から始められます'));
  return {
    follower(n) { const S = sns(); S.fans += n; return `フォロワー ${many(S.fans)} 人`; },
    buzz() { const q = mine(), S = P.sns.S; q.goal = Math.round(Math.max(q.goal * 12, q.likes * 4, 4000 + S.fans * 0.6)); if (S.time - q.t > 20 || S.time - q.t < 0.4) q.t = S.time - 0.4; q.say += 5; q.plan = Math.max(q.plan, q.say) + 1; q.score = Math.max(q.score, 80); return '新しい投稿が、広まり始めました。時間がたつと、いいねが大きく伸びます'; },
    trend(w) { const S = sns(), tag = '#' + w; S.hot = [{ tag, land: G.land.base, k: null, v: 12, t: S.time }, ...(S.hot || []).filter((h) => h.tag !== tag).map((h) => ({ ...h, v: Math.min(h.v, 5) }))].slice(0, 8); return `${tag} が、トレンドの 1 位になりました`; },
    rumor(k) { const S = sns(); for (let i = 0; i < 3; i++) P.sns.F.event(k); stirUp(S, k, G.land.base, S.time); return `街の人が「${RUMOR[k]}」の話を投稿します。少し待つと、流れてきます`; },
    praise() { return `${P.sns.F.cheer(mine(), false, 5)} 件の、うれしいコメントが付きました`; }, harsh() { return `${P.sns.F.cheer(mine(), true, 4)} 件の、きびしいコメントが付きました`; },
    brand() { const S = sns(); if (S.deal) stop('もう、返事を待っている依頼があります。SNS のメッセージを見てください'); P.sns.F.offer(dealFor(Math.max(S.fans, 3000))); return 'お店から、依頼がとどきました。SNS のメッセージで返事ができます'; },
    watch(i) { const t = P.watch.on ? '' : P.watch.no(); if (t) stop(t); P.watch.open(i); return `${RIVALS[i][0]}の配信を見ます`; },
    viewers(n) { live().hold(n); return `見ている人を ${many(n)} 人にしました（3 分間）`; }, chat(k) { live().chat(k); return `「${CHAT[k]}」のコメントを流しました`; }, gift(k) { live().gift(GIFT[k][0]); return `${GIFT[k][1]}がとどきました（${P.$(GIFT[k][0])}）`; },
    ask(k) { return live().ask(k) ? `「${ASKS[k].t[0]}」とリクエストが来ました` : stop('今の場所では、できないリクエストです'); }, crowdin() { const n = live().raid(); return `${many(n)} 人が、まとめて来ました`; },
    collab(i) { L.col = { i, day: clock.day, ok: 0 }; return `${RIVALS[i][0]}から、さそいが来ました。スマホの「LIVE」で返事ができます`; }, burn(n) { L.heat = n; if (!n) L.ban = 0; P.stream.check(''); return `炎上 ${n} / 100`; },
    top() { const w = weekOf(clock.day), end = (w + 1) * 7 + 0.999, best = Math.max(...RIVALS.map((r, i) => rivalPt(i, end))); L.week = { n: w, pt: Math.max(L.week?.n === w ? L.week.pt : 0, Math.round(best * 1.05) + 1) }; return '今週の順位が、1 位になりました'; },
  };
}
