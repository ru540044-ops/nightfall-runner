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
  // 防衛戦: point の周り(r 以内)で waves を順に迎撃。各波は counts 分の撃破で終了。needNight なら夜になるまで始まらない
  defend: {
    onActivate: (o, tr) => { tr.w = 0; tr.k = 0; tr.spawned = false; tr.t = o.delay ?? 4; },
    onEvent: (o, tr, name) => { if (name === 'enemy:killed' && tr.spawned) tr.k++; },
    onTick: (o, tr, dt, ctx, st, locate, emit) => {
      if (tr.w >= o.waves.length) return;
      if (o.needNight && !ctx.night) { if (tr.spawned) { tr.spawned = false; tr.t = 3; } return; } // 朝になったら波をやり直す
      if (!near(ctx.pos, locate(o.point), o.r || 30)) return;
      if (!tr.spawned) {
        tr.t -= dt; if (tr.t > 0) return;
        const w = o.waves[tr.w]; tr.spawned = true; tr.k = 0;
        emit('story:spawn', { kind: 'wave', center: locate(o.point), ...w }); if (o.radio?.wave) emit('story:radio', { key: `${o.radio.wave}.${tr.w}` });
      } else if (tr.k >= (o.waves[tr.w].biter || 0) + (o.waves[tr.w].runner || 0) + (o.waves[tr.w].hunter || 0)) { tr.w++; tr.p = tr.w; tr.spawned = false; tr.t = o.gap ?? 5; }
    },
    done: (o, tr) => tr.w >= o.waves.length,
    label: (o, tr) => `WAVE ${Math.min(tr.w + 1, o.waves.length)}/${o.waves.length}`,
    target: (o) => o.point,
  },
  // ボス撃破（出現は目標の spawn: { kind:'boss', at:[x,y,z] } を engine が bus に流す）
  boss: {
    onEvent: (o, tr, name, d) => { if (name === 'enemy:killed' && d.type === 'boss') tr.p = 1; },
    done: (o, tr) => tr.p >= 1,
    target: (o) => o.point || null,
  },
  // 護衛: spawn: { kind:'escort', route } の NPC を終点まで届ける。到着は escort システムが ctx.escort.arrived で伝える
  escort: {
    onTick: (o, tr, dt, ctx) => { tr.label = ctx.escort?.label || ''; if (ctx.escort?.arrived) tr.p = 1; },
    done: (o, tr) => tr.p >= 1,
    label: (o, tr) => tr.label || '',
    target: (o) => o.point || null,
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
