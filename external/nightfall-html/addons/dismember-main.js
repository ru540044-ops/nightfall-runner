// 部位欠損（腕・頭）をゲームにつなぐ。当たった敵に判定を出し、取れた部位を別の部品として飛ばす（lop は元ゲームの敵描画側に足した関数）。
// 設定「欠損表現」は localStorage nr-gore（標準 / 控えめ / オフ）。取れた腕・頭は画面の敵モデルから消える。
import { decide, effects, normalizeMode, MODES, MODE_LABEL } from './dismember-logic.js';
const KEY = 'nr-gore';
export function createDismember({ G, X, storage, lop, rng = Math.random }) {
  let mode = 'normal', kills = [];
  try { mode = normalizeMode(storage.getItem(KEY)); } catch { /* 読めなければ標準 */ }
  const stats = () => { try { return G.gear.stats() || {}; } catch { return {}; } };
  const setMode = (m) => { mode = normalizeMode(m); try { storage.setItem(KEY, mode); } catch { /* 保存失敗は無視 */ } return mode; };
  return {
    get mode() { return mode; }, setMode,
    cycle() { return setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]); },
    label: () => `欠損表現: ${MODE_LABEL[mode]}`,
    dmgMul: (agent) => effects(agent && agent.lost).dmgMul,
    onHit(agent, dmg, crit, quiet) {
      if (quiet || !agent) return;
      const d = decide({ agent, dmg, crit, kind: stats().kind || 'melee', mode, rng }); if (!d) return;
      if (d.flinch) { agent.stun = Math.max(agent.stun || 0, 0.9); return; }
      const P = X.player(), dir = agent.p.clone().sub(P.p);
      agent.lost = { ...(agent.lost || {}), [d.group]: true };
      if (lop) lop(agent, d.group, dir);
      if (effects(agent.lost).dies) kills.push({ agent });   // 頭がなければ倒れる。倒すのは次のフレーム（今は元の処理の途中）
    },
    tick() {
      for (const k of kills) { const a = k.agent; if (!a.dead && !a.gone) X.hurt(a, Math.max(1, a.hp) + 1); }
      kills.length = 0;
    },
    // タイトル・ポーズの設定欄に出す「欠損表現」ボタン（押すと 標準 → 控えめ → オフ）
    mountSettings(host, doc) {
      if (!host || host.querySelector('#nr-gore-btn')) return null;
      const b = doc.createElement('button'); b.id = 'nr-gore-btn'; b.type = 'button'; b.textContent = this.label();
      b.addEventListener('click', () => { this.cycle(); b.textContent = this.label(); }); host.append(b); return b;
    },
  };
}
