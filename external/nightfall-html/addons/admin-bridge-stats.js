// ゲームの状態の送信（4 回/秒）と、出来事ログ。管理サイトが開いている間だけ動く。
export function createStats({ G, X, tune, win, send, now = () => performance.now() }) {
  let acc = 0, last = null, load = { calls: 0, tris: 0 }, pending = false; const frames = []; let worstAt = 0, worst = 0;
  const log = (level, text) => send({ nr: 'admin-log', t: Date.now(), level, text });
  const alive = () => (X.agents() || []).filter((a) => !a.dead && !a.gone).length;
  const snap = (extra = {}) => {
    const p = G.player.p, d = G.gear.data();
    const ms = frames.length ? frames.reduce((s, v) => s + v, 0) / frames.length : 0;
    const t = now(); if (t - worstAt > 10000) { worst = 0; worstAt = t; }
    const pm = win.performance && win.performance.memory;
    return { nr: 'admin-state', fps: ms ? Math.round(1000 / ms) : 0, ms: +ms.toFixed(1), worst: +worst.toFixed(1), calls: load.calls, tris: load.tris,
      heap: pm ? Math.round(pm.usedJSHeapSize / 1048576) : null, pos: { x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1) },
      hp: Math.round(G.hp), maxHp: G.maxHp, hpb: win.__nrHpBonus | 0, lv: G.level.lv, screws: d.scrap | 0, weapons: d.weapons.length, enemies: alive(), hour: tune.hour, deep: !!G.deep, ...extra };
  };
  function diff() {
    const d = G.gear.data(), cur = { lv: G.level.lv, hp: Math.round(G.hp), screws: d.scrap | 0, weapons: d.weapons.length, alive: alive() };
    if (last) {
      if (cur.lv > last.lv) log('info', `Lv ${last.lv} → ${cur.lv}`);
      if (cur.hp < last.hp - 0.5) log('warn', `ダメージ ${last.hp - cur.hp}（HP ${cur.hp}）`);
      if (cur.screws !== last.screws) log('info', `ネジ ${cur.screws - last.screws > 0 ? '+' : ''}${cur.screws - last.screws}`);
      if (cur.weapons > last.weapons) log('info', `武器を ${cur.weapons - last.weapons} 個入手`);
      if (cur.alive < last.alive) log('info', `敵が ${last.alive - cur.alive} 体減った（残り ${cur.alive}）`);
    }
    last = cur;
  }
  const onErr = (e) => log('err', `エラー: ${(e && (e.message || e.reason && e.reason.message)) || '不明'}`);
  win.addEventListener('error', onErr); win.addEventListener('unhandledrejection', onErr);
  return {
    log, snap,
    tick(dt) { // 描画負荷: ゲームは毎フレームの頭で数え直すので、次のフレームの頭（ゲームの処理より前）に読む
      if (!pending) { pending = true; win.requestAnimationFrame(() => { pending = false; const r = X.renderer(); if (r && r.info) load = { calls: r.info.render.calls | 0, tris: r.info.render.triangles | 0 }; }); }
      // dt は秒。ゲーム内の速度変更の影響を受けない実時間を測るため、performance.now で計る
      const t = now(); if (this._t) { const f = t - this._t; frames.push(f); if (frames.length > 60) frames.shift(); if (f > worst) worst = f; } this._t = t;
      acc += dt; if (acc < 0.25) return; acc = 0; diff(); send(snap());
    },
    dispose() { win.removeEventListener('error', onErr); win.removeEventListener('unhandledrejection', onErr); },
  };
}
