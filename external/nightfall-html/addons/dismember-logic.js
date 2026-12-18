// 部位欠損（腕・頭）の判定。純ロジック: ゲーム本体・DOM を触らない。
// 対象は感染者だけ（集落の住民や生存者は敵の表にないので対象外）。表現は様式化し、設定で「控えめ」「オフ」にできる。
export const MODES = ['normal', 'soft', 'off'];
export const MODE_LABEL = { normal: '標準', soft: '控えめ', off: 'オフ' };
export const normalizeMode = (v) => (MODES.includes(v) ? v : 'normal');
// 欠損と縄の対象になる感染者。ボス級・自爆型（体が弾ける）・住民は入れない
export const INFECTED = new Set(['walker', 'runner', 'ripper', 'crawler', 'screamer', 'armored', 'spitter', 'leaper', 'shadow']);
export const canDismember = (a) => !!a && INFECTED.has(a.type) && !a.dead && !a.gone && !a.boss && !a.bound;   // 縛られている間は取れない（吐かせる前に倒れないように）
const RANGED = new Set(['gun', 'bow', 'spray', 'rocket', 'throw']);
// 部位の番号は元ゲームの敵モデルの区分: 1 = 頭、2 / 4 = 左右の腕（個体の phase の偶奇で、取れる腕が決まる）
export const partGroup = (part, phase = 0) => (part === 'head' ? 1 : (phase % 2 < 1 ? 2 : 4));
export function chance({ ratio = 0, crit = false, kind = 'melee' } = {}) {
  let p = 0.02 + 1.1 * ratio + (crit ? 0.15 : 0);
  if (RANGED.has(kind)) p *= 0.7;
  return Math.max(0, Math.min(0.6, p));
}
// hit = { agent, dmg, crit, kind, mode, rng } → null | { part, group, flinch }
export function decide({ agent, dmg = 0, crit = false, kind = 'melee', mode = 'normal', rng = Math.random }) {
  if (mode === 'off' || !canDismember(agent) || !(agent.hp > 0)) return null;
  const lost = agent.lost || {}, armG = partGroup('arm', agent.phase || 0);
  const headOk = !lost[1], armOk = !lost[armG] && !(lost[2] && lost[4]);
  if (!headOk && !armOk) return null;
  if (rng() >= chance({ ratio: dmg / Math.max(1, agent.full || 10), crit, kind })) return null;
  const part = headOk && armOk ? (rng() < (crit ? 0.7 : 0.25) ? 'head' : 'arm') : headOk ? 'head' : 'arm';
  return mode === 'soft' ? { part, group: null, flinch: true } : { part, group: partGroup(part, agent.phase || 0), flinch: false };
}
// 取れたあとの影響: 片腕がなければ攻撃が弱く、頭がなければ倒れる（倒した扱いと報酬は元のまま）
export function effects(lost) {
  const l = lost || {};
  return { dmgMul: l[2] || l[4] ? 0.6 : 1, dies: !!l[1] };
}
