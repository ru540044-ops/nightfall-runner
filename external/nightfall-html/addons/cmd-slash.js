// ゲーム内コマンドセンターの「/」コマンド（文字入力）。画面にも DOM にも依存しない。
// 階級の判定は、ボタンパネルと同じ表（TIER_ORDER）を使う。ほかの人に効くコマンド（/who /ban /unban）の許可は、サーバーが階級を見て決める。
//   端末側の階級チェックは「押しても無駄な操作を先に断る」ためだけで、守りには使わない。
import { rankOf, TIER_JA } from './cmd-core.js';
import { m, cheat } from './cmd-build.js';
import { CUR_WORDS } from './cmd-feat-money.js';

const DAYS_OK = ['auto', '1', '3', '7', '30', 'perm'];
const REASONS_OK = ['spam', 'abuse', 'exploit', 'severe'];
const num = (s) => (/^-?\d+(\.\d+)?$/.test(String(s)) ? Number(s) : null);
const intIn = (s, lo, hi) => { const v = num(s); return v !== null && Number.isInteger(v) && v >= lo && v <= hi ? v : null; };
const bad = (usage) => ({ error: `使い方: ${usage}` });

// 端末の中だけで動くコマンド。build は、命令の並び（admin.exec に渡す）か { error } を返す
const LOCAL = {
  hour: { min: 1, usage: '/hour 0〜24（-1 で自動）', desc: '時刻を変える', build: (a) => { const v = num(a[0]); return v !== null && v >= -1 && v <= 24 ? [cheat('hour', v)] : bad('/hour 0〜24（-1 で自動）'); } },
  heal: { min: 3, usage: '/heal', desc: 'HP とスタミナを全回復', build: () => [cheat('heal')] },
  hp: { min: 2, usage: '/hp 数 または /hp 50%', desc: 'HP を決める', build: (a) => {
    const pct = /^(\d{1,3})%$/.exec(a[0] || ''); if (pct) { const v = intIn(pct[1], 1, 100); return v === null ? bad('/hp 1〜100%') : [cheat('hppct', v)]; }
    const v = intIn(a[0], 1, 100000); return v === null ? bad('/hp 1〜100000 または /hp 50%') : [cheat('hp', v)]; } },
  hpmax: { min: 3, usage: '/hpmax 0〜100000', desc: '最大 HP を増やす（0 で戻す）', build: (a) => { const v = intIn(a[0], 0, 100000); return v === null ? bad('/hpmax 0〜100000') : [cheat('hpmax', v)]; } },
  lv: { min: 2, usage: '/lv 1〜50', desc: 'レベルを決める', build: (a) => { const v = intIn(a[0], 1, 50); return v === null ? bad('/lv 1〜50') : [cheat('level', v)]; } },
  screws: { min: 5, usage: '/screws 数', desc: 'ネジを増やす（マイナスで減らす）', build: (a) => { const v = intIn(a[0], -100000, 1000000); return v === null ? bad('/screws -100000〜1000000') : [cheat('screws', v)]; } },
  rope: { min: 1, usage: '/rope 1〜20', desc: '縄を増やす', build: (a) => { const v = intIn(a[0] ?? '1', 1, 20); return v === null ? bad('/rope 1〜20') : [cheat('rope', v)]; } },
  god: { min: 7, usage: '/god on|off', desc: '無敵', build: (a) => (a[0] === 'on' || a[0] === 'off' ? [cheat('god', a[0] === 'on')] : bad('/god on または /god off')) },
  clear: { min: 3, usage: '/clear', desc: '敵を全部消す', build: () => [m('clear')] },
  freeze: { min: 4, usage: '/freeze', desc: '敵の動きを止める', build: () => [m('ai', { frozen: true })] },
  thaw: { min: 4, usage: '/thaw', desc: '敵の動きを戻す', build: () => [m('ai', { frozen: false })] },
  spawn: { min: 5, usage: '/spawn 種類 [1〜10]', desc: '敵を出す', build: (a) => {
    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(a[0] || '')) return bad('/spawn 種類 [1〜10]'); const n = intIn(a[1] ?? '1', 1, 10);
    return n === null ? bad('/spawn 種類 [1〜10]') : [m('spawn', { kind: a[0], n })]; } },
  tp: { min: 2, usage: '/tp x z（または /tp start）', desc: '場所へ移動', build: (a) => {
    if (a[0] === 'start' && a.length === 1) return [m('warp', { to: 'start' })];
    const x = num(a[0]), z = num(a[1]); return x === null || z === null || Math.abs(x) > 2000 || Math.abs(z) > 2000 ? bad('/tp x z（-2000〜2000）') : [m('warp', { x, z })]; } },
  deep: { min: 2, usage: '/deep [1|2]', desc: '地下へ降りる（2 は第 2 層）', build: (a) => {
    if (a[0] === undefined) return [m('deep', { on: true })]; const l = intIn(a[0], 1, 2); return l === null ? bad('/deep 1 または /deep 2') : [m('deep', { on: true, layer: l })]; } },
  surface: { min: 2, usage: '/surface', desc: '地上へ戻る', build: () => [m('deep', { on: false })] },
  home: { min: 1, usage: '/home', desc: '家に帰る（待ち時間なし）', build: () => [m('home', { go: true })] },
  house: { min: 1, usage: '/house s|m|l|tower|shelter|secure', desc: '家の種類を無料で変える（tower=タワマン / shelter=地下シェルター / secure=セキュリティーハウス）', build: (a) => (['s', 'm', 'l', 'tower', 'shelter', 'secure'].includes(a[0]) && a.length === 1 ? [m('home', { tier: a[0] })] : bad('/house s / m / l / tower / shelter / secure')) },
  ride: { min: 1, usage: '/ride super|fort|jet', desc: '特別な乗り物を無料で出す（スーパーカー・移動要塞・ジェット）', build: (a) => (['super', 'fort', 'jet'].includes(a[0]) && a.length === 1 ? [m('ride', { kind: a[0] })] : bad('/ride super・/ride fort・/ride jet')) },
  sleep: { min: 1, usage: '/sleep', desc: '夜明けまで寝る（夕方〜夜だけ・どこでも）', build: () => [m('life', { sleep: true })] },
  power: { min: 1, usage: '/power on|off', desc: '家の発電所を入れる・切る（豪華な家）', build: (a) => (['on', 'off'].includes(a[0]) && a.length === 1 ? [m('life', { power: a[0] === 'on' })] : bad('/power on または /power off')) },
  dogs: { min: 1, usage: '/dogs 番号 [番号]（0〜9・最大 2 匹 / 何も付けないと家に戻す）', desc: '犬をついてこさせる（豪華な家）', build: (a) => { const ids = a.map((x) => intIn(x, 0, 9)); return ids.length <= 2 && ids.every((n) => n !== null) ? [m('life', { dogs: ids })] : bad('/dogs 0〜9 を 2 匹まで'); } },
  yen: { min: 1, usage: '/yen 数（または /yen set 数）', desc: 'yen を無料で増やす（set でその額にする）', build: (a) => {
    if (a[0] === 'set') { const v = intIn(a[1], 0, 99999999999); return v === null || a.length !== 2 ? bad('/yen set 0〜99999999999') : [m('yen', { set: v })]; }
    const v = intIn(a[0], 1, 99999999999); return v === null || a.length !== 1 ? bad('/yen 1〜99999999999（または /yen set 数）') : [m('yen', { add: v })]; } },
  money: { min: 1, usage: '/money ドル|ユーロ|金|コイン 1〜1000000', desc: 'ほかの通貨を無料で増やす', build: (a) => { const w = String(a[0] || '').toLowerCase(), c = Object.hasOwn(CUR_WORDS, w) ? CUR_WORDS[w] : null, v = intIn(a[1], 1, 1000000); return !c || v === null || a.length !== 2 ? bad('/money ドル|ユーロ|金|コイン 1〜1000000') : [m('money', { cur: c, n: v })]; } },
  stock: { min: 3, usage: '/stock up|down|news|reset', desc: '株を動かす（上げる・下げる・ニュース・元に戻す）', build: (a) => (['up', 'down', 'news', 'reset'].includes(a[0]) && a.length === 1 ? [m('market', { op: a[0] })] : bad('/stock up / down / news / reset')) },
  bank: { min: 3, usage: '/bank 数 | debt 数 | day | men', desc: '銀行（預金をその額にする・借金を作る（0 で消す）・1 日進める・借金取りを呼ぶ）', build: (a) => {
    if (['day', 'men'].includes(a[0]) && a.length === 1) return [m('bank', { op: a[0] })]; const owe = a[0] === 'debt', v = intIn(a[owe ? 1 : 0], 0, 99999999999);
    return v === null || a.length !== (owe ? 2 : 1) ? bad('/bank 0〜99999999999（または debt 数・day・men）') : [m('bank', { op: owe ? 'owe' : 'set', n: v })]; } },
  ruin: { min: 3, usage: '/ruin all|1〜10 0〜3（または /ruin raid）', desc: '跡地の段階を変える（0 = 巣・1 = 避難所・2 = 住まい・3 = 町）・夜の襲撃を始める', build: (a) => {
    if (a[0] === 'raid' && a.length === 1) return [m('ruin', { op: 'raid' })]; const no = a[0] === 'all' ? 0 : intIn(a[0], 1, 10), stage = intIn(a[1], 0, 3); return no === null || stage === null || a.length !== 2 ? bad('/ruin all 3・/ruin 1 0・/ruin raid') : [m('ruin', { op: 'set', no, stage })]; } },
  ai: { min: 3, usage: '/ai 0〜5（または /ai data 数）', desc: 'AI の段階を決めて、街を未来の街にする（0 = 元の街）・データを増やす', build: (a) => {
    const d = a[0] === 'data', v = intIn(a[d ? 1 : 0], d ? 1 : 0, d ? 99999 : 5); return v === null || a.length !== (d ? 2 : 1) ? bad('/ai 0〜5（または /ai data 1〜99999）') : [m('brain', { op: d ? 'data' : 'set', n: v })]; } },
  world: { min: 2, usage: '/world jp | home', desc: '日本へ飛ぶ・第4セクターへ帰る（お金はいらない）', build: (a) => (['jp', 'home'].includes(a[0]) && a.length === 1 ? [m('world', { to: a[0] })] : bad('/world jp か /world home')) },
  time: { min: 2, usage: '/time 0.25〜3 | pause | resume', desc: '時間の流れ', build: (a) => {
    if (a[0] === 'pause') return [m('time', { paused: true })]; if (a[0] === 'resume') return [m('time', { paused: false })];
    const v = num(a[0]); return v !== null && v >= 0.25 && v <= 3 ? [m('time', { scale: v })] : bad('/time 0.25〜3 / pause / resume'); } },
};
// サーバーに届くコマンド（ほかの人に効く）。許可はサーバーが決める。min は「使えそうか」の目安だけ
const SERVER = {
  who: { min: 4, usage: '/who ID（または近くの人の名前）', desc: '相手の階級・BAN の状態を見る' },
  ban: { min: 4, usage: '/ban ID [spam|abuse|exploit|severe] [1|3|7|30|perm]', desc: '相手を BAN する（perm は Creator だけ）' },
  unban: { min: 9, usage: '/unban ID', desc: 'BAN を解除する（Creator だけ）' },
};
const INFO = {
  help: { min: 1, usage: '/help', desc: '使えるコマンドの一覧' },
  id: { min: 1, usage: '/id', desc: '自分の ID を見る' },
  near: { min: 1, usage: '/near', desc: '近くのプレイヤーの名前と ID' },
};
export const COMMANDS = { ...INFO, ...LOCAL, ...SERVER };

