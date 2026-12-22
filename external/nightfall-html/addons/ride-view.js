// 新しい乗り物 3 台の描画。形（ride-*.js）を質感の組ごとに 1 つのメッシュへまとめ、元のゲームの乗り物と同じ形の入れ物で返す。
// 返す物: { group, body, spin, steer, flames, rider }（元の ly() と同じ）+ slides（移動要塞の広がる部屋）
import { Forge, PAINTS } from './ride-forge.js';
import { CAR } from './ride-car.js';
import { FORTRESS } from './ride-fort.js';
import { JET } from './ride-jet.js';

export const SHAPES = { super: CAR, fort: FORTRESS, jet: JET };
const CLASS = { paint: { roughness: 0.24, metalness: 0.35 }, metal: { roughness: 0.34, metalness: 0.85 }, matte: { roughness: 0.82, metalness: 0.08 }, cloth: { roughness: 0.92 }, glass: { roughness: 0.06, metalness: 0.55, transparent: true, opacity: 0.72, depthWrite: false } };
const lin = (h) => [16, 8, 0].map((s) => { const v = ((h >> s) & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });

/** 形 → 組ごとの { pos, nor, uv, col }（純関数。試験でも使う） */
export function bake(make, crease = 0.62) {
  const F = new Forge(); make(F); const out = {};
  for (const [name, g] of Object.entries(F.finish(crease, 1.2))) {
    const [cls, c] = PAINTS[name], rgb = typeof c === 'number' ? lin(c) : c, o = (out[cls] ||= { pos: [], nor: [], uv: [], col: [] });
    const col = new Float32Array(g.col.length); for (let i = 0; i < col.length; i++) col[i] = g.col[i] * rgb[i % 3]; o.pos.push(g.pos); o.nor.push(g.nor); o.uv.push(g.uv); o.col.push(col);
  }
  const join = (L) => { const a = new Float32Array(L.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of L) { a.set(x, i); i += x.length; } return a; };
  for (const [k, o] of Object.entries(out)) out[k] = { pos: join(o.pos), nor: join(o.nor), uv: join(o.uv), col: join(o.col), tris: 0 }; for (const o of Object.values(out)) o.tris = o.pos.length / 9; return out;
}

export function createRideView({ X, coat = null }) {
  const mats = {}, geos = new Map(), k = () => X.kit();
  const mat = (cls) => { if (mats[cls]) return mats[cls]; const kit = k(), m = cls === 'glow' ? new kit.Basic({ color: 0xffffff, vertexColors: true }) : new kit.Std({ color: 0xffffff, vertexColors: true, ...CLASS[cls] }); mats[cls] = m; if (coat) coat(cls, m); return m; };
  function part(parent, key, make) {
    const kit = k(); if (!geos.has(key)) geos.set(key, Object.entries(bake(make)).map(([cls, o]) => { const g = new kit.Geometry(); g.setAttribute('position', new kit.Attribute(o.pos, 3)); g.setAttribute('normal', new kit.Attribute(o.nor, 3)); g.setAttribute('uv', new kit.Attribute(o.uv, 2)); g.setAttribute('color', new kit.Attribute(o.col, 3)); return [cls, g]; }));
    for (const [cls, g] of geos.get(key)) { const m = new kit.Mesh(g, mat(cls)); m.castShadow = cls !== 'glass' && cls !== 'glow'; m.receiveShadow = cls !== 'glow'; if (cls === 'glass') m.renderOrder = 2; parent.add(m); } return parent;
  }
  return {
    has: (type) => type in SHAPES, mats,
    /** rider = 元のゲームの、運転する人の形（座席の位置だけ合わせて使う） */
    build(type, rider) {
      const kit = k(), S = SHAPES[type], group = new kit.Group(), body = new kit.Group(), spin = [], steer = []; group.add(body); part(body, type, S.body);
      S.wheels.forEach((w, i) => { const hub = new kit.Group(), g = new kit.Group(); hub.position.set(w.x, w.y, w.z); hub.add(g); body.add(hub); part(g, `${type}:w${w.key ?? i}`, w.make); spin.push({ g, axis: 'x', rate: 'road' }); if (w.front) steer.push(hub); });
      const slides = (S.slides || []).map((s, i) => { const g = new kit.Group(); part(g, `${type}:s${i}`, s.make); g.visible = false; body.add(g); return { g, ...s }; });
      if (rider) { rider.position.set(...S.seat); rider.visible = false; body.add(rider); } return { group, body, spin, steer, flames: [], rider: rider || new kit.Group(), slides };
    },
  };
}
