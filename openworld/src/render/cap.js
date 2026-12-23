// 警官の帽子の形: 平たい上・帯・つば・金の印。原点 = 頭のまん中、正面 = +z
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function capGeo() {
  const V = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const top = paint(new THREE.LatheGeometry(V([[0.098, 0.03], [0.128, 0.062], [0.13, 0.07], [0.09, 0.08], [0.0001, 0.084]]), 24), 0x151d33), band = paint(new THREE.LatheGeometry(V([[0.097, -0.008], [0.099, 0.032]]), 24), 0x07080b), visor = paint(new THREE.LatheGeometry(V([[0.092, 0.002], [0.15, -0.016], [0.092, -0.003]]), 14, -0.95, 1.9), 0x08090c), badge = paint(new THREE.SphereGeometry(0.014, 8, 6).scale(1, 1.2, 0.4).translate(0, 0.026, 0.103), 0xe0b040);
  const g = mergeGeometries([top, band, visor, badge]); return g.scale(0.94, 1, 1.1);
}
