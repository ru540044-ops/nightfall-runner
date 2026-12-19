// ゲーム内コマンドセンターの機能表（描画・ゲームに依存しない）。階級が上がるほど使える機能が増える（上の階級は下の機能をすべて使える）。
// 効くのは自分のゲームだけ。サーバーの判定（対戦・称号・報酬）には触れない。
import { m, cheat } from './cmd-build.js';
import { TIME_FEATURES, BODY_FEATURES, BAG_FEATURES } from './cmd-feat-life.js';
import { ARMS_FEATURES } from './cmd-feat-arms.js';
import { FOE_FEATURES, MOVE_FEATURES, TUNE_FEATURES, LOOK_FEATURES } from './cmd-feat-world.js';
export const TIER_ORDER = ['petit', 'normal', 'full', 'head', 'admin', 'super', 'grand', 'over', 'creator'];
export const TIER_JA = { petit: 'プチ管理者', normal: '普通管理者', full: '完全管理者', head: 'ヘッドadmin', admin: 'admin', super: 'スーパー', grand: 'グランド', over: 'オーバー', creator: 'Creator' };
export const rankOf = (tier) => TIER_ORDER.indexOf(tier) + 1;   // 0 = 階級なし
export const GROUPS = ['移動', '時刻', '体力', '敵', '持ち物', '武器', '調整', '見た目', '特別'];
const BASE = [
  { id: 'warp-start', min: 1, group: '移動', label: 'スタート地点へ', msg: m('warp', { to: 'start' }) },
  { id: 'hour-9', min: 1, group: '時刻', label: '朝', msg: cheat('hour', 9) },
  { id: 'hour-12', min: 1, group: '時刻', label: '昼', msg: cheat('hour', 12) },
  { id: 'hour-17', min: 1, group: '時刻', label: '夕方', msg: cheat('hour', 17) },
  { id: 'hour-23', min: 1, group: '時刻', label: '夜', msg: cheat('hour', 23) },
  { id: 'hour-auto', min: 1, group: '時刻', label: '時刻を自動に戻す', msg: cheat('hour', -1) },
  { id: 'deep-in', min: 2, group: '移動', label: '地下へ降りる', msg: m('deep', { on: true }) },
  { id: 'deep-layer1', min: 2, group: '移動', label: '地下 第 1 層へ降りる', msg: m('deep', { on: true, layer: 1 }) },
  { id: 'deep-layer2', min: 3, group: '移動', label: '地下 第 2 層（深層）へ降りる', msg: m('deep', { on: true, layer: 2 }) },
  { id: 'deep-out', min: 2, group: '移動', label: '地上へ戻る', msg: m('deep', { on: false }) },
  { id: 'heal', min: 3, group: '体力', label: '全回復（HP・スタミナ）', msg: cheat('heal') },
  { id: 'clear', min: 3, group: '敵', label: '敵を全部消す', msg: m('clear') },
  { id: 'freeze', min: 4, group: '敵', label: '敵の動きを止める', msg: m('ai', { frozen: true }) },
  { id: 'thaw', min: 4, group: '敵', label: '敵の動きを戻す', msg: m('ai', { frozen: false }) },
  { id: 'screws', min: 5, group: '持ち物', label: 'ネジ +1000', msg: cheat('screws', 1000) },
  { id: 'god-on', min: 7, group: '体力', label: '無敵 ON', msg: cheat('god', true) },
  { id: 'god-off', min: 7, group: '体力', label: '無敵 OFF', msg: cheat('god', false) },
  { id: 'dev', min: 9, group: '特別', label: '開発ツールを開く', special: 'dev' },
];
// 最初の 18 個 + 追加の 100 個（時刻 13・体力 18・持ち物 8・武器 24・敵 12・移動 7・調整 14・見た目 4）
export const FEATURES = [...BASE, ...TIME_FEATURES, ...BODY_FEATURES, ...BAG_FEATURES, ...ARMS_FEATURES, ...FOE_FEATURES, ...MOVE_FEATURES, ...TUNE_FEATURES, ...LOOK_FEATURES];
const KIND_JA = { walker: 'バイター', biter: 'バイター', runner: 'ランナー', hunter: 'ハンター', night: 'ナイトハンター', howler: 'ハウラー', bomber: '自爆ゾンビ', brute: '大型', spitter: '吐く敵' };
// 敵の出現（admin 以上）。種類はゲームから受け取る
export const spawnFeatures = (types) => (Array.isArray(types) ? types : []).filter((k) => /^[a-zA-Z0-9_-]{1,32}$/.test(k)).slice(0, 8)
  .map((k) => ({ id: `spawn-${k}`, min: 5, group: '敵', label: `${KIND_JA[k] || k} を 3 体出す`, msg: m('spawn', { kind: k, n: 3 }) }));
export const unlocked = (tier, f) => rankOf(tier) >= f.min;
export const featuresFor = (tier, extra = []) => [...FEATURES, ...extra].filter((f) => unlocked(tier, f));
export const byGroup = (list) => GROUPS.map((g) => ({ group: g, items: list.filter((f) => f.group === g) })).filter((g) => g.items.length);
// 次の階級で増える機能の数（パネルの案内用）
export const nextUnlock = (tier, extra = []) => { const r = rankOf(tier); if (r < 1 || r >= TIER_ORDER.length) return null; const n = [...FEATURES, ...extra].filter((f) => f.min === r + 1).length; return n ? { tier: TIER_ORDER[r], count: n } : null; };
// 履歴: 新しい順に 20 件
export function pushHist(list, text, now = new Date()) {
  const t = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}  ${text}`;
  return [t, ...list].slice(0, 20);
}
