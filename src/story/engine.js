import { TYPES } from './objective-types.js';
import { CHOICES, computePerks, optionAvailability, resolveEnding } from './choices.js';
import { newState } from './save.js';

export const MAX_ACTIVE_SIDE = 3;

// 進行エンジン。bus 経由でゲームイベントを受け、章/目標/サイド依頼/ログ/選択/エンディングを管理する。DOM・three 非依存
export function createStoryEngine({ bus, chapters, sides, logs, locate = () => null, store = null, radioHas = () => true }) {
  let st = newState(), mainList = [], offs = [];
  const sideList = (id) => sides[id].objectives;
  // byFlag 目標: 実行時のフラグ値で中身を差し替える（章内の選択結果で目標が変わる場合に使う）
  const at = (list, i) => { const o = list[i]; if (!o || !o.byFlag) return o; const v = o.byFlag.values[st.flags[o.byFlag.flag]]; return v ? { ...o, ...v } : null; };
  const radio = (key) => key && bus.emit('story:radio', { key });
  const emit = (n, d) => bus.emit(n, d);
  const changed = () => { store?.save(st); bus.emit('story:changed'); };
  const perks = () => bus.emit('story:perks', computePerks(st, sides));
  const trackers = () => [['main', st.main, mainList], ...Object.keys(st.side.active).map((id) => [id, st.side.active[id], sideList(id)])];

  function activate(o, tr, quiet) {
    TYPES[o.type].onActivate?.(o, tr, st);
    if (!quiet) radio(o.radio?.start);
    if (o.spawn) bus.emit('story:spawn', { ...o.spawn, at: o.spawn.at || null, objective: o.id });
    if (o.type === 'choice') bus.emit('story:choice', { id: o.choice });
    bus.emit('story:objective', { id: o.id, text: o.text });
  }
  function settle(id, tr, list) {
    let guard = 0;
    while (tr.idx < list.length && at(list, tr.idx) && TYPES[at(list, tr.idx).type].done(at(list, tr.idx), tr, st) && guard++ < 30) {
      const o = at(list, tr.idx);
      radio(o.radio?.done);
      if (o.spawn) bus.emit('story:spawn', { kind: 'clear', objective: o.id });
      tr.idx++; tr.p = 0; delete tr.armed; delete tr.got;
      if (tr.idx < list.length) activate(at(list, tr.idx), tr);
    }
    if (tr.idx >= list.length) (id === 'main' ? completeChapter : () => completeSide(id))();
  }
  function settleAll() { for (const [id, tr, list] of trackers()) if (st.side.active[id] || id === 'main') settle(id, tr, list); checkOffers(); changed(); }

  function enterChapter(n, restore = false) {
    const def = chapters[n];
    st.chapter = n; if (!restore) { st.main = { idx: 0, p: 0 }; st.cp = null; }
    mainList = def.objectives(st.flags);
    bus.emit('story:chapter', { n, title: def.title, summary: def.summary, spawn: def.spawn, mods: def.mods || {}, restore });
    if (!restore) radio(def.radio?.enter);
    if (at(mainList, st.main.idx)) activate(at(mainList, st.main.idx), st.main, restore);
    settleAll();
  }
  function completeChapter() {
    const def = chapters[st.chapter];
    radio(def.radio?.exit);
    const next = def.next ? def.next(st) : null;
    if (next && chapters[next]) { bus.emit('story:chapterDone', { n: st.chapter }); enterChapter(next); }
    else {
      st.ended = resolveEnding(st) || 'eternal_night'; st.main = { idx: mainList.length, p: 0 };
      changed(); bus.emit('story:ending', { id: st.ended });
    }
  }
  function completeSide(id) {
    const def = sides[id], r = def.reward || {};
    delete st.side.active[id]; st.side.done[id] = true;
    if (r.log) unlockLog(r.log);
    bus.emit('story:sideDone', { id, title: def.title, hp: r.hp || 0, bio: r.bio || 0, perk: !!r.perk });
    radio(r.radio || def.radio?.done);
    if (r.perk) perks();
  }
  function checkOffers() {
    const now = Object.values(sides).filter((s) => !st.side.done[s.id] && !st.side.active[s.id] && s.unlock(st));
    for (const s of now) if (!st.side.seen[s.id]) { st.side.seen[s.id] = true; bus.emit('story:sideOffer', { id: s.id, title: s.title }); }
    offs = now;
  }
  function unlockLog(id) {
    if (!logs[id] || st.logs[id]) return false;
    st.logs[id] = true; bus.emit('story:log', { id, ...logs[id] }); return true;
  }
  const wantsInteract = (id) => trackers().some(([, tr, list]) => { const o = at(list, tr.idx); return o && ((o.type === 'interact' && o.target === id) || (o.type === 'collectSet' && o.items.includes(id))); });

  function handle(name, d = {}) {
    if (st.ended) return;
    if (name === 'phase') st.phase = d.phase;
    if (name === 'pickup') { st.counters.batteries++; if (d.index !== undefined) st.used['bat' + d.index] = true; }
    if (name === 'enemy:killed') st.counters.kills++;
    if (name === 'log:found') unlockLog(d.id);
    let relevant = true;
    if (name === 'interact') {
      relevant = wantsInteract(d.id);
      if (d.kind === 'uv' && !st.used[d.id]) { st.used[d.id] = true; st.counters.gens++; bus.emit('story:uv', { id: d.id, gens: st.counters.gens }); }
      if (d.kind === 'supply' || d.kind === 'device') st.used[d.id] = true;
      if (d.kind === 'supply') st.counters.supplies++;
    }
    for (const [, tr, list] of trackers()) { const o = at(list, tr.idx); if (o) TYPES[o.type].onEvent?.(o, tr, name, d, st); }
    if (name === 'interact' && d.kind === 'talk' && !relevant) radio('talk.' + d.id);
    settleAll();
  }
  const subs = ['pickup', 'enemy:killed', 'safe:enter', 'phase', 'interact', 'log:found'].map((n) => bus.on(n, (d) => handle(n, d)));
  subs.push(bus.on('story:choose', ({ id, option }) => api.choose(id, option)));
  subs.push(bus.on('story:accept', ({ id }) => api.acceptSide(id)));

  const api = {
    get state() { return st; },
    begin({ fresh = false } = {}) {
      let restored = false;
      if (fresh) store?.clear(); else { const s = store?.load(); if (s) { st = s; restored = true; } }
      if (!restored) st = newState();
      st.phase = 'day'; // 起動時は常に昼（保存されない一時値）
      perks();
      enterChapter(st.chapter, restored);
      return { restored, spawn: (restored && st.cp) || chapters[st.chapter].spawn };
    },
    update(dt, ctx) {
      if (st.ended) return;
      for (const [id, tr, list] of trackers()) {
        const o = at(list, tr.idx); if (!o) continue;
        const t = TYPES[o.type]; if (!t.onTick) continue;
        const before = tr.p; t.onTick(o, tr, dt, ctx, st, locate, emit);
        if (t.done(o, tr, st) || (o.type !== 'holdZone' && tr.p !== before)) { settleAll(); break; }
      }
    },
    choose(id, option) {
      const o = at(mainList, st.main.idx);
      if (st.ended || !o || o.type !== 'choice' || o.choice !== id) return false;
      if (optionAvailability(id, option, st) !== true) return false;
      Object.assign(st.flags, CHOICES[id].options.find((x) => x.id === option).set);
      perks(); radio(`choice.${id}.${option}`);
      st.main.p = 1; bus.emit('story:chosen', { id, option });
      settleAll(); return true;
    },
    acceptSide(id) {
      const s = sides[id];
      if (st.ended || !s || st.side.active[id] || st.side.done[id] || !s.unlock(st) || Object.keys(st.side.active).length >= MAX_ACTIVE_SIDE) return false;
      st.side.active[id] = { idx: 0, p: 0 };
      activate(at(sideList(id), 0), st.side.active[id], true); radio(radioHas(`side.${id}.accept`) ? `side.${id}.accept` : 'side.accept');
      settleAll(); return true;
    },
    // チェックポイント保存（章の途中再開位置）。ゲーム側が安全な場所で呼ぶ
    setCheckpoint(pos) { if (st.ended || !Array.isArray(pos)) return; st.cp = pos.map((v) => Math.round(v * 100) / 100); changed(); bus.emit('story:checkpoint', {}); },
    isUsed: (id) => !!st.used[id],
    perks: () => computePerks(st, sides),
    targets() {
      const out = [];
      for (const [id, tr, list] of trackers()) {
        const o = at(list, tr.idx); const t = o && TYPES[o.type].target?.(o, tr);
        if (t) out.push({ id: t, kind: id === 'main' ? 'main' : 'side', owner: id });
      }
      return out;
    },
    snapshot() {
      const def = chapters[st.chapter], o = at(mainList, st.main.idx), row = (tr, list) => {
        const c = at(list, tr.idx); return c ? { text: c.text, progress: TYPES[c.type].label?.(c, tr, st) || '', choice: c.type === 'choice' ? c.choice : null } : null;
      };
      return {
        ended: st.ended, flags: { ...st.flags }, counters: { ...st.counters }, perks: computePerks(st, sides),
        chapter: { n: st.chapter, total: Object.keys(chapters).length, title: def.title, summary: def.summary },
        objective: o ? row(st.main, mainList) : null,
        objectiveIndex: st.main.idx, objectiveTotal: mainList.length,
        sideActive: Object.keys(st.side.active).map((id) => ({ id, title: sides[id].title, giver: sides[id].giver, ...row(st.side.active[id], sideList(id)) })),
        sideOffers: offs.map((s) => ({ id: s.id, title: s.title, giver: s.giver, desc: s.desc, full: Object.keys(st.side.active).length >= MAX_ACTIVE_SIDE })),
        sideDone: Object.keys(st.side.done).map((id) => ({ id, title: sides[id].title })),
        logs: Object.keys(logs).map((id) => ({ id, cat: logs[id].cat, title: logs[id].title, text: logs[id].text, found: !!st.logs[id] })),
      };
    },
    dispose() { subs.forEach((u) => u()); },
  };
  return api;
}
