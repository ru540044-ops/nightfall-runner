// 在宅の仕事: 持っているいちばん速い道具で働く（家・喫茶店・飛行機の机で使える）
import { DESK, deskPay, nameOf, toolOf } from './devices.js';

export function createDesk(X, P) {
  const { G, save, dialog, clock } = X;
  /** home = 家の机（置き型のパソコンも使える）、then = 終わった後 */
  return function desk(home = false, then = null) {
    const tool = toolOf(save, home); if (!tool) return dialog.show({ who: '仕事', text: 'タブレットかパソコンがあれば、ここで働けます。オルカ・ストアで買えます。', picks: [{ t: '閉じる', f: () => { dialog.close(); then?.(); } }], near: { x: G.me.x, z: G.me.z } });
    dialog.show({ who: nameOf(tool), text: 'どの仕事をしますか？ 速い道具ほど、給料が上がります。', near: { x: G.me.x, z: G.me.z }, picks: [...DESK.map(([t, h, yen]) => ({ t: `${t}（${h} 時間）`, note: P.$(deskPay(save, tool, yen)), f: () => { const pay = deskPay(save, tool, yen); P.fade('仕事をしています', t, 1.6, () => { clock.pass(h); save.skill.desk++; save.stats.jobs++; save.mood = Math.max(0, save.mood - h * 3); save.food = Math.max(0, save.food - h * 3); P.earn(pay, t.replace(/仕事$/, '仕事が終わりました')); then?.(); }); } })), { t: 'やめる', f: () => { dialog.close(); then?.(); } }] });
  };
}
