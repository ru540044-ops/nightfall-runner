// ゲームの状態（昼夜・追跡・UV 安全・ゾンビ距離）を読み取って動的オーディオに渡す橋渡し
export function createBridge({ G, X, audio }) {
  let near = 99, scan = 0;
  G.onUpdate((dt) => {
    if (!audio.ready) return;
    if ((scan -= dt) <= 0) {   // 最寄りゾンビ距離は 4Hz で走査（毎フレームは走らせない）
      scan = 0.25; near = 99; const p = G.player.p;
      for (const a of G.crowd.agents) {
        if (a.dead || a.gone) continue;
        const d = Math.abs(a.p.x - p.x) + Math.abs(a.p.z - p.z);
        if (d < 40 && d < near * 1.5) near = Math.min(near, Math.hypot(a.p.x - p.x, a.p.y - p.y, a.p.z - p.z));
      }
    }
    audio.tick(dt, { night: 1 - X.ls(), nearest: near, chased: !!G.chased, safe: !!X.safe(), deep: !!G.deep });
  });
}
