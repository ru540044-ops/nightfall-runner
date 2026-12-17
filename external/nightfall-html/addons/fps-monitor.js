// 軽量 FPS / フレーム時間 / 描画負荷モニター（0.5 秒ごとに集計。毎フレームの割り当てなし）
export function createFps(win = 0.5) {
  let acc = 0, frames = 0, worst = 0;
  const s = { fps: 0, ms: 0, worst: 0 };
  return {
    tick(dt) {
      acc += dt; frames++; if (dt > worst) worst = dt;
      if (acc >= win) { s.fps = frames / acc; s.ms = (acc / frames) * 1000; s.worst = worst * 1000; acc = 0; frames = 0; worst = 0; }
      return s;
    },
    stats: () => s,
  };
}
// three の renderer.info から表示用の数値を取り出す（render/memory が無くても落ちない）
export const loadOf = (info) => ({
  calls: info?.render?.calls ?? 0, tris: info?.render?.triangles ?? 0,
  geoms: info?.memory?.geometries ?? 0, tex: info?.memory?.textures ?? 0, progs: info?.programs?.length ?? 0,
});
export const fmtLoad = (l) => `DC ${l.calls}  △${(l.tris / 1000).toFixed(1)}k  G${l.geoms} T${l.tex} P${l.progs}`;
