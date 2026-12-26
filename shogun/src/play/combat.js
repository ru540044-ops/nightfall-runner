// 当たりと損害。部隊の攻撃は残った兵の数に比例する
import { UNIT, FOE, BUILD, OFFICER_BONUS } from '../core/config.js';
import { damageBuilding } from '../world/build.js';
import { nearestFoe } from './army.js';
export const menOf = (o, per) => Math.ceil(o.hp / per);
export const unitMen = (u) => Math.ceil((u.hp / u.maxHp) * UNIT[u.kind].men);
/** 矢を放つ。n = 本数、h = 放つ高さ（描画だけに使う） */
const shot = (s, a, b, n = 8, h = 0.45) => { if (s.shots.length < 60) s.shots.push({ x: a.x, z: a.z, tx: b.x, tz: b.z, n, h, t: 1 }); };

export function tickCombat(s, dt) {
  const power = 1 + s.renown / 200;
  for (const u of s.units) {
    if (!u.target) continue;
    const d = UNIT[u.kind];
    u.target.hp -= d.dmg * unitMen(u) * power * (u.officer ? OFFICER_BONUS : 1) * dt * 0.5;
    if (d.range > 2 && (u.cool = (u.cool || 0) - dt) <= 0) { u.cool = 1.4; shot(s, u, u.target, unitMen(u)); }
  }
  for (const u of s.units) {
    if (!u.siege || !s.camp) continue;
    s.camp.hp -= UNIT[u.kind].dmg * unitMen(u) * power * dt * 0.5;
    if (UNIT[u.kind].range > 2 && (u.cool = (u.cool || 0) - dt) <= 0) { u.cool = 1.4; shot(s, u, s.camp, unitMen(u)); }
  }
  for (const f of s.foes) {
    const d = FOE[f.kind], dps = d.dmg * menOf(f, d.hp) * dt * 0.5;
    if (d.range > 2 && f.target && (f.cool = (f.cool || 0) - dt) <= 0) { f.cool = 1.4; shot(s, f, f.target, menOf(f, d.hp)); }
    if (f.target) f.target.hp -= dps;
    else if (f.wall) damageBuilding(s, f.wall, dps);
  }
  for (const b of s.buildings) {
    const d = BUILD[b.type];
    const range = d ? d.range : s.level === 2 ? 7 : 3;
    if (!range || (b.cool -= dt) > 0) continue;
    const f = nearestFoe(s, b.x, b.z, range);
    if (!f) continue;
    b.cool = 0.8;
    f.hp -= (d ? d.dmg : 6 + s.level * 6) * power;
    shot(s, b, f, 4, b.type === 'honjin' ? 1 + s.level * 1.6 : 1.9);
  }
}
/** 倒れた部隊を片づける。敵の物資はこちらの物になる */
export function sweep(s) {
  for (let i = s.units.length - 1; i >= 0; i--) if (s.units[i].hp <= 0) { s.events.push({ type: 'fallen', kind: s.units[i].kind }); s.units.splice(i, 1); }
  for (let i = s.foes.length - 1; i >= 0; i--) {
    const f = s.foes[i];
    if (f.hp > 0) continue;
    const loot = FOE[f.kind].loot, got = {};
    const k = f.kind === 'nidatai' ? 1 : Math.max(1, Math.round(f.maxHp / FOE[f.kind].hp / 8));
    for (const [r, v] of Object.entries(loot)) { got[r] = v * k; s.res[r] += v * k; }
    s.events.push({ type: 'loot', got, convoy: f.kind === 'nidatai' });
    if (f.general) { s.captives.push({ name: f.name || '名もなき将' }); s.events.push({ type: 'capture' }); }
    s.foes.splice(i, 1);
  }
}
