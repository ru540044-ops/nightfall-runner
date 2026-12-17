// BAN 中はゲーム全体を止めて、全画面で理由と期限を表示する。期限が来たら自動で解除する
import { banActive } from './online-core.js';

const BAN_CSS = '#nr-ban{position:fixed;inset:0;z-index:2147483000;background:#0b0f14f2;color:#eaf1f8;display:flex;align-items:center;justify-content:center;padding:max(16px,env(safe-area-inset-top)) 16px;font:16px/1.6 system-ui,-apple-system,sans-serif;text-align:center;touch-action:none}#nr-ban[hidden]{display:none}#nr-ban div{max-width:420px}#nr-ban h2{margin:0 0 10px;font-size:22px;color:#ff8a80}#nr-ban p{margin:6px 0}#nr-ban small{color:#8da0b3}';
const pad = (n) => String(n).padStart(2, '0');
const fmt = (t) => { const d = new Date(t); return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };

export function createBanGuard({ doc, G, clock, onChange = () => {} }) {
  const style = doc.createElement('style'); style.textContent = BAN_CSS; doc.head.append(style);
  const box = doc.createElement('div'); box.id = 'nr-ban'; box.hidden = true; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true');
  const inner = doc.createElement('div'); box.append(inner); doc.body.append(box);
  let ban = null, active = false;
  const render = () => {
    inner.replaceChildren();
    const h = doc.createElement('h2'); h.textContent = 'アカウントが停止されています';
    const p1 = doc.createElement('p'); p1.textContent = ban.reason ? `理由: ${ban.reason}` : '運営により利用が停止されています。';
    const p2 = doc.createElement('p'); p2.textContent = ban.until === null || ban.until === undefined ? '停止期間: 無期限' : `停止期間: ${fmt(ban.until)} まで`;
    const s = doc.createElement('small'); s.textContent = '心当たりがない場合は、期限をお待ちください。期限が過ぎると自動で遊べるようになります。';
    inner.append(h, p1, p2, s);
  };
  function set(next) {
    ban = next || null;
    const now = banActive(ban, clock.now());
    if (now) render();
    if (now !== active) { active = now; box.hidden = !now; onChange(now); }
  }
  G.onPause(() => active);                           // BAN 中はゲームの進行を止める
  const tick = () => { if (ban) set(ban); };         // 期限が来たら自動で解除
  const t = setInterval(tick, 5000);
  return { set, isBanned: () => active, stop: () => clearInterval(t) };
}
