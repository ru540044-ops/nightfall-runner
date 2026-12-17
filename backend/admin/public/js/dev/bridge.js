// 管理サイト → 埋め込みゲームの通信。送り先の URL と、受け取る相手（iframe の中身）を厳密に確かめる
export const DEFAULT_GAME = 'https://nightfall-runner.ru540044.workers.dev/NIGHTFALL-RUNNER.html?dev=0';
export const originOf = (url) => { try { const u = new URL(url); return u.protocol === 'https:' || /^(127\.0\.0\.1|localhost)$/.test(u.hostname) ? u.origin : ''; } catch { return ''; } };

export function createBridge({ frame, gameUrl, on = {}, win = window, timeoutMs = 6000 }) {
  const origin = originOf(gameUrl); let seq = 0; const waiting = new Map(); let connected = false;
  const post = (m) => { try { frame.contentWindow.postMessage(m, origin); return true; } catch { return false; } };
  function onMessage(ev) {
    if (!origin || ev.origin !== origin || ev.source !== frame.contentWindow || !ev.data || typeof ev.data.nr !== 'string') return;
    const m = ev.data;
    if (m.nr === 'admin-ack') { const w = waiting.get(m.id); if (w) { clearTimeout(w.t); waiting.delete(m.id); w.resolve(m); } return; }
    if (m.nr === 'admin-hello') { connected = true; on.hello && on.hello(m); } else if (m.nr === 'admin-state') { connected = true; on.state && on.state(m); } else if (m.nr === 'admin-log') on.log && on.log(m);
  }
  win.addEventListener('message', onMessage);
  return {
    origin, get connected() { return connected; },
    send(cmd) { // 返事（ack）を待つ。待っても来なければ失敗として返す
      const id = `a${++seq}`;
      return new Promise((resolve) => {
        const t = setTimeout(() => { waiting.delete(id); resolve({ ok: false, msg: 'ゲームから返事がありません（URL か、ゲームの読み込みを確認）' }); }, timeoutMs);
        waiting.set(id, { resolve, t });
        if (!post({ nr: 'admin', id, ...cmd })) { clearTimeout(t); waiting.delete(id); resolve({ ok: false, msg: '送れませんでした' }); }
      });
    },
    dispose() { win.removeEventListener('message', onMessage); for (const w of waiting.values()) clearTimeout(w.t); waiting.clear(); },
  };
}