// 入力 1 行を { name, args } にする。「/」で始まらなければ null
export function parseLine(line) {
  const s = String(line || '').trim(); if (!s.startsWith('/') || s.length > 200) return null;
  const parts = s.slice(1).split(/\s+/).filter(Boolean); if (!parts.length) return null;
  return { name: parts[0].toLowerCase(), args: parts.slice(1) };
}
export const isKnown = (name) => Object.hasOwn(COMMANDS, name);
export function helpLines(tier) {
  const r = rankOf(tier);
  return Object.entries(COMMANDS).filter(([, c]) => r >= c.min).map(([k, c]) => `${c.usage}  …  ${c.desc}`);
}
// ban の引数を { target, reason, days } にする（順番は自由: 理由と期間は見分けて拾う）
export function parseBanArgs(args) {
  const target = args[0]; let reason, days;
  for (const x of args.slice(1)) {
    const v = x.toLowerCase();
    if (REASONS_OK.includes(v)) { if (reason) return { error: '理由は 1 つだけ' }; reason = v; }
    else if (DAYS_OK.includes(v)) { if (days !== undefined) return { error: '期間は 1 つだけ' }; days = v === 'perm' || v === 'auto' ? v : Number(v); }
    else return { error: `「${x}」は理由（spam・abuse・exploit・severe）でも期間（1・3・7・30・perm）でもありません` };
  }
  return target ? { target, ...(reason ? { reason } : {}), ...(days !== undefined ? { days } : {}) } : { error: '相手の ID を指定してください' };
}

