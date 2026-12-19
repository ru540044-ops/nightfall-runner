// ゲーム内コマンドセンターの配線。階級（サーバーが返した値）を持つ人にだけ「CMD」ボタンを出す。機能の実行は、管理サイトの窓口（admin.exec）をそのまま使う。
// 開いている間はゲームを止める。`?nocmd` で止まる。
import { messagesOf } from './cmd-build.js';
import { featuresFor, spawnFeatures, nextUnlock, pushHist, rankOf, TIER_JA } from './cmd-core.js';
import { createCmdUi } from './cmd-ui.js';

export function createCmd({ G, X, admin, power, doc, enabled = () => true }) {
  let tier = null, hist = [], dirty = true, types = [];
  const ui = createCmdUi({ doc, onRun: run, onClose: () => { dirty = true; } });
  G.onPause(() => ui.isOpen);
  function extra() { return spawnFeatures(types); }
  function paint() {
    ui.render({ tierLabel: TIER_JA[tier] || tier, features: featuresFor(tier, extra()), next: nextUnlock(tier, extra()), hist }); dirty = false;
  }
  function run(f) {
    try {
      if (f.special === 'dev') { const b = doc.getElementById('nrdev-btn'); if (b) b.click(); hist = pushHist(hist, '開発ツールを開く'); ui.close(); dirty = true; return; }
      const P = X.player(), ctx = { x: P.p.x, y: P.p.y, z: P.p.z, yaw: P.yaw || 0 };
      const outs = messagesOf(f, ctx).map((one) => admin.exec(one));   // 命令の並びは順に実行（途中で失敗したらそこで止まる）
      hist = pushHist(hist, `${f.label} → ${outs.length > 1 ? `${outs.length} 件を実行` : outs[0]}`);
    } catch (e) { hist = pushHist(hist, `${f.label} → 失敗: ${(e && e.message) || '不明'}`); }
    paint();
  }
  return {
    tick() {
      const t = enabled() && power && power.tier && rankOf(power.tier) > 0 ? power.tier : null;
      if (t !== tier) { tier = t; dirty = true; if (!t) ui.close(); }
      ui.showButton(!!tier);
      if (tier && dirty) { try { types = Object.keys(X.ne() || {}); } catch { types = []; } paint(); }
    },
    get tier() { return tier; }, get open() { return ui.isOpen; }, get history() { return [...hist]; },
    dispose() { ui.dispose(); },
  };
}
