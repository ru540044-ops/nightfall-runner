// スマホの「計画」アプリ: 強盗 11 種の一覧 → 下見・仲間・道具・場所
import { TOOLS } from '../heist-rules.js';
import { CREW, RAIDS, hoursText } from './table.js';

export function planPage(X, P, { close, page }) {
  const { G, save, hud } = X, R = P.raids, $ = P.$, H = save.heist, stars = (n) => '★'.repeat(n);
  const crew = () => ({ title: '仲間をやとう', text: '次の 1 回の仕事だけ、手伝ってくれます。前金のほかに、盗んだ現金から取り分を渡します。', rows: Object.entries(CREW).map(([k, c]) => { const on = H.plan.crew.includes(k); return { t: `${c.n}（${c.job}）`, sub: `${c.text}取り分 ${Math.round(c.cut * 100)} %`, note: on ? 'やとった' : $(c.yen), on, off: on || !P.can(c.yen), f: () => R.hire(k) }; }) });
  const one = (id) => () => {
    const q = RAIDS[id], no = R.no(id), far = q.land && q.land !== G.land.id, at = far ? null : R.place(id), saw = !!H.plan.scout[id]; return { title: q.n, text: `${q.text}\n\n時間　${hoursText(id)}\n手配　${stars(q.lv)}\nもうけ　${q.gain}${H.plan.did[id] ? `\nやった回数　${H.plan.did[id]} 回` : ''}\n\n${no || '今、できます。'}`, rows: [
      ...(at ? [{ t: '① 下見に行く', sub: saw ? 'すんでいます。目もりが広く、警報もおそくなります' : '行くだけで、次の仕事がやりやすくなります', note: saw ? 'すんだ' : '道案内', off: saw, f: () => { R.go(id, true); close(); } }] : []),
      { t: `${at ? '②' : '①'} 仲間をやとう`, sub: H.plan.crew.length ? H.plan.crew.map((k) => CREW[k].n).join('・') : 'いなくても、できます', note: `${H.plan.crew.length} / 3`, f: page(crew) }, ...q.need.map((k) => ({ t: `道具: ${R.tool(k)}`, sub: H[k] ? '持っています' : '夜 8 時から、盗難商が売っています', note: H[k] ? '✓' : $(TOOLS.find((t) => t[0] === k)[2]) })),
      ...(at ? [{ t: '場所へ案内する', sub: at.name, note: '道案内', f: () => { R.go(id, false); close(); } }] : [{ t: id === 'van' && !far ? '今は、近くを走っていません' : far ? 'もう片方の国でできます' : '街の店の中で、店員に話しかけます' }])] };
  }; void hud;
  return () => ({ title: '計画', text: 'ねらう仕事を選びます。逃げ切れば自分の物。つかまると、全部取り上げられます。', rows: [...Object.entries(RAIDS).map(([id, q]) => { const no = R.no(id); return { t: q.n, sub: `${stars(q.lv)}　${q.gain}`, note: R.rest(id) ? `あと ${R.rest(id)} 日` : no ? (q.land && q.land !== G.land.id ? 'アメリカ' : G.land.real ? 'まだ' : hoursText(id)) : 'できます', on: !no, f: page(one(id)) }; }), { t: '仲間をやとう', note: `${H.plan.crew.length} / 3`, f: page(crew) }] });
}
