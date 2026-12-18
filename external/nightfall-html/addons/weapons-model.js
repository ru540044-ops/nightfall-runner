// 追加武器の見た目。元ゲームの部品（箱・円柱・円錐・球・輪）を、種類ごとの型で組み合わせる。
// t(形, 色名, x, y, z, 幅, 高さ, 奥行, 回転x, 回転y, 回転z) は元ゲームの Lv() が受け取る部品関数と同じ。
// 返り値は「手元から先端までの目安の長さ」。色名は元ゲームの表（wood grip steel rust red alloy stone yellow glow zap uv bone green gold ivory royal gem ice）だけ。
const A = Math.PI / 2;

const TYPES = {
  blade: (t, S, l) => { t(S.cyl, l.g || 'grip', 0, 0, 0, .025, .22, .025); t(S.box, l.g === 'gold' ? 'gold' : 'alloy', 0, .13, 0, .08 + (l.guard || 0) * .02, .025, .04);
    t(S.box, l.c, 0, .14 + l.len / 2, 0, .042, l.len, .012); t(S.cone, l.c, 0, .18 + l.len, 0, .022, .08, .007); return l.len * .8 + .1; },
  club: (t, S, l) => { t(S.cyl, l.c, 0, l.len / 2 - .1, 0, .022, l.len, .022); t(S.box, l.head, 0, l.len - .08, 0, l.hs, l.hs * .7, l.hs * .7); return l.len * .8; },
  axe: (t, S, l) => { t(S.cyl, 'wood', 0, l.len / 2 - .1, 0, .024, l.len, .024); t(S.box, l.c, .06, l.len - .1, 0, .13, .17, .03); t(S.box, 'alloy', .13, l.len - .1, 0, .02, .19, .02); return l.len * .8; },
  hammer: (t, S, l) => { t(S.cyl, l.c, 0, l.len / 2 - .1, 0, .026, l.len, .026); t(S.box, l.head, 0, l.len - .06, 0, l.hs, l.hs * .65, l.hs * .65); return l.len * .85; },
  spear: (t, S, l) => { t(S.cyl, 'wood', 0, l.len / 2 - .1, 0, .02, l.len, .02); t(S.cone, l.c, 0, l.len + .02, 0, .03 + l.tip, .16, .03 + l.tip); if (l.tip > .05) t(S.box, l.c, 0, l.len - .06, 0, .2, .02, .02); return l.len * .8 + .1; },
  gun: (t, S, l) => { t(S.box, l.c, 0, l.len / 2, 0, .045, l.len, .055); t(S.box, l.s, 0, -.03, -.065, .04, .13, .045, .35); t(S.box, 'steel', 0, l.len + .02, 0, .03, .05, .03);
    if (l.len > .45) t(S.box, l.s, 0, -.04, -.12, .05, .2, .06, .5); if (l.c === 'uv') t(S.ball, 'glow', 0, l.len * .6, .04, .02, .03, .02); return l.len + .1; },
  bow: (t, S, l) => { t(S.cyl, l.c, 0, .2, 0, .02, .5, .02, 0, 0, .12); t(S.cyl, l.c, 0, .2, 0, .02, .5, .02, 0, 0, -.12); t(S.box, 'bone', 0, .2, -.07, .004, .46, .004); t(S.box, 'grip', 0, .2, 0, .03, .1, .03); return .5; },
  nade: (t, S, l) => { t(S.ball, l.c, 0, .08, 0, .12, .12, .12); t(S.cyl, 'alloy', 0, .17, 0, .04, .04, .04); if (l.glow) t(S.ball, 'glow', .045, .2, 0, .022, .022, .022); return 0; },
  dart: (t, S, l) => { t(S.cyl, 'steel', 0, .08, 0, .008, .22, .008); t(S.box, l.c, 0, .17, 0, .06, .06, .006); t(S.box, l.c, 0, .17, 0, .006, .06, .06); return 0; },
  // ---- 管理者限定 ----
  nuke: (t, S) => { t(S.cyl, 'steel', 0, .24, .02, .1, .85, .1); t(S.cone, 'yellow', 0, .8, .02, .09, .22, .09); t(S.cyl, 'yellow', 0, .45, .02, .105, .06, .105); t(S.ball, 'glow', 0, .45, .08, .03, .03, .02);
    for (let k = 0; k < 4; k++) { const h = k * A; t(S.box, 'red', Math.sin(h) * .06, -.1, Math.cos(h) * .06, .02, .22, .08, 0, h, 0); } return .85; },
  jet: (t, S) => { t(S.cyl, 'alloy', 0, .18, 0, .035, .4, .035); t(S.cone, 'alloy', 0, .41, 0, .035, .13, .035); t(S.box, 'steel', 0, .12, 0, .3, .1, .014); t(S.box, 'steel', 0, .02, 0, .11, .06, .012);
    t(S.box, 'red', 0, .06, .03, .01, .07, .06); t(S.ball, 'ice', 0, .27, .022, .028, .056, .028); return .42; },
  tank: (t, S) => { t(S.box, 'green', 0, .08, 0, .22, .09, .15); t(S.box, 'green', 0, .15, 0, .12, .06, .1); t(S.cyl, 'steel', 0, .15, .1, .016, .16, .016, A); t(S.box, 'grip', 0, .08, .08, .25, .04, .03); t(S.box, 'grip', 0, .08, -.08, .25, .04, .03); return .3; },
  rod: (t, S) => { t(S.cyl, 'gold', 0, .4, 0, .024, .95, .024); t(S.ball, 'gem', 0, .95, 0, .1, .1, .1); t(S.ring, 'gold', 0, .95, 0, .13, .13, .13, A); t(S.cone, 'gold', 0, 1.06, 0, .03, .08, .03); t(S.ball, 'glow', 0, .95, 0, .05, .05, .05); return .95; },
  gatling: (t, S) => { t(S.cyl, 'alloy', 0, .12, 0, .12, .3, .12); for (let k = 0; k < 6; k++) { const h = k * Math.PI / 3; t(S.cyl, 'steel', Math.sin(h) * .045, .46, Math.cos(h) * .045, .02, .5, .02); }
    t(S.box, 'yellow', .1, .06, 0, .1, .14, .14); t(S.box, 'grip', 0, -.06, -.1, .05, .18, .06, .4); t(S.ball, 'glow', 0, .72, 0, .04, .04, .04); return .72; },
  amulet: (t, S) => { t(S.ring, 'gold', 0, .1, 0, .14, .14, .14, A); t(S.ball, 'gem', 0, .1, 0, .07, .07, .07); t(S.ball, 'glow', 0, .1, 0, .035, .035, .035); return 0; },
  boots: (t, S) => { for (const x of [-.06, .06]) { t(S.box, 'wood', x, .06, 0, .07, .12, .14); t(S.box, 'rust', x, .13, -.03, .07, .1, .08); t(S.box, 'zap', x, .0, 0, .075, .02, .15); t(S.box, 'bone', x - Math.sign(x) * .05, .1, 0, .02, .07, .05); } return 0; },
  watch: (t, S) => { t(S.cyl, 'gold', 0, .1, 0, .12, .03, .12, A); t(S.cyl, 'ivory', 0, .1, .016, .1, .01, .1, A); t(S.box, 'grip', 0, .12, .024, .008, .04, .004); t(S.box, 'grip', .015, .1, .024, .03, .008, .004);
    t(S.ring, 'gold', 0, .19, 0, .05, .05, .05); t(S.ball, 'glow', 0, .1, .026, .012, .012, .012); return 0; },
  healrod: (t, S) => { t(S.cyl, 'ivory', 0, .4, 0, .022, .9, .022); t(S.ball, 'green', 0, .92, 0, .09, .09, .09); t(S.ring, 'gold', 0, .92, 0, .12, .12, .12, A); t(S.ball, 'glow', 0, .92, 0, .045, .045, .045); return .95; },
  decoy: (t, S) => { t(S.ring, 'gold', 0, .1, 0, .13, .13, .13, A); t(S.box, 'ice', 0, .1, 0, .07, .1, .014); t(S.ball, 'glow', 0, .1, .01, .03, .03, .03); return 0; },
  gravorb: (t, S) => { t(S.ball, 'steel', 0, .1, 0, .12, .12, .12); t(S.ring, 'uv', 0, .1, 0, .2, .2, .2, A); t(S.ring, 'uv', 0, .1, 0, .2, .2, .2); t(S.ball, 'glow', 0, .1, 0, .05, .05, .05); return 0; },
  whistle: (t, S) => { t(S.cyl, 'gold', 0, .08, 0, .03, .16, .03, A); t(S.ball, 'gold', .09, .08, 0, .05, .05, .05); t(S.ring, 'gold', -.09, .08, 0, .05, .05, .05); return 0; },
  ropes: (t, S) => { for (let k = 0; k < 4; k++) t(S.ring, 'rust', 0, .04 + k * .03, 0, .1, .1, .1, A); t(S.ball, 'glow', 0, .17, 0, .02, .02, .02); return 0; },
  lens: (t, S) => { for (const x of [-.06, .06]) t(S.ring, 'gold', x, .1, 0, .06, .06, .06); t(S.box, 'gold', 0, .1, 0, .04, .01, .01); t(S.ball, 'glow', -.06, .1, 0, .02, .02, .02); t(S.ball, 'glow', .06, .1, 0, .02, .02, .02); return 0; },
  wallet: (t, S) => { t(S.box, 'gold', 0, .08, 0, .14, .1, .04); t(S.box, 'yellow', 0, .1, .022, .12, .03, .004); t(S.ball, 'gem', 0, .1, .03, .03, .03, .02); return 0; },
};

export const typeNames = () => Object.keys(TYPES);
export function createModelFor(extra) {
  const byKey = {}; for (const w of extra) byKey[w.key] = w.look;
  // 元ゲームの Lv() から呼ぶ。追加武器でなければ undefined を返して元の処理に任せる
  return (n, t, S) => { const l = byKey[n]; return l && TYPES[l.a] ? TYPES[l.a](t, S, l) : undefined; };
}
