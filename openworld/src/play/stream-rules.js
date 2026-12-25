// 生配信の決まり（純ロジック）: 見ている人・投げ銭・炎上・配信停止。名前もせりふも、全部つくり物
import { NAMES, fitOf } from './live-asks.js';
export const freshLive = () => ({ subs: 0, heat: 0, ban: 0, sorry: 0, best: 0, total: 0, runs: 0, title: 'talk', gear: {}, week: null, col: null, buzz: 0, got: 0 });
/** ネタと、街で起きた事。up = 盛り上がり、heat = 炎上 */
export const ACTS = {
  tour: { n: '街を紹介する', up: 0.1, heat: -1.5 }, dance: { n: 'おどる', up: 0.2, heat: 1 }, sing: { n: '大声で歌う', up: 0.24, heat: 4 }, tease: { n: '近くの人にからむ', up: 0.32, heat: 9 }, road: { n: '車道にすわる', up: 0.42, heat: 12 }, shop: { n: '店の中で騒ぐ', up: 0.45, heat: 14 }, money: { n: 'お金をばらまく', up: 0.36, heat: 0 }, moneyBig: { up: 0.85, heat: 2 },
  /** 人を死なせた。配信は止まらず、チャットがさわぎ、投げ銭が止まる */ kill: { up: 1, heat: 30 },
  fight: { up: 0.3, heat: 7 }, mug: { up: 0.42, heat: 13 }, shoot: { up: 0.5, heat: 18 }, chase: { up: 0.6, heat: 5 }, win: { up: 0.4, heat: 1 }, paid: { up: 0.14, heat: 0 }, hurt: { up: 0.3, heat: 13 }, race: { up: 0.25, heat: 0 }, ko: { up: 0.7, heat: -4 }, buy: { up: 0.08, heat: 0 }, arrive: { up: 0.12, heat: 0 },
  eat: { up: 0.14, heat: -1 }, cook: { up: 0.2, heat: -3 }, photo: { up: 0.07, heat: 0 }, talkto: { up: 0.07, heat: 0 }, drift: { up: 0.3, heat: 0 }, fun: { up: 0.18, heat: -1 }, meet: { up: 0.16, heat: -2 }, collab: { up: 0.35, heat: -1 }, raid: { up: 0.3, heat: 0 }, gift: { up: 0.12, heat: 0 },
};
export const BAN_AT = 100;
/** 炎上の段階: 0 平気・1 顔を覚えられる・2 怒る人が出る・3 警察を呼ばれる・4 配信停止 */
export const stageOf = (heat) => (heat >= BAN_AT ? 4 : heat >= 75 ? 3 : heat >= 50 ? 2 : heat >= 25 ? 1 : 0);
export const rankOf = (subs) => (subs < 100 ? '無名の配信者' : subs < 1000 ? '見習い配信者' : subs < 10_000 ? '話題の配信者' : subs < 100_000 ? '人気の迷惑配信者' : '伝説の迷惑配信者');
/** b = 切り抜きを見て来た人 */
export const freshRun = (L, title = '', b = 0) => ({ title, t: 0, v: 3 + b + Math.min(4000, L.subs * 0.05), hype: 0.12 + Math.min(0.2, b / 400), tips: 0, top: 0, got: 0, sum: 0, bored: {}, rush: 0, kills: 0 });
/** ネタを 1 回。同じ事ばかりだと、あきられる。戻り値 = 盛り上がった分 */
export function perform(L, R, k) { const A = ACTS[k]; if (!A) return 0; const n = R.bored[k] || 0, up = A.up * 0.6 ** n * fitOf(R.title, k); R.bored[k] = n + 1; R.hype = Math.min(1.5, R.hype + up); if (k === 'kill') { R.rush = 1; R.kills++; } L.heat = Math.max(0, Math.min(R.kills ? BAN_AT - 1 : BAN_AT, L.heat + A.heat * (A.heat > 0 ? 1 + Math.min(1, L.subs / 40_000) * 0.5 : 1))); return up; }
/** 時間帯: 夜の 8〜11 時が、いちばん見られる */
export const prime = (h) => (h >= 19 && h < 24 ? 1.5 : h >= 16 || h < 2 ? 1.1 : h < 7 ? 0.5 : 0.8);
/** 1 こま。K = 機材の効き目。戻り値 = 投げ銭（円）。0 = なし */
const K0 = { view: 1, tip: 1, subs: 1, dear: 1 };
export function tick(L, R, dt, hour, rnd = Math.random, K = K0) {
  R.t += dt; R.hype = Math.max(0.05, R.hype - dt * (0.006 + R.hype * 0.012)); for (const k in R.bored) if ((R.bored[k] -= dt / 75) <= 0) delete R.bored[k]; R.rush = Math.max(0, R.rush - dt / 80);
  const goal = (6 + L.subs * 0.07 + 26 * R.hype) * (0.35 + R.hype * 2.4) * prime(hour) * (1 + L.heat / 130) * (1 + R.rush * 2.2) * K.view + 420 * R.rush, k = R.rush > 0.3 && R.v < goal ? 0.22 : R.v < goal ? 0.09 : 0.05; R.v += (goal - R.v) * Math.min(1, dt * k); R.top = Math.max(R.top, R.v); R.sum += R.v * dt; const g = R.v * dt * 0.0016 * (0.3 + R.hype) * K.subs; L.subs += g; R.got += g;
  if (R.rush > 0.2) return 0; if (rnd() > Math.min(0.42, 0.02 + R.v * 0.00028) * (0.2 + R.hype) * dt * K.dear) return 0; const r = rnd(), y0 = r < 0.62 ? 100 + Math.floor(rnd() * 5) * 100 : r < 0.92 ? 500 + Math.floor(rnd() * 6) * 500 : r < 0.99 ? 5000 : 10_000, y = Math.round((y0 * K.tip) / 100) * 100; R.tips += y; return y;
}
/** 配信停止は、次の日いっぱい */
export const banDay = (day) => day + 1;
export const canLive = (L, day) => !(L.ban >= day);
/** あやまる動画: hits = 目もりに合った数（0〜3）。登録者が少し減る。1 日 1 回 */
export function sorry(L, hits, day) { L.sorry = day; L.heat = Math.max(0, L.heat - [12, 24, 36, 50][hits]); L.subs *= 0.97; return L.heat; }
export const cool = (L) => { L.heat = Math.max(0, L.heat - 14); };

