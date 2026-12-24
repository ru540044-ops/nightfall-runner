// 国ごとに入れ替える物: 看板の絵・回る大きな物・海
import { JP_ART, JP_TALLNESS, drawJpArt, jpRect } from '../world/jp/art.js';
import { VEND_ART, drawVendArt, vendRect } from '../world/jp/vend-art.js';
import { vendPrints } from '../world/jp/vend.js';
import { US_ART, US_DIM, US_TALLNESS, drawUsArt, usRect } from '../world/us/art.js';
import { Q_ART, brandRect, drawBrandArt } from '../world/shop/art.js';
import { Z_ART, Z_TALL, drawFunArt, funRect } from '../world/fun/art.js';
import { createSigns } from '../render/signs.js';
import { createSpins } from '../render/spin.js';

const SHEET = { jp: () => ({ size: JP_ART, tall: JP_TALLNESS, draw: drawJpArt, rect: jpRect, cap: 1800, dim: 0 }), us: () => ({ size: US_ART, tall: US_TALLNESS, draw: drawUsArt, rect: usRect, cap: 2200, dim: 0, k: 0.85, box: US_DIM }) };
/** 遊び場の看板・ポスター・ダーツの的（初めて近づいた時に作る） */
const FUNS = { size: Z_ART, tall: Z_TALL, draw: drawFunArt, rect: funRect, cap: 80, dim: 0, k: 0.8 };
export function createScenery(scene, surface) {
  const prints = createSigns(scene, { size: VEND_ART, draw: drawVendArt, rect: vendRect, cap: 700, dim: 0.25 }, 'vend'), sheet = { size: Q_ART, draw: drawBrandArt, rect: brandRect, cap: 260, dim: 0, k: 0.5 }, brand = createSigns(scene, sheet, 'brand'); let indoor = null, wall = null, play = null, playIn = null, signs = null, spins = null, here = 'jp';
  return {
    go(land) { here = land.id; wall?.dispose(); wall = null; signs?.dispose(); spins?.dispose(); signs = createSigns(scene, SHEET[land.id](), land.id); spins = land.spins || land.ocean ? createSpins(scene, surface, land) : null; },
    /** 近くの区画の看板と、自販機の絵を並べ直す */
    lay(near, p, far = []) { const a = [...far], v = []; for (const c of near) { a.push(...c.arts); for (const k of c.marks) if (k.kind === 'vend') v.push(...vendPrints(k)); } const d = (s) => Math.hypot(s[1] - p.x, s[3] - p.z); const q = a.filter((s) => s[0][0] === 'q'), z = a.filter((s) => s[0][0] === 'z'); if (z.length) play ||= createSigns(scene, FUNS, 'fun'); play?.set(z); brand.set(q.sort((i, j) => d(i) - d(j))); signs.set(a.filter((s) => s[0][0] !== 'q' && s[0][0] !== 'z').sort((i, j) => d(i) - d(j))); prints.set(v); },
    /** 部屋の中の絵。list = null で片づける */
    room(list) { if (!list && !indoor) return; indoor ||= createSigns(scene, sheet, 'brand', 1); const all = list || [], city = all.filter((s) => s[0][0] !== 'q' && s[0][0] !== 'z'), z = all.filter((s) => s[0][0] === 'z'); if (z.length) playIn ||= createSigns(scene, { ...FUNS, tex: play?.tex }, 'fun', 1); playIn?.set(z); indoor.set(all.filter((s) => s[0][0] === 'q')); if (city.length) wall ||= createSigns(scene, { ...SHEET[here](), cap: 16, tex: signs.tex }, here, 1); wall?.set(city); },
    t: 0, update(t) { this.t = t; spins?.update(t); }, ride(k) { spins?.ride(k); },
  };
}
