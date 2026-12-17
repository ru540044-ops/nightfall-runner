// 「元に戻す」: 直後 ttl の間だけ取り消せる。1 度に 1 件（新しい操作が来たら前のは確定する）
export function createUndo({ ttlMs = 10000, setT = setTimeout, clearT = clearTimeout, onShow = () => {}, onHide = () => {} } = {}) {
  let cur = null, timer = null;
  const finish = (run) => { clearT(timer); const c = cur; cur = null; onHide(); if (c && run) return c.commit && c.commit(); };
  return {
    // label: 画面に出す文言 / undo: 取り消し処理 / commit: 時間切れで確定する処理（遅延実行したい操作用）
    push({ label, undo, commit }) {
      if (cur) finish(true);
      cur = { label, undo, commit }; onShow(label);
      timer = setT(() => finish(true), ttlMs);
    },
    async undo() { if (!cur) return false; const c = cur; clearT(timer); cur = null; onHide(); await c.undo(); return true; },
    flush() { return finish(true); },
    active: () => !!cur,
  };
}
