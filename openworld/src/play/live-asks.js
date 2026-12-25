// 生配信のやり取りの決まり（純ロジック）: 配信の題・見ている人のリクエスト・質問への返事・荒らし・お礼・贈り物
/** 題。like に入っている事をすると、盛り上がりやすい */
export const TITLES = {
  talk: { n: '雑談', sub: 'コメントに返事をすると、のびやすい', like: ['reply', 'thank', 'self', 'talkto'] },
  walk: { n: '街歩き', sub: '街を紹介したり、写真を撮ったり', like: ['tour', 'arrive', 'photo', 'meet', 'talkto', 'go'] },
  drive: { n: 'ドライブ', sub: '速く走る・ドリフト・レース', like: ['drive', 'drift', 'race', 'go'] },
  food: { n: 'グルメと買い物', sub: '食べる・買う', like: ['eat', 'buy', 'go'] },
  show: { n: '歌とダンス', sub: 'おどる・歌う・自分を映す', like: ['dance', 'sing', 'self', 'jump'] },
  raid: { n: '突撃', sub: '目立つけれど、炎上しやすい', like: ['tease', 'road', 'shop', 'fight', 'chase', 'shoot', 'mug', 'win'] },
};
export const fitOf = (title, k) => (TITLES[title]?.like.includes(k) ? 1.4 : 1);

/** リクエスト。sec = 待ってくれる時間、yen = お礼の目安、ev = この出来事が起きたらできた、go(c) = 進みぐあい 0..1、can(c) = 今たのめるか、act = ボタンでできるネタ */
const walk = (c) => c.mode === 'walk' && !c.seat, out = (c) => walk(c) && !c.room, hold = (q, dt, on, sec) => (q.sum = on ? (q.sum || 0) + dt : Math.max(0, (q.sum || 0) - dt * 0.5)) / sec;
export const ASKS = {
  dance: { t: ['踊って！', 'ダンス見たい', '1 曲踊ってください'], sec: 35, yen: 500, ev: 'dance', act: 'dance', can: walk },
  sing: { t: ['歌って！', '1 曲お願いします', '大声で歌ってほしい'], sec: 35, yen: 600, ev: 'sing', act: 'sing', can: walk },
  tour: { t: ['ここ、どんな街？', '街を紹介して', 'まわりの説明して'], sec: 40, yen: 400, ev: 'tour', act: 'tour', can: walk },
  self: { t: ['顔が見たい', '自撮りで映って', '自分も映ってほしい'], sec: 40, yen: 500, act: 'self', can: (c) => out(c) && !c.self, go: (c, q, dt) => hold(q, dt, c.self, 4) },
  jump: { t: ['ジャンプ 3 回！', 'とんで！ 3 回！'], sec: 30, yen: 300, can: walk, go: (c, q) => ((q.from ??= c.jumps), (c.jumps - q.from) / 3) },
  run: { t: ['全力で走って！', 'ダッシュ見せて'], sec: 45, yen: 500, can: out, go: (c, q, dt) => hold(q, dt, walk(c) && c.speed > 4, 6) },
  still: { t: ['10 秒、動かないで', '止まってみて。10 秒'], sec: 40, yen: 400, can: walk, go: (c, q, dt) => (q.sum = c.speed > 0.4 || c.busy ? 0 : (q.sum || 0) + dt) / 10 },
  photo: { t: ['写真を 1 枚撮って', 'いい景色、写真にして'], sec: 60, yen: 500, ev: 'photo', can: out },
  talkto: { t: ['だれかに話しかけて', '街の人としゃべって'], sec: 60, yen: 700, ev: 'talkto', can: (c) => out(c) && c.people > 0 },
  eat: { t: ['何か食べて！', '飯テロお願いします', 'おいしい物、食べて'], sec: 240, yen: 1500, ev: 'eat', can: (c) => walk(c) && c.day },
  buy: { t: ['何か買って！', '買い物してほしい'], sec: 240, yen: 1500, ev: 'buy', can: (c) => walk(c) && c.day },
  go: { t: ['「%」に行ってほしい', '「%」が見たい', '次は「%」で！'], sec: 260, yen: 2500, can: (c) => !c.room && !!c.spot, go: (c, q) => (q.at ? Math.max(0, Math.min(1, 1 - (Math.hypot(q.at.x - c.x, q.at.z - c.z) - 20) / Math.max(40, q.far))) : 0) },
  drive: { t: ['80 キロ出して！', 'アクセル全開で！'], sec: 60, yen: 800, can: (c) => c.mode === 'car', go: (c, q, dt) => hold(q, dt, c.kmh > 80, 2) },
  drift: { t: ['ドリフト見せて！', 'お尻すべらせて！'], sec: 90, yen: 1800, ev: 'drift', can: (c) => c.mode === 'car' && !c.bike },
  tease: { t: ['だれかにからんでw', '突撃して！'], sec: 45, yen: 1200, ev: 'tease', act: 'tease', bad: 1, can: (c) => out(c) && c.people > 0 },
  road: { t: ['車道にすわってw', '道のまん中で寝て'], sec: 45, yen: 1500, ev: 'road', act: 'road', bad: 1, can: out },
};
/** 次のリクエスト。c = 今のようす。題に合う物が出やすい。悪いノリは「突撃」か、炎上している時だけ */
export function askFor(L, R, c, rnd = Math.random) {
  const like = TITLES[R.title]?.like || [], bag = []; for (const [k, A] of Object.entries(ASKS)) { if (R.last?.includes(k) || !A.can(c)) continue; if (A.bad && R.title !== 'raid' && L.heat < 40) continue; const n = like.includes(k) ? 3 : 1; for (let i = 0; i < n; i++) bag.push(k); }
  if (!bag.length) return null; return askOf(R, bag[Math.floor(rnd() * bag.length)], c, rnd);
}
/** 決まった種類のリクエストを作る。今の場所でできない時は null */
export function askOf(R, k, c, rnd = Math.random) {
  const A = ASKS[k]; if (!A.can(c)) return null; const q = { k, who: nameOf(R, rnd), text: A.t[Math.floor(rnd() * A.t.length)], left: A.sec, sec: A.sec, on: 0, act: A.act || '' }; if (k === 'go') { q.at = c.spot; q.far = Math.hypot(c.spot.x - c.x, c.spot.z - c.z); q.text = q.text.replace('%', c.spot.name); }
  R.last = [...(R.last || []), k].slice(-4); return q;
}
/** 1 こま。戻り値 'done'・'late'・'' */
export function stepAsk(q, c, dt) { const A = ASKS[q.k]; if (A.go) { q.on = Math.max(0, Math.min(1, A.go(c, q, dt))); if (q.on >= 1) return 'done'; } q.left -= dt; return q.left <= 0 ? 'late' : ''; }
export const metAsk = (q, ev) => !!q && ASKS[q.k].ev === ev;
/** お礼の投げ銭。登録者が多いほど、少し多い */
export const askPay = (L, q, rnd = Math.random) => Math.round((ASKS[q.k].yen * (0.8 + rnd() * 0.5) * (1 + Math.min(3, Math.log10(1 + L.subs) * 0.5))) / 100) * 100;
export function doneAsk(L, R, q, rnd = Math.random) { const yen = R.kills ? 0 : askPay(L, q, rnd), g = 1 + L.subs * 0.002 + R.v * 0.05; R.hype = Math.min(1.5, R.hype + 0.22); R.tips += yen; R.asks = (R.asks || 0) + 1; L.subs += g; R.got += g; if (yen) tipBy(R, q.who, yen); return yen; }
export function lateAsk(R, no) { R.hype = Math.max(0.05, R.hype - (no ? 0.03 : 0.06)); }

