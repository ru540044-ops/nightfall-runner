// 高級な車と、電気自動車（会社名・車名・形は架空）
import { KIND as K } from './body.js';
import { bars, rearOf, sideLine } from './parts.js';

const line = (M, X, z0, z1, v, r = 0.011, c = 0xd2d6da) => { for (const s of [1, -1]) M.tube(Array.from({ length: 15 }, (_, i) => X.at(X.ringOf(z0 + ((z1 - z0) * i) / 14), v, s, 0.01)), r, 5, c, K.chrome); };
/** 前の先の、小さな翼の飾り */
const mascot = (M, X) => { const p = X.at(1.2, 7.4, 1, 0); M.tube([[0, p[1], p[2] - 0.02], [0, p[1] + 0.07, p[2]]], 0.008, 6, 0xd2d6da, K.chrome); for (const s of [1, -1]) M.tube([[0, p[1] + 0.07, p[2]], [s * 0.05, p[1] + 0.1, p[2] - 0.05]], [0.01, 0.003], 5, 0xd2d6da, K.chrome); };
export const LUX = {
  limo: { name: 'オーレリア・インペリア', L: 5.76, W: 0.98, H: 1.52, R: 0.37, sill: 0.2, front: 1.92, rear: -1.72, nose: 0.44, tail: 0.44, nf: 4.6, nr: 4, belt: [[2.88, 0.8], [2.68, 0.9], [1.5, 0.99], [0, 1.0], [-1.8, 1.03], [-2.6, 1.0], [-2.88, 0.9]], cab: [1.36, 0.66, -1.32, -2.16], pillar: 0.02, dz: 0.24, tumble: 0.36, tw: 0.24, rim: 1, tone: 0xd8dce0, lean: [0.05, 0.1],
    face: { grille: [0.52, 1.5, 4.5], intake: [0.7, 0.3, 1.05], head: [0.66, 1.1, 3.5, 4.6], tail: [0.62, 1.08, 3.0, 4.8] }, speed: 245, accel: 4.8, price: 28_000_000,
    extra(M, X) { if (!X.fine) return; bars(M, X, { w: 0.62, v0: 1.55, v1: 4.45, n: 9, r: 0.007 }); line(M, X, 2.4, -2.5, 5.15); sideLine(M, X, 0.34, 0.016); mascot(M, X); rearOf(X, { low: 0.7 }); M.tube([X.at(X.end - 7, 2.4, 1, 0.012), X.at(X.end, 2.4, 1, 0.012), X.at(X.end - 7, 2.4, -1, 0.012)], 0.012, 5, 0xd2d6da, K.chrome); } },
  grand: { name: 'オーレリア・グランデ', L: 5.16, W: 1.02, H: 1.86, R: 0.41, sill: 0.3, front: 1.6, rear: -1.52, nose: 0.42, tail: 0.32, nf: 4.8, nr: 5.4, belt: [[2.58, 0.98], [2.4, 1.1], [1.3, 1.18], [0, 1.2], [-2.58, 1.24]], cab: [1.3, 0.68, -1.72, -2.26], pillar: 0.02, dz: 0.3, tumble: 0.26, tw: 0.29, rim: 1, tone: 0xc8ccd0, lean: [0.05, 0.05],
    face: { grille: [0.56, 1.3, 4.2], intake: [0.7, 0.2, 1.0], head: [0.66, 1.12, 3.7, 4.6], tail: [0.72, 1.08, 2.7, 4.9] }, speed: 236, accel: 5, price: 22_000_000,
    extra(M, X) { if (!X.fine) return; bars(M, X, { w: 0.6, v0: 1.4, v1: 4.1, n: 7, r: 0.009 }); sideLine(M, X, 0.46, 0.018); rearOf(X, { low: 1.1, band: [3.5, 3.66], bc: 0xd2d6da, bl: K.chrome, w: 0.7 }); for (const s of [1, -1]) { M.tube([X.cab(0.5, 3.6, s, 0.03), X.cab(-0.6, 3.6, s, 0.045), X.cab(-1.7, 3.6, s, 0.03)], 0.018, 6, 0xc8ccd0, K.chrome); M.box(s * 0.98, 0.34, 0.05, 0.16, 0.05, 1.9, 0x15171a, K.matte); } } },
  ev: { name: 'ソラ・ヴォルト', L: 4.76, W: 0.94, H: 1.42, R: 0.36, sill: 0.17, front: 1.48, rear: -1.46, nose: 0.66, tail: 0.42, nf: 2.6, nr: 3.4, belt: [[2.38, 0.6], [2.1, 0.75], [1.2, 0.92], [0, 0.95], [-1.4, 1.0], [-2.1, 1.02], [-2.38, 0.94]], cab: [1.42, 0.38, -0.9, -2.08], pillar: -0.12, dz: 0.2, fw: 1.3, rw: 1.3, tumble: 0.42, tw: 0.26, rim: 1, tone: 0x3a3d42, lean: [0.18, 0.1],
    face: { grille: [0.1, 1.4, 1.5], intake: [0.7, 0.2, 0.7], head: [0.72, 1.16, 4.05, 4.6], tail: [0, 1.14, 4.35, 4.62] }, ev: 1, range: 24, speed: 256, accel: 8.4, price: 9_200_000,
    extra(M, X) { X.patch(0, X.nose * 1.1, 3.85, 4.75, 0x0b0e10, K.glass, 0.007, 10, 2); X.patch(0, X.nose * 1.05, 4.32, 4.5, 0xf4f8ff, K.head, 0.02, 10, 1); if (!X.fine) return; rearOf(X, { low: 1.1, emblem: 0 }); X.patch(0, X.across(0.62), 0.9, 1.7, 0x0b0c0d, K.dark, 0.008, 6, 1); X.patch(X.ringOf(1.5), X.ringOf(-1.4), 0.6, 0.75, 0x2fd0ff, K.sign, 0.012, 12, 1); X.strip(0.34, -0.86, 3.2, 5, 0x0b0e10, K.glass, 0.02, 10, 4); } },
};
