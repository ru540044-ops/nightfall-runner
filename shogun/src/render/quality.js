// 重い時は、少しずつ軽くする（解像度 → 影 → 草）。軽くなっても勝手には戻さない
export function createQuality(renderer, sky, nature) {
  const top = Math.min(window.devicePixelRatio || 1, 2);
  const steps = [() => {}, () => renderer.setPixelRatio(Math.min(top, 1.5)), () => { sky.sun.shadow.mapSize.set(1024, 1024); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; }, () => { renderer.setPixelRatio(1.15 > top ? top : 1.15); nature.parts.grass.mesh.visible = false; }, () => { sky.sun.castShadow = false; }, () => renderer.setPixelRatio(0.85)];
  renderer.setPixelRatio(top);
  let level = 0, slow = 0, seen = 0;
  return {
    get level() { return level; },
    /** 1 枚ごとの本当の時間（秒）を見る。裏に回っていた時の長い時間は数えない。低電力モードの 30 fps は重いとみなさない */
    watch(dt) {
      if (dt > 0.4) return;
      seen += dt; if (dt > 1 / 26) slow += dt;
      if (seen < 3) return;
      if (slow / seen > 0.55 && level < steps.length - 1) steps[++level]();
      seen = slow = 0;
    },
  };
}
