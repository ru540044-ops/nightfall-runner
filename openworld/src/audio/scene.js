// いま居る所から、聞こえる物を決める（純ロジック）: 緑の多さ・海の近さ・人の声
const DIR = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]], RING = [[22, 1], [55, 0.66], [110, 0.34], [180, 0.14]];
/** 水の近さ 0..1（水面は、地面より 0.9 m 以上低い所） */
export function seaNear(land, x, z) { for (const [r, k] of RING) { let n = 0; for (const [a, b] of DIR) if (land.floor(x + a * r, z + b * r) < -0.9) n++; if (n) return k * Math.min(1, 0.5 + n * 0.17); } return 0; }
export function createEar() {
  let wait = 0; const E = { green: 0, sea: 0, crowd: 0 };
  /** 1 秒に 2 回だけ、まわりを調べる */
  return function ear(dt, land, x, z, y, bustle) { if ((wait -= dt) > 0) return E; wait = 0.5; const b = land.busy?.(x, z) ?? 1; E.green = land.green?.(x, z) ?? 0.3; E.sea = y > 60 ? 0 : seaNear(land, x, z); E.crowd = Math.min(1, b * bustle); return E; };
}
