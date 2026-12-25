// スマホの「LIVE」の画面: 始める・題・機材・順位・メンバー・コラボ・あやまる
import { canLive, rankOf, sorry } from './stream-rules.js';
import { TITLES } from './live-asks.js';
import { titleOf } from './watch-rules.js';
import { FEE, GEAR, MEMBER_AT, PRIZE, RIVALS, board, membersOf, weekOf } from './live-grow.js';

const n = (v) => Math.round(v).toLocaleString('ja-JP');
export function livePages(X, P, S) {
  const { G, save, clock, hud, gauge, sound } = X, L = save.live, phone = X.phone, go = (f) => () => phone.go(f), shut = () => phone.toggle(false);
  const titles = () => ({ title: '配信の題', text: '題に合う事をすると、盛り上がりやすくなります。', rows: Object.entries(TITLES).map(([k, t]) => ({ t: t.n, sub: t.sub, note: L.title === k ? '前回' : '', f: () => { shut(); S.start(k); } })) });
  const gear = () => ({ title: '配信の機材', text: '一度買うと、ずっと使えます。', rows: Object.entries(GEAR).map(([k, g]) => ({ t: g.n, sub: g.sub, note: L.gear[k] ? '持っている' : P.$(g.yen), off: !!L.gear[k] || !P.can(g.yen), f: () => { if (P.pay(g.yen)) { L.gear[k] = 1; X.keep(); } } })) });
  const rank = () => { const day = clock.day + clock.hour / 24, B = board(L, day); return { title: '今週の順位', text: `見た人の数 × 時間で、点が入ります。${7 - ((clock.day - 1) % 7)} 日後にしめ切り。\n1 位 ${P.$(PRIZE[0])}・2〜3 位 ${P.$(PRIZE[1])}・4〜6 位 ${P.$(PRIZE[3])}・7〜9 位 ${P.$(PRIZE[6])}`, rows: B.map((r, i) => ({ t: `${i + 1} 位　${r.me ? save.sns.name || 'あなた' : r.name}`, sub: r.me ? 'あなたのチャンネル' : RIVALS[r.i][3], note: n(r.pt) + ' 点', on: r.me ? true : undefined, f: () => {} })) }; };
  const members = () => ({ title: 'メンバー', text: L.subs < MEMBER_AT ? `登録者が ${n(MEMBER_AT)} 人になると、毎日お金が入る「メンバー」を始められます。\n今 ${n(L.subs)} 人` : `メンバー ${n(membersOf(L))} 人・毎日 ${P.$(membersOf(L) * FEE)}\n炎上が 50 をこえている間は、半分になります。\n今までの合計 ${P.$(L.got)}`, rows: [] });
  const col = () => { const c = L.col, r = RIVALS[c.i]; return { title: 'コラボのさそい', text: `${r[0]}\n「${r[3]}」\n\nいっしょに配信しませんか？ 横を歩いてくれて、見る人が 1.5 倍になります。`, rows: c.ok ? [{ t: 'やくそくしました', sub: '次に配信を始めると、来てくれます', off: true }] : [{ t: 'いっしょにやる', f: () => { c.ok = 1; } }, { t: 'ことわる', f: () => { L.col = null; phone.back(); } }] }; };
  const say = () => { shut(); G.me.play('bow', 30); gauge.start({ title: '心をこめて、頭を下げる', times: 3, wide: 0.24, speed: 0.9, beat: (k) => sound.blip(k ? 1 : 0), done: (h) => { G.me.act = null; sorry(L, h, clock.day); hud.say(['「言い訳ばかり」と言われました…。少しだけ下がりました。', '「まあ、反省はしているかも」', '「次から気をつけて」と許してもらえました。', '「いい謝罪だった」と、評判です。'][h], 4); } }); };
  /** 今、配信している人 */
  const onair = () => { const W = P.watch, t = W.no(); return { title: '配信中の人', text: t || '押すと、その人の配信を見られます。', rows: W.list().map((i) => ({ t: RIVALS[i][0], sub: titleOf(i), note: `${n(W.seen(i))} 人${L.fav?.[i]?.on ? '・フォロー中' : ''}`, off: !!t, f: () => W.open(i) })) }; };
  return () => {
    const ban = !canLive(L, clock.day), on = S.on, W = L.week?.n === weekOf(clock.day) ? L.week.pt : 0; return { title: 'nagare LIVE', text: `${rankOf(L.subs)}\n登録者 ${n(L.subs)} 人・最高 ${n(L.best)} 人が同時に見た\n投げ銭の合計 ${P.$(L.total)}\n炎上 ${n(L.heat)} / 100${ban ? '\n配信停止中（きまりをやぶったため）' : ''}`, rows: [
      on ? { t: '配信を終える', f: () => { shut(); S.stop(); } } : { t: '生配信を始める', sub: L.buzz >= 5 ? `切り抜きを見た ${n(L.buzz)} 人が、待っています` : '題を選んで始めます。目立つほど人が増えますが、やりすぎると炎上します', off: ban || G.mode === 'fly', f: go(titles) }, { t: '配信中の人を見る', sub: P.watch.list().slice(0, 2).map((i) => RIVALS[i][0]).join('・') + ' ほか', note: `${P.watch.list().length} 人`, f: go(onair) },
      ...(L.col ? [{ t: 'コラボのさそい', sub: RIVALS[L.col.i][0], note: L.col.ok ? '約束ずみ' : '1 件', f: go(col) }] : []), { t: '今週の順位', sub: `${n(W)} 点`, f: go(rank) }, { t: '配信の機材', sub: `${Object.keys(L.gear).length} / ${Object.keys(GEAR).length} 個`, f: go(gear) }, { t: 'メンバー', sub: L.subs < MEMBER_AT ? '登録者 1,000 人から' : `${n(membersOf(L))} 人`, f: go(members) },
      { t: 'あやまる動画を出す', sub: L.sorry === clock.day ? '今日は、もう出しました' : '炎上が下がります。登録者も少し減ります', off: L.heat < 5 || L.sorry === clock.day || on || G.mode !== 'walk', f: say }] };
  };
}