/** 質問と、3 つの返し方 [やさしく, ふざけて, きつく] */
export const QS = [
  ['好きな食べ物は？', ['ラーメン！ みんなは？', '人の金で食べる焼き肉', '自分で調べて']], ['なんで配信はじめたの？', ['みんなと話したくて！', '家にいたら追い出された', 'ひまつぶし。文句ある？']], ['今日の服、いいね', ['ありがとう！ お気に入り', '寝間着なんだけどね', 'お世辞はいいから']],
  ['緊張してる？', ['ちょっとだけ。見ててね', '手汗で電話が滑りそう', 'してない。静かにして']], ['友だちになって！', ['もちろん！ よろしくね', '先に面接があります', 'むり']], ['この街、住みやすい？', ['人がやさしくて、いい街だよ', '家賃以外は最高', '住めば分かるだろ']],
  ['初見です！', ['いらっしゃい！ ゆっくりしてって', 'もう帰れないよ', '初見のあいさつ、いらないから']], ['明日も配信する？', ['するよ！ 待っててね', '電気代が払えたら', '気分による']], ['歌うまいね', ['うれしい！ 練習してるんだ', '録音です', '知ってる']], ['仕事なにしてるの？', ['いろいろ！ 配達が楽しいよ', '配信（ほぼ無職）', '個人情報なんだけど']],
  ['元気ないので、はげまして', ['ここに来てくれただけで、えらいよ', 'まず水を飲め。話はそれから', '甘えないで']], ['誕生日です！', ['おめでとう！ 最高の 1 年に！', 'じゃあ今日は君のおごりで', 'ふーん']], ['ペット飼ってる？', ['いつか犬を飼いたいな', '空のペットボトルなら 6 本', 'いない。次']], ['将来の夢は？', ['みんなが笑ってくれる配信者！', '石油王', '今いそがしい']],
];
const TROLL = ['つまんねー', '帰れ', 'へたくそ', '時間のムダ', 'やめちまえ', '他の配信のほうが 100 倍おもしろい', 'ザコ配信者'], TROLLER = ['アンチ 1 号', 'kaereman', '匿名の石', 'zako_zako', '文句マン', 'no_name_99'];
export const NAMES = ['ねむい猫', 'からあげ三世', 'mochi_88', '通りすがり', '夜勤明け', 'tanuki', '麦茶', 'もやし炒め', 'ぽんず', '名無しの傘', 'kumo_chan', '終電 2 本目', 'ざらめ', 'げんまい', 'neon_fox', '北の住人', 'うどん部長', 'rainy_joe', 'はんぺん', 'アイス溶けた'];
/** お礼を言った人は、また出てきやすい */
export const nameOf = (R, rnd = Math.random) => { const F = Object.keys(R.dear || {}); return F.length && rnd() < 0.35 ? F[Math.floor(rnd() * F.length)] : NAMES[Math.floor(rnd() * NAMES.length)]; };
/** 話しかけてきたコメント { kind 'q'・'troll', who, text, picks, left } */
export function talkFor(L, R, rnd = Math.random) {
  if (!R.troll && rnd() < 0.1 + L.heat / 260) { R.troll = { who: TROLLER[Math.floor(rnd() * TROLLER.length)], left: 45 }; return { kind: 'troll', who: R.troll.who, text: TROLL[Math.floor(rnd() * TROLL.length)], picks: ['ブロックする', '言い返す', 'ほうっておく'], left: 20, sec: 20 }; }
  const pool = QS.filter((q) => !(R.asked || []).includes(q[0])), q = pool[Math.floor(rnd() * pool.length)] || QS[0]; R.asked = [...(R.asked || []), q[0]].slice(-9); return { kind: 'q', who: nameOf(R, rnd), text: q[0], picks: q[1], left: 18, sec: 18 };
}
export const trollLine = (rnd = Math.random) => TROLL[Math.floor(rnd() * TROLL.length)];
/** 返事をした。戻り値 { ok 受けたか, say 自分の言葉, mood コメントの種類 } */
export function answer(L, R, q, i, rnd = Math.random) {
  const add = (v) => { R.hype = Math.max(0.05, Math.min(1.5, R.hype + v * fitOf(R.title, 'reply'))); }, burn = (v) => { L.heat = Math.max(0, Math.min(99, L.heat + v)); };
  if (q.kind === 'troll') { if (i === 0) { R.troll = null; add(0.05); return { ok: true, say: '', mood: 'block' }; } if (i === 1) { const ok = rnd() < 0.5; if (ok) R.troll = null; add(ok ? 0.22 : 0.1); burn(ok ? 2 : 6); return { ok, say: ok ? '見に来てくれて、ありがとう！' : 'うるさい！ 帰れ！', mood: ok ? 'win2' : 'hot' }; } return { ok: true, say: '', mood: '' }; }
  if (i === 0) { add(0.09); burn(-1.5); const g = 0.4 + L.subs * 0.0004; L.subs += g; R.got += g; return { ok: true, say: q.picks[0], mood: 'nice' }; } if (i === 1) { const ok = rnd() < 0.62; add(ok ? 0.2 : -0.05); return { ok, say: q.picks[1], mood: ok ? 'laugh' : 'cold' }; } add(0.13); burn(4); return { ok: false, say: q.picks[2], mood: 'sharp' };
}
/** 荒らしがいる間は、ふんいきが悪くなる。true = 今、書きこんだ */
export function stepTroll(R, dt, rnd = Math.random) { const t = R.troll; if (!t) return false; R.hype = Math.max(0.05, R.hype - dt * 0.007); t.left -= dt; if (t.left <= 0) { R.troll = null; return false; } return rnd() < dt * 0.28; }

/** 贈り物: 金額で決まる */
export const GIFTS = [[10_000, 'whale', '金のくじら'], [3000, 'rocket', 'ロケット'], [1000, 'fire', '花火'], [300, 'flower', '花']];
export const giftOf = (yen) => GIFTS.find((g) => yen >= g[0]) || null;
/** 投げ銭の色の段 0..4 */
export const tierOf = (yen) => (yen >= 10_000 ? 4 : yen >= 5000 ? 3 : yen >= 2000 ? 2 : yen >= 500 ? 1 : 0);
export function tipBy(R, who, yen) { (R.by ||= {})[who] = (R.by[who] || 0) + yen; return R.by[who]; }
/** お礼を言う: その人は常連になって、また送ってくれる */
export function thank(R, who) { (R.dear ||= {})[who] = (R.dear[who] || 0) + 1; R.hype = Math.min(1.5, R.hype + 0.08 * fitOf(R.title, 'thank')); }
export const dearGain = (R) => 1 + Math.min(0.6, Object.keys(R.dear || {}).length * 0.12);
export const topOf = (R, n = 3) => Object.entries(R.by || {}).sort((a, b) => b[1] - a[1]).slice(0, n);
