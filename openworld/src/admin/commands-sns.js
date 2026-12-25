// 管理者のコマンドの表 3: SNS と生配信。形は commands.js の COMMANDS と同じ。どれも、効くのは自分のゲームの中だけ
import { ASKS, GIFTS } from '../play/live-asks.js';
import { RIVALS } from '../play/live-grow.js';
import { number, plain } from './args.js';

export const RUMOR = { money: 'お金くばり', chase: 'カーチェイス', race: '公道レース', buy: '買い物', arrive: '有名人が来た' };
export const CHAT = { up: '盛り上がる', nice: 'ほめる', laugh: '笑う', dance: 'ダンス', sing: '歌', eat: '飯テロ', win: 'おめでとう', hot: '炎上', calm: 'のんびり' };
export const GIFT = Object.fromEntries(GIFTS.map(([yen, k, n]) => [k, [yen, n]])), ASK = { dance: 'おどって', sing: '歌って', tour: '街の紹介', self: '自撮り', jump: 'ジャンプ', run: '走って', still: '止まって', photo: '写真', talkto: '話しかけて', eat: '食べて', buy: '買い物', drive: '80 キロ', drift: 'ドリフト' };
const from = (T, f, none) => ([a = none], A) => (Object.hasOwn(T, a || '') ? A[f](a) : null), names = () => RIVALS.map((r) => [r[0], r[0]]);
/** 名前の一部から、配信者をさがす。いなければ -1 */
export const rivalOf = (t) => { const k = (s) => s.normalize('NFKC').toLowerCase().replace(/\s/g, ''), q = k(t); if (!q) return -1; const i = RIVALS.findIndex((r) => k(r[0]) === q); return i >= 0 ? i : RIVALS.findIndex((r) => k(r[0]).includes(q)); };
const who = (f) => (a, A) => { if (!a.length) return null; const i = rivalOf(a.join(' ')); if (i < 0) throw new Error(`「${a.join(' ')}」という配信者はいません`); return A[f](i); };
/** 話題の言葉: 記号と空白を取って、16 文字まで */
export const wordOf = (a) => a.join('').normalize('NFKC').replace(/[^\p{L}\p{N}ー]/gu, '').slice(0, 16);
export const SNS = {
  follower: { g: 'SNS', min: 3, use: '/follower 数', t: 'SNS のフォロワーを増やす', quick: [['＋100 人', '100'], ['＋1 万人', '10000'], ['＋100 万人', '1000000']], run: number('follower', 1, 10_000_000, { whole: true }) },
  buzz: { g: 'SNS', min: 3, use: '/buzz', t: '自分のいちばん新しい投稿を、大きく広める', quick: [['バズらせる', '']], run: plain('buzz') },
  trend: { g: 'SNS', min: 3, use: '/trend 言葉', t: '言葉を、トレンドの 1 位にする', quick: [['今日はいい日', '今日はいい日'], ['深夜のラーメン', '深夜のラーメン'], ['伝説の配信', '伝説の配信']], run: (a, A) => { const w = wordOf(a); return w ? A.trend(w) : null; } },
  rumor: { g: 'SNS', min: 2, use: `/rumor ${Object.keys(RUMOR).join('|')}`, t: '街の人に、その話を投稿させる', quick: Object.entries(RUMOR).map(([k, n]) => [n, k]), run: from(RUMOR, 'rumor') },
  praise: { g: 'SNS', min: 2, use: '/praise', t: '新しい投稿に、うれしいコメントを付ける', quick: [['ほめられる', '']], run: plain('praise') },
  harsh: { g: 'SNS', min: 2, use: '/harsh', t: '新しい投稿に、きびしいコメントを付ける（ためす時に）', quick: [['きびしくする', '']], run: plain('harsh') },
  brand: { g: 'SNS', min: 3, use: '/brand', t: 'お店から、投稿の依頼を来させる', quick: [['依頼を来させる', '']], run: plain('brand') },
  watch: { g: '配信', min: 1, use: '/watch 名前', t: 'ほかの配信者を、時間に関係なく見る', quick: names, run: who('watch') },
  viewers: { g: '配信', min: 3, use: '/viewers 0〜1000000', t: '見ている人の数を変える（3 分間・見せかけ。お金と登録者は増えない）', quick: [['100 人', '100'], ['1 万人', '10000'], ['100 万人', '1000000']], run: number('viewers', 0, 1_000_000, { whole: true }) },
  chat: { g: '配信', min: 1, use: `/chat ${Object.keys(CHAT).join('|')}`, t: 'コメントを、その気分で流す', quick: Object.entries(CHAT).map(([k, n]) => [n, k]), run: from(CHAT, 'chat') },
  gift: { g: '配信', min: 4, use: `/gift ${Object.keys(GIFT).join('|')}`, t: '贈り物をとどける（お金も入る）', quick: Object.entries(GIFT).map(([k, q]) => [q[1], k]), run: from(GIFT, 'gift') },
  ask: { g: '配信', min: 1, use: `/ask ${Object.keys(ASK).join('|')}`, t: 'リクエストを来させる', quick: Object.entries(ASK).map(([k, n]) => [n, k]), run: from(ASK, 'ask') },
  crowdin: { g: '配信', min: 2, use: '/crowdin', t: 'ほかの配信から、見る人がまとめて来る', quick: [['来させる', '']], run: plain('crowdin') },
  collab: { g: '配信', min: 3, use: '/collab 名前', t: 'その配信者から、コラボのさそいを来させる', quick: names, run: who('collab') },
  burn: { g: '配信', min: 2, use: '/burn 0〜99', t: '炎上の強さを変える', quick: [['おさまる', '0'], ['少し炎上', '35'], ['大炎上', '90']], run: number('burn', 0, 99, { whole: true }) },
  top: { g: '配信', min: 6, use: '/top', t: '今週の配信ランキングを、1 位にする', quick: [['1 位にする', '']], run: plain('top') },
};
for (const k in ASK) if (!ASKS[k]) throw new Error('リクエストに無い: ' + k);
/** 使ったら CMD の画面を閉じる物 */
export const SNS_AWAY = ['watch', 'viewers', 'chat', 'gift', 'ask', 'crowdin'];
/** 探す時の読み方 */
export const SNS_YOMI = { follower: 'ふぉろわー にんき', buzz: 'ばず とうこう ひろめる', trend: 'とれんど わだい ことば', rumor: 'うわさ まちのひと とうこう', praise: 'ほめる こめんと', harsh: 'きびしい あんち こめんと', brand: 'いらい おみせ しごと', watch: 'みる はいしんしゃ らいぶ', viewers: 'みているひと どうせつ しちょうしゃ', chat: 'こめんと ちゃっと ながす', gift: 'おくりもの なげせん ぎふと', ask: 'りくえすと おねがい', crowdin: 'れいど しちょうしゃ くる', collab: 'こらぼ さそい', burn: 'えんじょう もえる', top: 'らんきんぐ いちい じゅんい' };
