// ライブ設定とイベントの純ロジック。管理サイト・公開 API・ゲームが同じ範囲と規則を使う
import { clean, bad, ok, asInt, isId } from './text.js';

export const LIVE_DEFAULT = { enemy: 1, drop: 1, exp: 1, screws: 1 };
// [最小, 最大]。範囲の外は丸める（壊れたゲームバランスを防ぐ）
export const LIVE_RANGE = { enemy: [0.5, 3], drop: [0.5, 5], exp: [0.5, 5], screws: [0.5, 5] };
export const LIVE_LABELS = { enemy: '敵の強さ', drop: 'ドロップ率', exp: '経験値', screws: 'ネジ' };
export const EVENT_MAX_HOURS = 24 * 14;

// イベントの種類。mul=倍率、lynelRush=ライネルがすぐ再出現する
export const EVENT_KINDS = {
  screws2: { title: 'ネジ 2 倍', mul: { screws: 2 } },
  exp2: { title: '経験値 2 倍', mul: { exp: 2 } },
  drop2: { title: 'ドロップ率 2 倍', mul: { drop: 2 } },
  hard: { title: '敵が強化される夜', mul: { enemy: 1.5, exp: 1.5, screws: 1.5 } },
  lynel: { title: 'ライネル連戦（すぐ再出現）', lynelRush: true, mul: { screws: 1.5 } },
};

const r2 = (n) => Math.round(n * 100) / 100;
const clamp = (k, v) => r2(Math.min(LIVE_RANGE[k][1], Math.max(LIVE_RANGE[k][0], v)));

export function normalizeConfig(raw) {
  const out = { ...LIVE_DEFAULT };
  if (!raw || typeof raw !== 'object') return out;
  for (const k of Object.keys(LIVE_DEFAULT)) {
    const n = Number(raw[k]);
    if (raw[k] !== undefined && raw[k] !== null && raw[k] !== '' && Number.isFinite(n)) out[k] = clamp(k, n);
  }
  return out;
}

// 管理サイトから来たイベントの作成依頼を検証して、保存できる形にする
export function validateEvent(b, now) {
  const def = EVENT_KINDS[b && b.kind];
  if (!def) return bad('bad_kind');
  const hours = asInt(b.hours, 1, EVENT_MAX_HOURS);
  if (hours === null) return bad('bad_hours');
  let target = null;
  if (b.target !== undefined && b.target !== null && b.target !== '' && b.target !== 'all') {
    if (!isId(b.target)) return bad('bad_target');
    target = b.target;
  }
  const title = clean(b.title, 40) || def.title;
  return ok({ kind: b.kind, title, starts_at: now, ends_at: now + hours * 3600_000, target_player: target });
}

export const eventActive = (ev, now, playerId) =>
  ev.starts_at <= now && now < ev.ends_at && (!ev.target_player || ev.target_player === playerId);

// 設定 × 有効なイベント → ゲームに渡す最終値
export function effectiveLive(config, events, now, playerId) {
  const mul = normalizeConfig(config);
  const active = (events || []).filter((e) => EVENT_KINDS[e.kind] && eventActive(e, now, playerId));
  let lynelRush = false;
  for (const e of active) {
    const d = EVENT_KINDS[e.kind];
    for (const [k, v] of Object.entries(d.mul || {})) mul[k] = clamp(k, mul[k] * v);
    if (d.lynelRush) lynelRush = true;
  }
  return {
    mul, lynelRush,
    events: active.map((e) => ({ id: e.id, kind: e.kind, title: e.title, ends_at: e.ends_at })),
  };
}
