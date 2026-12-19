// 地下（DEEP ZONE）の見た目を足す: 光る苔・キノコ、漂う胞子、点けた根から立つ光の柱。見た目だけ（判定・敵・保存には触らない）
// 描画は InstancedMesh 3 つ（苔・キノコ・胞子）。根の柱は根の group の子（元の描画に 1 つ足すだけ）。地下にいる間だけ見える。
const lcg = (seed) => { let q = seed; return () => (q = (q * 16807) % 2147483647) / 2147483647; };

// 苔・キノコの置き場所（固定の乱数。再現できる）。根・溶岩のそばは避ける。xz は地下の世界座標
export function floraPlan({ R = 112, cz = 50, count = 200, seed = 9173, avoid = [], mushrooms = 0.3 } = {}) {
  const rnd = lcg(seed), out = [];
  for (let i = 0; i < count * 6 && out.length < count; i++) {
    const x = (rnd() * 2 - 1) * (R - 6), z = cz + (rnd() * 2 - 1) * (R - 6), s = 0.6 + rnd() * 1.1, mush = rnd() < mushrooms;
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    out.push({ x, z, s, mush });
  }
  return out;
}
// 胞子 1 つの位置: プレイヤーの周りを、ゆっくり上へ漂って戻る（毎フレーム新しい物は作らない）
export function sporePos(i, t, cx, cy, cz, range = 14) {
  const a = i * 2.399963, r = (0.25 + ((i * 0.618) % 1) * 0.75) * range, k = (t * 0.05 + i * 0.137) % 1;
  return { x: cx + Math.cos(a + t * 0.07) * r, y: cy - 2 + k * 9, z: cz + Math.sin(a + t * 0.07) * r, a: Math.sin(k * Math.PI) };
}
// 柱の明るさ: 点いた根だけ。脈打つ
export const pillarOpacity = (on, t, amount, base = 0.2) => (on ? Math.max(0, base * amount * (0.82 + 0.18 * Math.sin(t * 2.3))) : 0);

export function createDeepLook({ X, tune, isTouch = () => false, enabled = () => true, getDeep = () => X.deepApi(), active = () => true }) {
  let built = false, flora = null, mush = null, spores = null, t = 0, pillars = [], mat4 = null, idx = 0;
  const K = () => X.kit(), n = () => (isTouch() ? 0.6 : 1);
  function build() {
    const k = K(), scene = X.scene(), deep = getDeep(); if (!k || !scene || !deep || !deep.roots || !X.deepGround) return;
    const avoid = deep.roots.map((r) => { const q = new k.Vec3(); r.group.getWorldPosition(q); return [q.x, q.z, 5]; });
    const plan = floraPlan({ R: 160, count: Math.round(300 * n()), avoid }), mk = (geo, col, c) => {
      const m = new k.Basic({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false }); m.color.setRGB(col[0], col[1], col[2]);
      const im = new k.Inst(geo, m, c); im.frustumCulled = false; im.visible = false; scene.add(im); return im;
    };
    flora = mk(new k.Cone(0.22, 0.9, 5), [0.35, 2.2, 1.6], plan.filter((p) => !p.mush).length);
    mush = mk(new k.Sphere(0.3, 6, 4), [1.9, 0.7, 2.4], plan.filter((p) => p.mush).length);
    spores = mk(new k.Sphere(0.07, 4, 3), [1.6, 2.0, 1.2], Math.round(70 * n()));
    const dummy = new k.Group(); let a = 0, b = 0;
    for (const p of plan) {
      const y = X.deepGround(p.x, p.z); dummy.position.set(p.x, y + (p.mush ? 0.12 : 0.4) * p.s, p.z); dummy.scale.set(p.s, p.s * (p.mush ? 0.7 : 1), p.s); dummy.updateMatrix();
      if (p.mush) mush.setMatrixAt(b++, dummy.matrix); else flora.setMatrixAt(a++, dummy.matrix);
    }
    flora.instanceMatrix.needsUpdate = mush.instanceMatrix.needsUpdate = true; mat4 = dummy;
    pillars = deep.roots.map((r) => {
      const m = new k.Mesh(new k.Cyl(0.9, 1.6, 46, 12, 1, true), new k.Basic({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: 2 }));
      m.material.color.setRGB(1.2, 0.5, 2.2); m.position.y = 23; m.visible = false; r.group.add(m); return { m, r };
    });
    built = true;
  }
  return {
    tick(dt) {
      t += dt; const deep = X.deepOn() && active(), amount = enabled() ? tune.deepLook : 0;
      if (!built) { if (deep && amount > 0) build(); return; }
      const vis = deep && amount > 0; flora.visible = mush.visible = spores.visible = vis;
      for (const { m, r } of pillars) { const o = vis ? pillarOpacity(r.on, t, amount) : 0; m.visible = o > 0.001; m.material.opacity = o; }
      if (!vis) return;
      flora.material.opacity = mush.material.opacity = Math.min(1, 0.55 + 0.4 * amount);
      const P = X.player().p, step = Math.ceil(spores.count / 2); 
      for (let i = 0; i < step; i++) {   // 毎フレーム半分だけ更新（負荷を減らす）
        const j = (idx + i) % spores.count, s = sporePos(j, t, P.x, P.y, P.z); mat4.position.set(s.x, s.y, s.z); mat4.scale.setScalar(0.4 + s.a * 1.2); mat4.updateMatrix(); spores.setMatrixAt(j, mat4.matrix);
      }
      idx = (idx + step) % spores.count; spores.instanceMatrix.needsUpdate = true;
    },
    dispose() { for (const o of [flora, mush, spores]) { if (!o) continue; o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } for (const { m } of pillars) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } built = false; },
    get built() { return built; },
    get counts() { return built ? { flora: flora.count, mush: mush.count, spores: spores.count, pillars: pillars.length } : null; },
  };
}
