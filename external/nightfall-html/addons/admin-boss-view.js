// 管理者ボスの目印: 足元の光の輪と、頭の上の名前札（名前と体力 %）。敵本体の描画は元ゲームに任せる
export function createView({ kit, scene, doc }) {
  const g = new kit.Group(), geos = [], mats = [];
  const ringGeo = new kit.Cyl(1, 1, 0.05, 28); geos.push(ringGeo);
  const ringMat = new kit.Basic({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }); mats.push(ringMat);
  const ring = new kit.Mesh(ringGeo, ringMat); ring.position.y = 0.06; g.add(ring);
  const c = doc.createElement('canvas'); c.width = 256; c.height = 64; const tex = new kit.Texture(c); tex.colorSpace = 'srgb';
  const labGeo = new kit.Box(2.8, 0.7, 0.02); geos.push(labGeo);
  const labMat = new kit.Basic({ map: tex, transparent: true, depthWrite: false }); mats.push(labMat);
  const label = new kit.Mesh(labGeo, labMat); g.add(label); scene.add(g); g.visible = false;
  let key = '';
  function paint(name, pct, color) {
    const k = `${name}|${pct}|${color}`; if (k === key) return; key = k;
    const x = c.getContext('2d'); x.clearRect(0, 0, 256, 64); x.fillStyle = '#05080cd8'; x.fillRect(0, 0, 256, 56);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 24px system-ui,sans-serif'; x.fillStyle = '#' + color.toString(16).padStart(6, '0'); x.fillText(name, 128, 20, 244);
    x.fillStyle = '#ffffff22'; x.fillRect(16, 38, 224, 10); x.fillStyle = '#ff4d4d'; x.fillRect(16, 38, 224 * (pct / 100), 10); tex.needsUpdate = true;
  }
  return {
    group: g,
    // p: 足元の位置 / size: 敵の大きさ / cam: カメラ（名札を向ける）
    update({ p, size, color, name, pct, cam, t = 0 }) {
      g.visible = true; g.position.set(p.x, p.y, p.z);
      ringMat.color.setHex(color); const s = 1.6 + size * 0.9 + Math.sin(t * 3) * 0.08; ring.scale.set(s, 1, s);
      label.position.y = 2.1 * size + 0.8; paint(name, pct, color); if (cam) label.lookAt(cam.position);
    },
    hide() { g.visible = false; },
    dispose() { scene.remove(g); for (const o of geos) o.dispose(); for (const m of mats) m.dispose(); tex.dispose(); },
  };
}