const TALK = {
  start: ['はじまった', 'きたーーー', 'こんばんは', '通知から来た', '今日は何すんの'], calm: ['どこ歩いてんの', '背景きれい', '晩ごはん何食べた？', '初見です', 'ひまだな', '音量ちょうどいい', '電車の音いいね', 'なんかやって'], up: ['www', '草', '盛り上がってきた', '伝説の回', '切り抜き待ってる', 'まじかよ', '同接すご'],
  tour: ['いい街だね', '行ってみたい', 'たまにはこういうのも好き'], dance: ['おどるんかいw', 'キレがいい', '地味にうまい'], sing: ['声でかいw', '近所迷惑だぞ', '意外とうまい？', '耳がｗ'], tease: ['からむなって', '相手困ってるじゃん', '通報した', 'かわいそう'], road: ['車道はあかんて', '危ない危ない', 'クラクションすごい', '運転手さんごめんなさい'], shop: ['店員さんの顔よ', '出禁確定', '迷惑すぎる'],
  fight: ['けんかはじまったw', '強くない？', 'やめとけって', '後ろ後ろ！'], mug: ['それはカツアゲです', '通報しました', '引くわ…', 'ガチのやつじゃん'], shoot: ['え、本物！？', '逃げてーー', '通報通報', 'これ大丈夫なやつ？'], chase: ['パトカー来てるw', '逃げろおおお', '人生終了のお知らせ', '捕まるに 1000 円'], win: ['勝ったーー！', 'つえええ', '888888', 'スカッとした'], paid: ['払うんかいw', 'カツアゲされてて草', 'どんまい'], hurt: ['人にぶつかったぞ', '救急車！', 'さすがに笑えない'], race: ['速すぎw', '酔う', 'うまい！'], ko: ['え、倒れた？', '放送事故', '大丈夫か！？', 'だれか助けて'], buy: ['いい買い物', '金持ちだ'], arrive: ['着いたー！', '空港いいな'],
  kill: ['やばいやばいやばい', 'やばい やばい やばい', 'え、え、え、え', 'やばいって！！', '本物じゃないよね？', 'うそだろ…', 'ガチじゃん…', '通報した', '警察に電話した', '救急車呼んで！！', 'もう見れない…', '手がふるえてる', '配信止めろって！', '逃げてーーー！', 'これ映して大丈夫？', '人、死んでる…？', 'は？？？？？', 'お願いだからもうやめて', '血、出てる…', 'ニュースになるぞ', '現実？ これ現実？', 'やばすぎて声出た', 'なんで止まらないの', '場所特定された', 'ほんとに無理'],
  cook: ['料理できるんだ！', '手ぎわ良すぎ', 'レシピ教えて！', '飯テロ配信助かる'], eat: ['飯テロやめてｗ', 'おいしそう…', '何味？', '食べっぷり最高'], photo: ['いい写真！', '待ち受けにする', 'SNS にのせて！'], talkto: ['コミュ力すごい', 'やさしい世界', '街の人いい人だ'], drift: ['うおおおお！', 'うますぎるｗ', 'タイヤが心配', '煙すごい'], meet: ['ファンの人よかったね', '神対応', 'いいなー会いたい'], collab: ['コラボきたーーー！', 'まさかの 2 人', '夢の共演'], raid: ['レイドきた！', 'おじゃまします！', '向こうから来ました', '人いっぱい増えたｗ'], gift: ['ナイス贈り物！', 'すげえええ', '太っ腹！'],
  done: ['やってくれたｗ', '神配信者', 'ほんとにやった！', 'ありがとう！！', '888888'], late: ['やらんのかーい', 'まあ、しゃーない', '次こそは'], nice: ['やさしい', '返事もらえていいな', '好感度上がった'], laugh: ['wwwww', 'その返しは草', '腹いたいｗ'], cold: ['…シーン', 'すべってるぞ', '今のは忘れよう'], sharp: ['こわっ', 'つよい', 'その言い方ｗ', '塩対応すぎ'], block: ['ナイスブロック', 'すっきりした', '平和がもどった'], win2: ['大人の対応', '一本！', 'かっこいい'],
  money: ['金くばってるｗｗｗ', '今から行く！', '場所どこ！？', '俺にもくれ', '本物！？', 'みんな走ってきたｗ', '拾いたい！', '太っ腹すぎる'], moneyBig: ['え、いくらまいたの！？', '億！？ 億って言った！？', '石油王じゃん', 'やばいやばい、札束だ', '今すぐタクシー呼ぶ！', '税金どうなるのこれ', '画面が金色ｗ', '伝説の配信だ', '一生分の家賃が落ちてる', '夢かな？'],
  hot: ['いつか捕まるぞ', '炎上してるよ', 'トレンドで見た', 'やりすぎ', '低評価おした'], tip: ['ナイス！', 'おもしろい', '続けて', 'ラーメン代', 'もっとやれ', '応援してる'],
};
/** コメント 1 つ。戻り値 { who, text } */
export function commentOf(k, rnd = Math.random) { const a = TALK[k] || TALK.up; return { who: NAMES[Math.floor(rnd() * NAMES.length)], text: a[Math.floor(rnd() * a.length)] }; }
/** いまの空気に合うコメントの種類 */
export const moodOf = (L, R, rnd = Math.random) => (R.rush > 0.15 && rnd() < 0.55 + R.rush * 0.45 ? 'kill' : R.t < 9 ? 'start' : L.heat > 45 && rnd() < 0.3 ? 'hot' : rnd() < R.hype * 0.8 ? 'up' : 'calm');
