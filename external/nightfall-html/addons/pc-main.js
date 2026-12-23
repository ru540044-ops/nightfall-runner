// パソコンの配線: 持ち替えの最後に「ノートパソコン」を足す・攻撃ボタンで画面を開く・持っている間は攻撃しない・メール。
import { createMail } from './mail-core.js';
import { createPc } from './pc-app.js';

export function createPcSystem({ G, home, bank, money, ruin, ai, doc, storage, laptop = () => null, clock = () => '' }) {
  const mail = createMail({ storage }); let held = false, view = null, acc = 1, relock = false, at = 0;
  const pc = createPc({ G, home, bank, money, mail, ruin, ai, doc, onClose() { if (relock) { relock = false; try { const r = doc.querySelector('canvas').requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch { /* 無視 */ } } } });
  const refresh = () => { if (view) view.paint(pc.lines(), clock()); };
  const api = {
    mail, app: pc, get held() { return held; }, get unread() { return mail.unread; }, get isOpen() { return pc.isOpen; },
    /** 手に持つ・しまう。武器を選んだ・拾って持ち替えた時は、しまう */
    hold(v) { v = !!v; if (v === held) return held; held = v; if (v) { acc = 1; G.sound(520, 780, 0.12, 0.06); } return held; },
    /** 攻撃ボタン。持っていれば画面を開いて true（攻撃はしない） */
    use() { if (!held) return false; if (!pc.isOpen && !G.driving) api.open(); return true; },
    open(app) { relock = !!doc.pointerLockElement; pc.open(app); if (relock) doc.exitPointerLock(); G.sound(660, 990, 0.1, 0.05); }, close() { pc.close(); },
    /** 毎コマ。show = 手元を見せてよい時 */
    draw(camera, show, stride) {
      const now = performance.now(), dt = Math.min(0.1, (now - at) / 1000); at = now; if (!held) { if (view && view.shown) view.draw(false, 0, 0); return; }
      if (!view && (view = laptop(camera))) refresh(); if (view) view.draw(show, stride, dt, view.gloves && view.gloves());
    },
    tick(dt) { if (!held) return; acc += dt; if (acc >= 1) { acc = 0; refresh(); } },
  };
  G.onReset(() => { held = false; }); return api;
}
