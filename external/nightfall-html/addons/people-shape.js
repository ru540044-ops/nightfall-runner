// 街の住人の「誰がどの姿か」と、形のデータの読み方（three に依存しない純ロジック）。
//  - decodePerson: assets/people/people.json の 1 件（base64）を、位置・法線・UV・重み・添字に戻す
//  - lookOf: 名前・役割・番号から、姿（体の種類）と服・ズボン・髪の色を決める。同じ人はいつも同じ姿
//  - inView: 画面に入らない人を描かない
//  - pickNear: 近い人だけ細かい形にする（出入りがちらつかないように、境目に幅を持たせる）

import { FOLK_LOOK } from './site-folk.js';

const FEMALE = new Set('ハルカ ミオ サクラ ナツミ ユイ アヤ リン ヒナ カエデ ノゾミ スミレ チヒロ マドカ ツムギ アカネ ミサキ ホノカ シオリ メイ フミ サヤ モモ ナオ イオリ ミドリ ココ トモエ ワカバ ミナミ キョウ ウタ アオイ ハナ チエ ユヅキ ミホ イト'.split(' '));
export const isFemale = (name) => FEMALE.has(String(name).replace(/(二号|三号|\d+)$/, ''));

// 役割ごとの姿: [男性の候補, 女性の候補]。書いていない役割は「住人」と同じ
const ROLE = {
  leader: [['elder'], ['ladyC']], doctor: [['suit'], ['ladyB']], merchant: [['jacket'], ['ladyB']], smith: [['worker'], ['ladyC']], cook: [['jacket', 'elder'], ['ladyC']],
  guard: [['jacket'], ['ladyA']], farmer: [['worker'], ['ladyC']], child: [['kid'], ['kidG']], grocer: [['worker'], ['ladyA']],
  resident: [['manA', 'jacket', 'worker', 'elder', 'manA'], ['ladyA', 'ladyB', 'ladyC', 'ladyA']],
};
// 服の色（見た目の色）。役割の色が決まっている人は、そちらを使う
const TOPS = [0x8a4a3c, 0x3d5a80, 0x6b6b61, 0x7a5530, 0x4a6a4f, 0x9a7b45, 0x555a66, 0x8c3a3e, 0x2f5f5a, 0xb0a79a, 0x6f5a7a, 0xc2b8a3];
const BOTS = [0x3d434f, 0x46403b, 0x4c4d42, 0x2c2e33, 0x5b5146, 0x505864];
const HAIRS = [0x17110d, 0x2a1b12, 0x3b2718, 0x5a3b22, 0x1c1a1a];
const ROLE_TOP = { doctor: 0xefebe2, cook: 0xf0ece2, guard: 0x3f4a38, smith: 0x4a3f38, merchant: 0xa07c3c, leader: 0x4d4a48, grocer: 0x2f7d4f };
const ROLE_BOT = { doctor: 0xb9b3a8, guard: 0x2f3329, grocer: 0x2b3440 };

/** person: { name, role, seed, scale }（kind・wear = { top, bot } があれば、姿と服の色はそれを使う）/ have: 使える姿の表（people.json のキー） → { kind, top, bot, hair, scale } */
export function lookOf(p, have) {
  if (p.kind && have[p.kind]) return { kind: p.kind, top: p.wear.top, bot: p.wear.bot, hair: HAIRS[Math.abs(p.seed | 0) % HAIRS.length], scale: p.scale || 1 };
  const fem = isFemale(p.name), sd = Math.abs(p.seed | 0), F = p.site && FOLK_LOOK[p.site.cls], own = F && p.role === 'resident' ? [F.male, F.female] : ROLE[p.role] || ROLE.resident, list = own[fem ? 1 : 0].filter((k) => have[k]), kind = list[sd % (list.length || 1)] || Object.keys(have)[0];
  const old = kind === 'elder' || kind === 'ladyC', pick = (a, n) => a[Math.floor(sd / n) % a.length];
  return { kind, top: ROLE_TOP[p.role] ?? pick(F ? F.tops : TOPS, 7), bot: ROLE_BOT[p.role] ?? pick(F ? F.bots : BOTS, 77), hair: old ? [0x948b80, 0x6f675e, 0xb8aea0][sd % 3] : pick(HAIRS, 11), scale: (p.scale || 1) / (p.role === 'child' ? 0.66 : 1) };
}

export function bytesOf(s64, atobFn = globalThis.atob) { const s = atobFn(s64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
export function decodePerson(e, atobFn) {
  const v = new Int16Array(bytesOf(e.v, atobFn).buffer), t = new Uint16Array(bytesOf(e.t, atobFn).buffer), n = new Int8Array(bytesOf(e.nr, atobFn).buffer), w = new Int8Array(bytesOf(e.w, atobFn).buffer), k = bytesOf(e.k, atobFn);
  return {
    pos: Float32Array.from(v, (x) => (x / 32767) * e.ext), uv: Float32Array.from(t, (x) => x / 65535), nor: Float32Array.from(n, (x) => x / 127), w: Float32Array.from(w, (x) => x / 127), k: Float32Array.from(k, (x) => x / 255),
    near: new Uint16Array(bytesOf(e.i, atobFn).buffer), far: new Uint16Array(bytesOf(e.j, atobFn).buffer),
  };
}

/** 近い人を細かい形にする。list: [{ d: 距離, near: 前のフレームで細かかったか }] → 細かくする番号の集合 */
export function pickNear(list, { range = 14, max = 10, keep = 2 } = {}) {
  const c = []; list.forEach((q, i) => { const d = q.d - (q.near ? keep : 0); if (d < range) c.push([d, i]); });
  return new Set(c.sort((a, b) => a[0] - b[0]).slice(0, max).map((x) => x[1]));
}

/** 画面に入りそうか。(dx, dz) = カメラから人、(fx, fz) = カメラの向き。近い人は影が見えるので必ず描く */
export function inView(dx, dz, fx, fz, keep = 9) {
  const d = Math.hypot(dx, dz), f = Math.hypot(fx, fz); if (d < keep || f < 0.35) return true;   // 真上・真下を向いている時は全部描く
  return (dx * fx + dz * fz) / (d * f) > 0.42;   // 左右 65 度まで
}