// 1 行を実行して、結果の文を返す。ctx = { tier, exec(msg) → 文字, online(): オンラインの窓口 or null, near(): 近くの人の一覧 }
export async function runLine(line, ctx) {
  const p = parseLine(line); if (!p) return { ok: false, text: '「/」で始めてください（/help で一覧）' };
  if (!isKnown(p.name)) return { ok: false, text: `「/${p.name}」は知らないコマンドです（/help で一覧）` };
  const c = COMMANDS[p.name], r = rankOf(ctx.tier);
  if (r < c.min) return { ok: false, text: `「/${p.name}」は ${TIER_JA[Object.keys(TIER_JA)[c.min - 1]] || ''} 以上で使えます` };
  if (p.name === 'help') return { ok: true, text: helpLines(ctx.tier).join('\n') };
  if (p.name === 'near') { const l = ctx.near() || []; return { ok: true, text: l.length ? l.map((o) => `${o.name || '名無し'}（${String(o.id).slice(0, 8)}）`).join('\n') : '近くに誰もいません' }; }
  if (p.name === 'id') { const o = ctx.online && ctx.online(); if (!o) return { ok: false, text: 'オンラインにつながっていません' }; const x = await o.online.call('GET', '/api/me'); return x && x.ok ? { ok: true, text: `あなたの ID: ${x.id}` } : { ok: false, text: '取得できませんでした' }; }
  if (Object.hasOwn(LOCAL, p.name)) {
    const msgs = c.build(p.args); if (!Array.isArray(msgs)) return { ok: false, text: msgs.error };
    const outs = []; for (const one of msgs) { try { outs.push(ctx.exec(one)); } catch (e) { return { ok: false, text: (e && e.message) || '失敗しました' }; } }
    return { ok: true, text: outs.join(' / ') || '実行しました' };
  }
  // サーバー経由
  const o = ctx.online && ctx.online(); if (!o || !o.online) return { ok: false, text: 'オンラインにつながっていません' };
  let body;
  if (p.name === 'ban') { const b = parseBanArgs(p.args); if (b.error) return { ok: false, text: `${b.error}\n使い方: ${c.usage}` }; body = { cmd: 'ban', ...b }; }
  else { if (p.args.length !== 1) return { ok: false, text: `使い方: ${c.usage}` }; body = { cmd: p.name, target: p.args[0] }; }
  const x = await o.online.call('POST', '/api/cmd', body);
  if (x && x.ok) return { ok: true, text: x.info ? `${x.info.name}（${x.info.id.slice(0, 8)}）階級: ${x.info.tierName} / ${x.info.banned ? 'BAN 中' : 'BAN なし'}` : x.message || '実行しました' };
  return { ok: false, text: (x && x.message) || (x && x.offline ? 'オンラインにつながっていません' : '失敗しました') };
}
