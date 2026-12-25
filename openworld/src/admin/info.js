// 数字の表示（場所・速さ・画面の重さ）と、画面の文字を消す切り替え
export function createInfo(root, X) {
  const { G, view } = X, el = document.createElement('pre'); el.className = 'cmdinfo'; el.hidden = true; root.append(el); let n = 0, last = 0, slow = 0, was = 0;
  return {
    get on() { return !el.hidden; }, info(v) { el.hidden = !v; n = was = 0; last = performance.now(); }, bare(v) { root.classList.toggle('bare', v); },
    /** 毎こま呼ぶ。0.5 秒ごとに書きかえる */
    step() {
      if (el.hidden) return; const now = performance.now(); n++; slow = Math.max(slow, now - (was || now)); was = now; if (now - last < 500) return; const m = G.me, w = G.ride || m, R = view.renderer.info, N = G.land.roads.at(m.x, m.z), v = Math.hypot(w.vx || 0, w.vz || 0) * 3.6;
      el.textContent = `x ${m.x.toFixed(1)}  z ${m.z.toFixed(1)}  高さ ${m.y.toFixed(1)}\n角 ${N.a},${N.b}　${v.toFixed(0)} km/h\n${((n * 1000) / (now - last)).toFixed(0)} コマ/秒（遅い時 ${slow.toFixed(0)} ms）\n描画 ${R.render.calls} 回・三角 ${(R.render.triangles / 1e4).toFixed(0)} 万\n人 ${G.crowd.list.length}・車 ${G.traffic.cars.length}・区画 ${G.loaded.size}`; n = 0; last = now; slow = 0;
    },
  };
}
