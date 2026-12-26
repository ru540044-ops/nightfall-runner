// 建物の形（手続き生成。写真や外部の素材は使わない）
import * as THREE from 'three';
import { box, cone, part, merge } from './geo.js';
const WOOD = '#7a5232', DARK = '#3b302b', WHITE = '#e8e2d4', TILE = '#3d4651', STONE = '#8d8a82', GOLD = '#d6a93c';
const roof = (w, h, y, hex = TILE) => cone(w * 0.72, h, 4, hex, 0, y, 0, Math.PI / 4);

export const models = {
  wall: () => merge([box(1, 0.55, 1, STONE, 0, 0.27, 0), box(0.86, 0.25, 0.86, '#a19d93', 0, 0.66, 0), box(0.92, 0.08, 0.92, TILE, 0, 0.82, 0)]),
  fence: () => merge([...[-0.36, -0.12, 0.12, 0.36].flatMap((v) => [box(0.14, 0.7, 0.14, WOOD, v, 0.35, 0), box(0.14, 0.7, 0.14, WOOD, 0, 0.35, v)]), box(1, 0.08, 0.08, DARK, 0, 0.5, 0), box(0.08, 0.08, 1, DARK, 0, 0.5, 0)]),
  gate: () => merge([box(0.2, 1.1, 0.5, DARK, -0.4, 0.55, 0), box(0.2, 1.1, 0.5, DARK, 0.4, 0.55, 0), box(0.62, 0.8, 0.14, WOOD, 0, 0.4, 0), box(1.15, 0.16, 0.7, WHITE, 0, 1.15, 0), roof(1.1, 0.4, 1.43)]),
  moat: () => merge([box(1, 0.04, 1, '#2f6680', 0, 0.02, 0)]),
  tower: () => merge([...[[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].map(([x, z]) => box(0.12, 1.3, 0.12, WOOD, x, 0.65, z)), box(0.9, 0.1, 0.9, DARK, 0, 1.3, 0), box(0.75, 0.4, 0.75, WHITE, 0, 1.55, 0), roof(1, 0.45, 1.98)]),
  farm: () => merge([box(0.96, 0.06, 0.96, '#5d6b33', 0, 0.03, 0), ...[-0.3, 0, 0.3].flatMap((z) => [-0.3, -0.1, 0.1, 0.3].map((x) => cone(0.08, 0.24, 4, '#c9bd4e', x, 0.18, z)))]),
  barracks: () => merge([box(0.95, 0.55, 0.75, WHITE, 0, 0.28, 0), box(0.24, 0.36, 0.04, DARK, 0, 0.18, 0.39), roof(1.15, 0.45, 0.78, '#5a4a3a')]),
};

/** 本陣: 0 陣屋（幕と小屋）/ 1 館 / 2 天守 */
export function honjinModel(level) {
  if (level === 0) return merge([box(2.9, 0.1, 2.9, '#8a7450', 0, 0.05, 0), box(1.4, 0.7, 1.1, WOOD, 0, 0.45, -0.4), roof(1.9, 0.6, 1.1, '#5a4a3a'),
    box(2.6, 0.5, 0.06, WHITE, 0, 0.35, 1.3), box(0.06, 0.5, 2.6, WHITE, -1.3, 0.35, 0), box(0.06, 0.5, 2.6, WHITE, 1.3, 0.35, 0), box(2.6, 0.1, 0.08, '#b02a22', 0, 0.45, 1.31)]);
  const base = part(new THREE.CylinderGeometry(1.9, 2.1, 0.7, 4), STONE, 0, 0.35, 0, Math.PI / 4);
  if (level === 1) return merge([base, box(2.3, 0.85, 1.9, WHITE, 0, 1.12, 0), box(2.35, 0.14, 1.95, DARK, 0, 0.8, 0), roof(3, 0.9, 2)]);
  return merge([base, box(2.3, 0.8, 2.3, WHITE, 0, 1.1, 0), roof(3.1, 0.55, 1.75), box(1.7, 0.75, 1.7, WHITE, 0, 2.2, 0), roof(2.35, 0.5, 2.8),
    box(1.1, 0.7, 1.1, WHITE, 0, 3.2, 0), box(1.14, 0.1, 1.14, DARK, 0, 3.05, 0), roof(1.65, 0.75, 3.9), box(0.1, 0.34, 0.1, GOLD, -0.28, 4.3, 0), box(0.1, 0.34, 0.1, GOLD, 0.28, 4.3, 0)]);
}
export const soldierModel = () => merge([box(0.13, 0.17, 0.09, '#ffffff', 0, 0.17, 0), box(0.1, 0.09, 0.1, '#e8c39e', 0, 0.3, 0), cone(0.11, 0.07, 6, '#2a2a2a', 0, 0.38, 0), box(0.025, 0.55, 0.025, '#8a6a44', 0.09, 0.3, 0)]);
export const bannerModel = () => merge([box(0.05, 1.3, 0.05, '#222222', 0, 0.65, 0), box(0.34, 0.55, 0.03, '#ffffff', 0.2, 0.98, 0)]);
export const treeModel = () => merge([box(0.12, 0.3, 0.12, WOOD, 0, 0.15, 0), cone(0.42, 0.7, 6, '#2f5d34', 0, 0.6, 0), cone(0.3, 0.55, 6, '#3b7040', 0, 0.95, 0)]);
export const rockModel = () => merge([part(new THREE.DodecahedronGeometry(0.42, 0), '#7c7a76', -0.1, 0.22, 0), part(new THREE.DodecahedronGeometry(0.24, 0), '#97948d', 0.26, 0.14, 0.2)]);
