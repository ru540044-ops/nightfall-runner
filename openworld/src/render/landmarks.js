// 本物の街の目印（東京タワー・自由の女神など）を描く: 遠くの形はいつも置いておき、近づいた物だけ、細かい形に取りかえる
export function createLandmarks(scene, surface, ask = () => {}) {
  let list = [], arts = []; const free = (m) => { if (m) { scene.remove(m); m.geometry.dispose(); } };
  const hang = (g, o, shadow) => { const m = surface.mesh(g, o.x, o.z); m.castShadow = shadow; m.visible = false; scene.add(m); return m; };
  return {
    get list() { return list; }, /** 目印に付いた、光る画面 */ get arts() { return arts; },
    clear() { for (const o of list) { free(o.far); free(o.close); } list = []; arts = []; },
    /** 遠くの形 [{ x, z, near, seen, pack }] */
    show(marks, screens = []) { this.clear(); arts = screens; list = marks.map((q) => { const o = { ...q, pack: null, close: null, far: null }; if (q.pack) o.far = hang(q.pack, o, false); return o; }); },
    /** 細かい形が届いた。→ 見え方が変わったか */
    add(i, pack) { const o = list[i]; if (!o || !pack || o.close) return; o.close = hang(pack, o, true); },
    /** 目の位置に合わせて、出す形を選ぶ */
    update(x, z) { list.forEach((o, i) => { const d = Math.hypot(o.x - x, o.z - z); if (d < o.near && !o.close) ask(i); else if (d > o.near * 1.5 && o.close) { free(o.close); o.close = null; } const fine = !!o.close && d < o.near * 1.12; if (o.close) o.close.visible = fine; if (o.far) o.far.visible = !fine && d < o.seen; }); },
  };
}
