// 管理者のコマンド（画面に依存しない）。文字で打っても、ボタンで押しても、同じ表を使う。A = ゲームを動かす係（admin/act.js）
import { man, num, onoff } from './args.js';
import { MORE, YOMI } from './commands-more.js';
import { SNS } from './commands-sns.js';
import { NAMES, TIERS, rankOf } from './tiers.js';

const WEATHER = { clear: '快晴', fair: '晴れ', cloudy: 'くもり', rain: '雨', mist: 'もや' }, OWN = ['super', 'sports', 'drift', 'muscle', 'cabrio', 'limo', 'grand', 'ev', 'coco', 'mare', 'block', 'sedan', 'wagon', 'kei', 'retro', 'suv', 'jeep', 'van', 'camper', 'pickup', 'keitruck', 'truck', 'bike', 'chopper', 'scooter'], CARS = [...OWN, 'taxi', 'bus', 'school', 'ambulance', 'fire'];
/** 名前: { g 組, min いる階級 1..9, use 使い方, t 説明, quick ボタン [[文字, 引数]…]（関数なら A から作る）, run(引数, A) → 返事。null = 使い方がちがう } */
export const COMMANDS = {
  hour: { g: '時間', min: 1, use: '/hour 0〜24', t: '時刻を変える', quick: [['朝 7 時', '7'], ['昼 12 時', '12'], ['夕方', '17.5'], ['夜 21 時', '21']], run: ([a], A) => { const v = num(a, 0, 24); return v === null ? null : A.hour(v); } },
  weather: { g: '時間', min: 1, use: '/weather clear|fair|cloudy|rain|mist', t: '天気を変える', quick: Object.entries(WEATHER).map(([k, n]) => [n, k]), run: ([a], A) => (Object.hasOwn(WEATHER, a || '') ? A.weather(a, WEATHER[a]) : null) },
  day: { g: '時間', min: 2, use: '/day 1〜30', t: '日にちを進める（家賃・配当も動く）', quick: [['次の日', '1'], ['1 週間', '7']], run: ([a], A) => { const v = num(a, 1, 30, true); return v === null ? null : A.days(v); } },
  go: { g: '移動', min: 2, use: '/go 場所の名前', t: '街の場所へ飛ぶ', quick: (A) => A.places().map((n) => [n, n]), run: (a, A) => (a.length ? A.go(a.join(' ')) : null) },
  tp: { g: '移動', min: 2, use: '/tp x z', t: '座標へ飛ぶ', run: ([a, b], A) => { const x = num(a, -4000, 4000), z = num(b, -4000, 4000); return x === null || z === null ? null : A.warp(x, z); } },
  home: { g: '移動', min: 1, use: '/home', t: '自分の家の前へ飛ぶ', quick: [['家へ', '']], run: (a, A) => A.home() },
  land: { g: '移動', min: 3, use: '/land tokyo|newyork|jp|us', t: '飛行機に乗らずに、街を変える', quick: [['東京', 'tokyo'], ['ニューヨーク', 'newyork'], ['星渡市', 'jp'], ['サンタルナ', 'us']], run: ([a], A) => (['jp', 'us', 'tokyo', 'newyork'].includes(a) ? A.land(a) : null) },
  yen: { g: 'お金', min: 4, use: '/yen 数（または /yen set 数）', t: 'お金を無料で増やす', quick: [['＋100 万円', String(man(100))], ['＋1 億円', String(man(10000))], ['0 円にする', 'set 0']], run: ([a, b], A) => { if (a === 'set') { const v = num(b, 0, 99_999_999_999, true); return v === null ? null : A.yen(v, true); } const v = num(a, 1, 99_999_999_999, true); return v === null ? null : A.yen(v, false); } },
  stock: { g: 'お金', min: 5, use: '/stock up|down [会社]', t: '株を急に上げる・下げる', quick: [['全部上げる', 'up'], ['全部下げる', 'down']], run: ([a, b = ''], A) => (a === 'up' || a === 'down' ? A.stock(a === 'up' ? 0.25 : -0.25, b) : null) },
  royal: { g: '車', min: 1, use: '/royal', t: '管理者だけの車「ソブリン・ノヴァ」を出す', quick: [['出す', '']], run: (a, A) => A.car('royal') },
  car: { g: '車', min: 2, use: '/car 種類', t: '車を無料で出す', quick: (A) => CARS.map((k) => [A.carName(k), k]), run: ([a], A) => (CARS.includes(a) ? A.car(a) : null) },
  own: { g: '車', min: 5, use: '/own 種類', t: 'ずっと自分の車にする', quick: (A) => ['royal', ...OWN].map((k) => [A.carName(k), k]), run: ([a], A) => (a === 'royal' || OWN.includes(a) ? A.own(a) : null) },
  clear: { g: '警察', min: 1, use: '/clear', t: '手配を消す', quick: [['手配を消す', '']], run: (a, A) => A.clear() },
  wanted: { g: '警察', min: 3, use: '/wanted 1〜5', t: 'わざと手配される', quick: [1, 2, 3, 4, 5].map((n) => ['★'.repeat(n), String(n)]), run: ([a], A) => { const v = num(a, 1, 5, true); return v === null ? null : A.wanted(v); } },
  safe: { g: '警察', min: 6, use: '/safe on|off', t: 'つかまらなくなる', quick: [['つかまらない', 'on'], ['もとに戻す', 'off']], run: ([a], A) => { const v = onoff(a); return v === null ? null : A.safe(v); } },
  tools: { g: '警察', min: 4, use: '/tools', t: '強盗の道具を全部もらう', quick: [['もらう', '']], run: (a, A) => A.tools() },
  open: { g: '警察', min: 4, use: '/open', t: '入れなくなった店と銀行を、すぐに開ける', quick: [['開ける', '']], run: (a, A) => A.open() },
  fence: { g: '警察', min: 3, use: '/fence', t: '夜にして、盗難商の所へ飛ぶ', quick: [['会いに行く', '']], run: (a, A) => A.fence() },
  full: { g: '自分', min: 1, use: '/full', t: 'おなか・元気・電池をいっぱいにする', quick: [['いっぱいに', '']], run: (a, A) => A.full() },
  coat: { g: '自分', min: 1, use: '/coat on|off', t: '階級の服を着る・脱ぐ', quick: [['着る', 'on'], ['脱ぐ', 'off']], run: ([a], A) => { const v = onoff(a); return v === null ? null : A.coat(v); } },
  speed: { g: '自分', min: 2, use: '/speed 1〜4', t: '走る速さ（倍）', quick: [['ふつう', '1'], ['2 倍', '2'], ['4 倍', '4']], run: ([a], A) => { const v = num(a, 1, 4); return v === null ? null : A.speed(v); } },
  jump: { g: '自分', min: 2, use: '/jump 1〜3', t: 'ジャンプの強さ（倍）', quick: [['ふつう', '1'], ['2 倍', '2'], ['3 倍', '3']], run: ([a], A) => { const v = num(a, 1, 3); return v === null ? null : A.jump(v); } },
  closet: { g: '自分', min: 5, use: '/closet', t: '服を全部もらう', quick: [['もらう', '']], run: (a, A) => A.closet() },
  house: { g: '街', min: 6, use: '/house', t: 'この国の家を、全部もらう', quick: [['もらう', '']], run: (a, A) => A.house() },
  friends: { g: '街', min: 5, use: '/friends', t: '友だち全員と、いちばん仲よくなる', quick: [['仲よくなる', '']], run: (a, A) => A.friends() },
  crowd: { g: '街', min: 3, use: '/crowd 0〜2', t: '歩く人の多さ', quick: [['いない', '0'], ['ふつう', '1'], ['2 倍', '2']], run: ([a], A) => { const v = num(a, 0, 2); return v === null ? null : A.crowd(v); } },
  traffic: { g: '街', min: 3, use: '/traffic 0〜2', t: '走る車の多さ', quick: [['いない', '0'], ['ふつう', '1'], ['2 倍', '2']], run: ([a], A) => { const v = num(a, 0, 2); return v === null ? null : A.traffic(v); } },
  ...MORE, ...SNS,
  who: { g: 'ほかの人', min: 4, use: '/who ID', t: '相手の階級と BAN を見る', server: 1 },
  ban: { g: 'ほかの人', min: 4, use: '/ban ID [spam|abuse|exploit|severe] [1|3|7|30|perm]', t: 'BAN する（perm は Creator だけ）', server: 1 },
  unban: { g: 'ほかの人', min: 9, use: '/unban ID', t: 'BAN を解除する', server: 1 },
};
export const GROUPS = ['力', '移動', '時間', 'イベント', '街', '車', 'お金', '警察', '自分', '配信', 'SNS', '画面', 'ほかの人'];
export const usable = (tier, g = '') => Object.entries(COMMANDS).filter(([, c]) => rankOf(tier) >= c.min && (!g || c.g === g));
const kata = (s) => String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/\s+/g, '');
/** 文字で探す（名前・説明・ボタンの文字）。ひらがなでも、カタカナでもよい。名前で始まる物が先。「/」で始めると、名前だけを見る */
export function search(tier, text, A = null) { const all = kata(text), q = all.replace(/^[/／]/, ''); if (!q) return []; const hit = ([n, c]) => { if (n.startsWith(q)) return 0; if (all !== q) return 9; if (kata(c.t + c.g).includes(q) || (YOMI[n] || '').includes(q) || n.includes(q)) return 1; const L = typeof c.quick === 'function' ? (A ? c.quick(A) : []) : c.quick || []; return L.some(([t]) => kata(t).includes(q)) ? 2 : 9; }; return usable(tier).map((e) => [hit(e), e]).filter(([k]) => k < 9).sort((a, b) => a[0] - b[0]).map(([, e]) => e); }
/** 「/名前 引数…」を分ける。「/」で始まらなければ null */
export function parse(line) { const s = String(line || '').trim().replace(/^／/, '/'); if (!s.startsWith('/') || s.length > 200) return null; const [n, ...args] = s.slice(1).split(/\s+/).filter(Boolean); return n ? { name: n.toLowerCase(), args } : null; }
const DAYS = ['auto', '1', '3', '7', '30', 'perm'], WHY = ['spam', 'abuse', 'exploit', 'severe'];
/** ban の引数（順番は自由） */
export function banOf(args) { const o = { target: args[0] }; if (!o.target) return { error: '相手の ID を書いてください' }; for (const a of args.slice(1).map((v) => v.toLowerCase())) { if (WHY.includes(a) && !o.reason) o.reason = a; else if (DAYS.includes(a) && o.days === undefined) o.days = a === 'perm' || a === 'auto' ? a : Number(a); else return { error: `「${a}」は、理由でも日数でもありません` }; } return o; }
/** 1 行を実行する。戻り値 { ok, text } */
export async function run(line, { tier, link, A }) {
  const p = parse(line), no = (text) => ({ ok: false, text }); if (!p) return no('「/」で始めてください（/help で一覧）'); if (!rankOf(tier)) return no('階級のある人だけが使えます');
  if (p.name === 'help') return { ok: true, text: usable(tier).map(([, c]) => `${c.use} … ${c.t}`).join('\n') }; if (p.name === 'id') return { ok: true, text: `あなたの ID: ${link.id}` };
  if (!Object.hasOwn(COMMANDS, p.name)) return no(`「/${p.name}」というコマンドはありません（/help で一覧）`); const c = COMMANDS[p.name]; if (rankOf(tier) < c.min) return no(`「/${p.name}」は、${NAMES[TIERS[c.min - 1]]} 以上で使えます`);
  if (!c.server) { let t; try { t = c.run(p.args, A); } catch (e) { return no(e.message || 'できませんでした'); } return t === null ? no('使い方: ' + c.use) : { ok: true, text: t }; }
  let body = { cmd: p.name, target: p.args[0] }; if (p.name === 'ban') { const b = banOf(p.args); if (b.error) return no(`${b.error}\n使い方: ${c.use}`); body = { cmd: 'ban', ...b }; } else if (p.args.length !== 1) return no('使い方: ' + c.use);
  const r = await link.cmd(body); return r.ok ? { ok: true, text: r.info ? `${r.info.name}（${String(r.info.id).slice(0, 8)}）階級: ${r.info.tierName}・${r.info.banned ? 'BAN 中' : 'BAN なし'}` : r.message || 'できました' } : no(r.message || (r.offline ? 'オンラインにつながりません' : 'できませんでした'));
}
