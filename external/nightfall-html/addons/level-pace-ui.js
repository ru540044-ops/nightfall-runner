// レベルの進み方の見た目: 「強化 ×N」ボタン・経験値バーの「あと少し」・上がったときの縁の光。
// タッチ優先: ボタンは 44px 以上・動きは opacity / transform だけ・ゲームの操作（視点・攻撃）に伝えない。
const CSS = `
#nrPerkBtn{position:fixed;left:calc(50% + 40px);bottom:calc(env(safe-area-inset-bottom,0px) + 4px);min-width:44px;min-height:44px;padding:0 12px;border:1px solid #ffd24acc;border-radius:6px;background:#2a2108e6;color:#ffd24a;font:700 12px/1 system-ui,sans-serif;letter-spacing:.08em;z-index:60;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;display:none}
#nrPerkBtn.on{display:block;animation:nrPk 1.6s ease-in-out infinite}
@keyframes nrPk{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
body.driving #nrPerkBtn,body.building #nrPerkBtn{display:none}
#level.nrNear i{animation:nrNear 1.1s ease-in-out infinite}
#level.nrFull i{animation-duration:.5s}
@keyframes nrNear{0%,100%{opacity:1}50%{opacity:.4}}
#nrLvLeft{position:absolute;left:0;right:0;top:100%;margin-top:14px;text-align:center;font:700 11px Rajdhani,sans-serif;color:#ffe27a;text-shadow:0 1px 4px #000;white-space:nowrap;display:none}
#level.nrShow #nrLvLeft{display:block}
#nrLvFx{position:fixed;inset:0;pointer-events:none;z-index:55;opacity:0;background:radial-gradient(ellipse at center,transparent 52%,#ffd24a99 100%)}
#nrLvFx.on{animation:nrFx 1.1s ease-out}
#nrLvFx.flash{background:radial-gradient(ellipse at center,transparent 52%,#7be8ffaa 100%)}
@keyframes nrFx{0%{opacity:0}18%{opacity:1}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){#nrPerkBtn.on,#level.nrNear i{animation:none}#nrLvFx.on{animation-duration:.01s}}`;

export function createPaceUi({ doc, onOpen }) {
  const st = doc.createElement('style'); st.textContent = CSS; doc.head.append(st);
  const btn = doc.createElement('button'); btn.id = 'nrPerkBtn'; btn.type = 'button';
  const fx = doc.createElement('div'); fx.id = 'nrLvFx'; fx.setAttribute('aria-hidden', 'true');
  doc.body.append(btn, fx);
  const stop = (e) => e.stopPropagation();   // ゲームの操作（視点・攻撃）に伝えない
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown']) btn.addEventListener(ev, stop);
  btn.addEventListener('click', (e) => { e.stopPropagation(); onOpen(); });
  let left = null;
  const lvEl = () => doc.getElementById('level');
  return {
    btn, fx,
    setBadge(n) { const on = n > 0; btn.classList.toggle('on', on); if (on) { btn.textContent = `強化 ×${n}`; btn.setAttribute('aria-label', `強化を選ぶ（${n} 個）`); } },
    setNear(s) {
      const el = lvEl(); if (!el) return;
      if (!left) { left = doc.createElement('span'); left.id = 'nrLvLeft'; el.append(left); }
      el.classList.toggle('nrNear', s.near); el.classList.toggle('nrFull', s.held); el.classList.toggle('nrShow', s.show || s.held);
      left.textContent = s.held ? '満タン！' : `あと ${s.left}`;
    },
    play(kind) { fx.classList.remove('on', 'flash'); void fx.offsetWidth; if (kind === 'flash') fx.classList.add('flash'); fx.classList.add('on'); },
    dispose() { st.remove(); btn.remove(); fx.remove(); if (left) left.remove(); },
  };
}
