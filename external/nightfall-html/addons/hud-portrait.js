// 縦に持ったスマホの画面: ボタンどうしが重ならないように置き直す。横画面と iPad には何もしない（CSS の条件で分ける）。
//  上から: 体力 → 持ち物の段 → 目標と依頼の帯 → 宝箱と DEV。下から: 1 列のボタン（📱 CMD 記録 💬 強化）→ その上に移動と攻撃のボタン。
//  持ち物の段は武器の名前の長さで行の数が変わるので、高さを測って（ResizeObserver）下の物をずらす。
const ENV = 'env(safe-area-inset-bottom,0px)', ROW = 'calc(var(--top) + 112px + var(--nr-tools,95px))';
const SIDE = 'calc(var(--top) + 112px + max(95px, var(--nr-tools,95px)))';   // 丸い地図より下
export const PORTRAIT_CSS = `@media(orientation:portrait) and (max-width:600px){
:root{--bottom:calc(${ENV} + 52px)!important}
#missions{top:${ROW}!important}
#nrquest{top:${SIDE}!important;left:calc(var(--left) + 176px)!important;max-width:calc(100vw - var(--left) - var(--right) - 176px)!important;max-height:42px;white-space:normal!important;transform:none!important}
#boss{top:calc(${SIDE} + 54px)!important;left:var(--left)!important;translate:none!important;width:min(250px,62vw)!important}
#nrdev-btn{top:calc(${SIDE} + 52px)!important}
#chest{top:calc(${SIDE} + 52px)!important;right:calc(max(6px,env(safe-area-inset-right)) + 54px)!important}
#combo{top:auto!important;bottom:calc(var(--bottom) + 3.95 * var(--unit) + 56px)!important}
.nr-rope{bottom:calc(var(--bottom) + 5 * var(--unit))!important}
.nrPhBtn{left:calc(50% - 138px)!important}
#nrCmdBtn{left:calc(50% - 84px)!important}
#nrSayBtn{left:calc(50% + 30px)!important}
#nrPerkBtn{left:calc(50% + 80px)!important}
#nrLayerBtn,.nrGrBtn,.nrLfBtn{left:calc(var(--left) + 2.12 * var(--unit) + 6px)!important;transform:none!important;width:104px;min-width:0!important;padding:0 4px!important;font-size:12px!important;line-height:1.15!important;bottom:calc(${ENV} + 56px)!important}
.nrLfBtn{bottom:calc(${ENV} + 106px)!important}
}
@media(orientation:portrait) and (max-width:600px) and (max-height:620px){
#nrquest{padding:2px 10px!important;max-height:36px}
#nrdev-btn{right:auto!important;left:calc(var(--left) + 64px)!important}
#chest{top:auto!important;right:auto!important;left:calc(var(--left) + 2.12 * var(--unit) + 6px)!important;bottom:calc(${ENV} + 106px)!important}
#t-food{left:calc(var(--left) + 64px)!important;bottom:calc(var(--bottom) + 2.55 * var(--unit))!important}
.nrLfBtn{bottom:calc(${ENV} + 162px)!important;left:calc(var(--left) + 122px)!important;width:82px!important;font-size:11px!important}
}
@media(orientation:portrait) and (max-width:372px){#level{width:44px!important;padding:5px 3px 7px!important}#level b{font-size:14px!important}.nrGrBtn,.nrLfBtn,#nrLayerBtn{width:88px!important}}`;
export function installPortrait({ doc = document, win = window }) {
  const st = doc.createElement('style'); st.id = 'nrPortrait'; st.textContent = PORTRAIT_CSS; doc.head.append(st);
  const box = doc.getElementById('tools'), root = doc.documentElement; if (!box || !win.ResizeObserver) return;
  let last = 0; new win.ResizeObserver(() => { const h = Math.round(box.getBoundingClientRect().height); if (h > 20 && h !== last) { last = h; root.style.setProperty('--nr-tools', `${h}px`); } }).observe(box);
}
