// 目標タイプ定義（純ロジック）。tr = 目標ごとの進行 { p: 進捗, armed?: bool }
// hooks: onActivate(o,tr,st) / onEvent(o,tr,name,data,st) / onTick(o,tr,dt,ctx,st,locate) / done / label / target
const near = (pos, t, r) => !!t && Math.hypot(pos[0] - t[0], pos[2] - t[2]) <= r && Math.abs(pos[1] - t[1]) < 4;

export const TYPES = {
  // 累計カウンタ（batteries / gens / supplies / kills など）が value 以上
  counter: {
    done: (o, tr, st) => (st.counters[o.counter] || 0) >= o.value,
    label: (o, tr, st) => `${Math.min(st.counters[o.counter] || 0, o.value)}/${o.value}`,
  },
  // 撃破（章/依頼の開始から数える）。enemy: 'any' | 'biter' | 'runner' | 'hunter' | 'howler'
  kill: {
    onEvent: (o, tr, name, d) => { if (name === 'enemy:killed' && (o.enemy === 'any' || o.enemy === d.type)) tr.p++; },
    done: (o, tr) => tr.p >= o.count,
    label: (o, tr) => `${Math.min(tr.p, o.count)}/${o.count}`,
  },
  // UV ゾーンに入る。zone: 'any' | ゾーン番号
  reachZone: {
    onEvent: (o, tr, name, d) => { if (name === 'safe:enter' && (o.zone === 'any' || d.zone === o.zone)) tr.p = 1; },
    done: (o, tr) => tr.p >= 1,
    target: (o) => (o.zone === 'any' ? null : `zone:${o.zone}`),
  },
  // 夜を 1 回越える（目標の有効化後に夜→朝を迎える）
  surviveNight: {
    onActivate: (o, tr, st) => { tr.armed = st.phase === 'night'; },
    onEvent: (o, tr, name, d) => { if (name !== 'phase') return; if (d.phase === 'night') tr.armed = true; else if (tr.armed) tr.p = 1; },
    done: (o, tr) => tr.p >= 1,
  },
  // 指定 UV ゾーン内に seconds 秒いる
  holdZone: {
    onTick: (o, tr, dt, ctx) => { if (ctx.zone === o.zone) tr.p += dt; },
    done: (o, tr) => tr.p >= o.seconds,
    label: (o, tr) => `${Math.min(Math.floor(tr.p), o.seconds)}/${o.seconds}s`,
    target: (o) => `zone:${o.zone}`,
  },
  // 地点（story-layout の point id）へ到達
  reachPoint: {
    onTick: (o, tr, dt, ctx, st, locate) => { if (near(ctx.pos, locate(o.point), o.r || 4)) tr.p = 1; },
    done: (o, tr) => tr.p >= 1,
    target: (o) => o.point,
  },
  // 発電機・NPC・補給箱などを操作（interactables の id）
  interact: {
    onEvent: (o, tr, name, d) => { if (name === 'interact' && d.id === o.target) tr.p = 1; },
    done: (o, tr) => tr.p >= 1,
    target: (o) => o.target,
  },
  // 複数の対象を順不同で全部操作（補給箱など）。items: interact id の配列
  collectSet: {
    onEvent: (o, tr, name, d) => { if (name === 'interact' && o.items.includes(d.id)) { tr.got ||= {}; if (!tr.got[d.id]) { tr.got[d.id] = true; tr.p++; } } },
    done: (o, tr) => tr.p >= o.items.length,
    label: (o, tr) => `${tr.p}/${o.items.length}`,
    target: (o, tr) => o.items.find((i) => !(tr.got && tr.got[i])) || null,
  },
  // 環境ログを見つける
  findLog: {
    onEvent: (o, tr, name, d) => { if (name === 'log:found' && d.id === o.log) tr.p = 1; },
    done: (o, tr, st) => tr.p >= 1 || !!st.logs[o.log],
    target: (o) => `log:${o.log}`,
  },
  // 任意の bus イベントを 1 回待つ
  event: {
    onEvent: (o, tr, name) => { if (name === o.event) tr.p = 1; },
    done: (o, tr) => tr.p >= 1,
  },
  // 選択ダイアログ（choices.js の id）。engine.choose() で完了
  choice: {
    done: (o, tr) => tr.p >= 1,
    target: () => null,
  },
};
export const EVENT_NAMES = ['enemy:killed', 'safe:enter', 'phase', 'interact', 'log:found'];
export const typeOf = (o) => TYPES[o.type];
